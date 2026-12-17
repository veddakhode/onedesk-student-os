import crypto from 'node:crypto';
import { requireFields, cleanText, clampNum } from '../validate.mjs';
import {
  computeGpaAndNeededFinal,
  generateDoubtStepHints,
  scoreOralAnswer,
  finalizeOralSummary,
  scoreExamAnswer,
  summarizeWritingProcess,
  scoreJobScenario,
} from '../engine.mjs';

export async function handleStudentRoutes({ req, res, pathname, method, db, sendJson, readJson, record }) {
  // Home / Today
  if (method === 'GET' && pathname === '/api/home') {
    const profile = db.prepare('SELECT * FROM student_profile WHERE id = 1').get();
    const courses = db.prepare('SELECT * FROM courses ORDER BY code ASC').all();
    const tasks = db.prepare('SELECT * FROM student_tasks ORDER BY due_date ASC, priority ASC').all();
    const todayStr = new Date().toISOString().slice(0, 10);
    const dueCardsCount = db.prepare('SELECT COUNT(*) AS c FROM flashcards WHERE next_due_at <= ?').get(todayStr).c;
    const mistakeCount = db.prepare('SELECT COUNT(*) AS c FROM dpp_questions WHERE in_mistake_vault = 1').get().c;
    const focusToday = db.prepare('SELECT COALESCE(SUM(minutes), 0) AS mins FROM focus_sessions').get().mins;
    const habits = db.prepare('SELECT * FROM habits ORDER BY id ASC').all();
    const facts = db.prepare('SELECT * FROM market_facts ORDER BY sort_order ASC').all();
    const gaps = db.prepare('SELECT * FROM market_gaps ORDER BY rank ASC').all();
    const activity = db.prepare('SELECT * FROM activity_log ORDER BY id DESC LIMIT 12').all();

    const avgPct = courses.length
      ? Math.round((courses.reduce((s, c) => s + Number(c.current_pct), 0) / courses.length) * 10) / 10
      : 0;
    const gpa = Math.min(4.0, Math.round(((avgPct / 100) * 4.0) * 100) / 100);

    const pinnedCollege = profile?.pinned_college_id
      ? db.prepare('SELECT id, name, city, total_4yr_cost, median_pkg FROM colleges WHERE id = ?').get(profile.pinned_college_id)
      : null;
    const pinnedHostel = profile?.pinned_hostel_id
      ? db.prepare('SELECT id, name, near_campus, monthly_all_in, wifi_mbps FROM hostels WHERE id = ?').get(profile.pinned_hostel_id)
      : null;

    const topOpenTask = tasks.find((t) => t.status !== 'done');
    let nextAction = {
      view: 'focus',
      badge: 'Focus Sprint',
      title: 'Start a 25-minute deep study sprint',
      detail: 'Complete one focus block to unlock +3 Study Reels and log daily XP.',
      cta: 'Start Sprint',
    };
    if (mistakeCount > 0) {
      nextAction = {
        view: 'doubts',
        badge: 'Mistake Vault Priority',
        title: `Clear ${mistakeCount} missed practice concept${mistakeCount > 1 ? 's' : ''}`,
        detail: 'Wrong answers automatically synced into 3D flashcards—fix them once for good.',
        cta: 'Fix Mistakes Now',
      };
    } else if (dueCardsCount > 0) {
      nextAction = {
        view: 'study',
        badge: 'Due Flashcards',
        title: `Review ${dueCardsCount} spaced-recall flashcard${dueCardsCount > 1 ? 's' : ''}`,
        detail: 'Rate recall difficulty (1d / 3d / 7d) to keep your streak alive.',
        cta: 'Review Cards',
      };
    } else if (topOpenTask) {
      nextAction = {
        view: 'classes',
        badge: `Due ${topOpenTask.due_date}`,
        title: topOpenTask.title,
        detail: `${topOpenTask.weight_pct}% course grade weight — plan or check off in Timetable.`,
        cta: 'Open Task',
      };
    }

    return sendJson(res, 200, {
      profile,
      courses,
      tasks,
      habits,
      facts,
      gaps,
      activity,
      nextAction,
      pinnedCollege,
      pinnedHostel,
      stats: {
        gpa,
        avgPct,
        dueCardsCount,
        mistakeCount,
        focusMinutes: focusToday,
        openTasks: tasks.filter((t) => t.status !== 'done').length,
        incumbentsCount: db.prepare('SELECT COUNT(*) AS c FROM incumbents').get().c,
        nodesCount: db.prepare('SELECT COUNT(*) AS c FROM architecture_nodes').get().c,
      },
    });
  }

  // Update Student Stage (Onboarding / Stage Switcher)
  if (method === 'PATCH' && pathname === '/api/profile/stage') {
    const body = await readJson(req);
    requireFields(body, ['stage']);
    const allowed = new Set(['entrance_prep', 'college_hunt', 'in_college', 'job_hunt']);
    const stage = allowed.has(body.stage) ? body.stage : 'in_college';
    db.prepare('UPDATE student_profile SET stage = ? WHERE id = 1').run(stage);
    record('profile', 'stage_changed', stage, `Switched student stage to "${stage}".`);
    return sendJson(res, 200, { stage });
  }

  // Classes & Tasks & GPA
  if (method === 'GET' && pathname === '/api/classes') {
    const courses = db.prepare('SELECT * FROM courses ORDER BY code ASC').all();
    const tasks = db.prepare('SELECT * FROM student_tasks ORDER BY due_date ASC').all();
    return sendJson(res, 200, { courses, tasks });
  }

  if (method === 'POST' && pathname === '/api/classes/courses') {
    const body = await readJson(req);
    requireFields(body, ['code', 'title']);
    const id = `c-${crypto.randomBytes(3).toString('hex')}`;
    db.prepare(
      `INSERT INTO courses (id, code, title, instructor, room, schedule_days, schedule_time, credits, current_pct, target_pct, color_tag)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      id,
      cleanText(body.code, 20),
      cleanText(body.title, 120),
      cleanText(body.instructor || 'Staff', 80),
      cleanText(body.room || 'TBA', 60),
      cleanText(body.schedule_days || 'Mon / Wed', 60),
      cleanText(body.schedule_time || '10:00 AM', 30),
      clampNum(body.credits, 1, 6, 3),
      clampNum(body.current_pct, 0, 100, 90),
      clampNum(body.target_pct, 0, 100, 90),
      cleanText(body.color_tag || 'blue', 20)
    );
    record('classes', 'course_added', id, `Added class ${body.code}: ${body.title}.`);
    return sendJson(res, 201, { id });
  }

  if (method === 'POST' && pathname === '/api/classes/tasks') {
    const body = await readJson(req);
    requireFields(body, ['title']);
    const id = `t-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const due = cleanText(body.due_date || new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10), 20);
    db.prepare(
      `INSERT INTO student_tasks (id, course_id, title, kind, due_date, priority, weight_pct, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'todo', ?)`
    ).run(id, body.course_id || null, cleanText(body.title, 200), cleanText(body.kind || 'assignment', 30), due, cleanText(body.priority || 'normal', 20), clampNum(body.weight_pct, 0, 100, 10), now);
    record('tasks', 'added', id, `Added task "${body.title}".`);
    return sendJson(res, 201, { id });
  }

  const taskPatch = pathname.match(/^\/api\/classes\/tasks\/([^/]+)$/);
  if (method === 'PATCH' && taskPatch) {
    const id = decodeURIComponent(taskPatch[1]);
    const body = await readJson(req);
    const row = db.prepare('SELECT * FROM student_tasks WHERE id = ?').get(id);
    if (!row) return sendJson(res, 404, { error: 'Task not found.' });
    const nextStatus = cleanText(body.status || (row.status === 'done' ? 'todo' : 'done'), 20);
    db.prepare('UPDATE student_tasks SET status = ? WHERE id = ?').run(nextStatus, id);
    if (nextStatus === 'done') db.prepare('UPDATE student_profile SET xp_points = xp_points + 25 WHERE id = 1').run();
    record('tasks', 'updated', id, `Marked "${row.title}" as ${nextStatus}.`);
    return sendJson(res, 200, { id, status: nextStatus });
  }

  if (method === 'POST' && pathname === '/api/classes/gpa') {
    const body = await readJson(req);
    return sendJson(res, 200, computeGpaAndNeededFinal(body));
  }

  // Notes & Flashcards
  if (method === 'GET' && pathname === '/api/study') {
    const courses = db.prepare('SELECT id, code, title FROM courses ORDER BY code ASC').all();
    const notes = db.prepare('SELECT * FROM study_notes ORDER BY updated_at DESC').all();
    const flashcards = db.prepare('SELECT * FROM flashcards ORDER BY next_due_at ASC').all();
    return sendJson(res, 200, { courses, notes, flashcards });
  }

  if (method === 'POST' && pathname === '/api/study/notes') {
    const body = await readJson(req);
    requireFields(body, ['title', 'body']);
    const id = `n-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare('INSERT INTO study_notes (id, course_id, title, body, tags, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, cleanText(body.course_id || 'cs301', 30), cleanText(body.title, 150), cleanText(body.body, 8000), cleanText(body.tags || '', 200), now);
    record('study', 'note_created', id, `Saved note "${body.title}".`);
    return sendJson(res, 201, { id });
  }

  const noteUpdate = pathname.match(/^\/api\/study\/notes\/([^/]+)$/);
  if (method === 'PUT' && noteUpdate) {
    const id = decodeURIComponent(noteUpdate[1]);
    const body = await readJson(req);
    const now = new Date().toISOString();
    db.prepare('UPDATE study_notes SET title = ?, body = ?, tags = ?, updated_at = ? WHERE id = ?')
      .run(cleanText(body.title, 150), cleanText(body.body, 8000), cleanText(body.tags || '', 200), now, id);
    record('study', 'note_updated', id, `Updated note "${body.title}".`);
    return sendJson(res, 200, { ok: true });
  }

  if (method === 'POST' && pathname === '/api/study/flashcards') {
    const body = await readJson(req);
    requireFields(body, ['front', 'back']);
    const id = `fc-${crypto.randomBytes(3).toString('hex')}`;
    const todayStr = new Date().toISOString().slice(0, 10);
    db.prepare('INSERT INTO flashcards (id, course_id, front, back, ease_level, interval_days, reviews_count, next_due_at) VALUES (?, ?, ?, ?, 1, 1, 0, ?)')
      .run(id, cleanText(body.course_id || 'cs301', 30), cleanText(body.front, 400), cleanText(body.back, 1000), todayStr);
    record('study', 'card_added', id, `Created flashcard "${cleanText(body.front, 40)}".`);
    return sendJson(res, 201, { id });
  }

  const cardReview = pathname.match(/^\/api\/study\/flashcards\/([^/]+)\/review$/);
  if (method === 'POST' && cardReview) {
    const id = decodeURIComponent(cardReview[1]);
    const body = await readJson(req);
    const card = db.prepare('SELECT * FROM flashcards WHERE id = ?').get(id);
    if (!card) return sendJson(res, 404, { error: 'Flashcard not found.' });
    const rating = cleanText(body.rating || 'good', 10);
    const interval = rating === 'easy' ? 7 : rating === 'good' ? 3 : 1;
    const ease = rating === 'easy' ? 3 : rating === 'good' ? 2 : 1;
    const nextDue = new Date(Date.now() + interval * 86400000).toISOString().slice(0, 10);
    db.prepare('UPDATE flashcards SET ease_level = ?, interval_days = ?, reviews_count = reviews_count + 1, next_due_at = ? WHERE id = ?').run(ease, interval, nextDue, id);
    db.prepare('UPDATE student_profile SET xp_points = xp_points + 15 WHERE id = 1').run();
    record('study', 'card_reviewed', id, `Reviewed flashcard (${rating}) — back in ${interval} day(s).`);
    return sendJson(res, 200, { id, interval_days: interval, next_due_at: nextDue });
  }

  // PW Rival: Doubt Solver + Daily Practice (DPPs) + Mistake Vault
  if (method === 'GET' && pathname === '/api/learn/pw') {
    const doubts = db.prepare('SELECT * FROM doubts ORDER BY upvotes DESC, created_at DESC').all();
    const dpps = db.prepare('SELECT * FROM dpp_questions ORDER BY in_mistake_vault DESC, id ASC').all().map((d) => ({
      ...d,
      options: JSON.parse(d.options_json || '[]'),
    }));
    return sendJson(res, 200, { doubts, dpps });
  }

  if (method === 'POST' && pathname === '/api/learn/doubts') {
    const body = await readJson(req);
    requireFields(body, ['subject', 'question']);
    const id = `d-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const hints = generateDoubtStepHints({
      subject: body.subject,
      question: body.question,
      stuckAt: body.student_stuck_at || '',
    });
    db.prepare(
      `INSERT INTO doubts (id, subject, question, student_stuck_at, step_hint_en, step_hint_hinglish, replies_count, upvotes, solved, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1, 0, ?)`
    ).run(id, cleanText(body.subject, 60), cleanText(body.question, 600), cleanText(body.student_stuck_at || 'Checking first step', 300), hints.step_hint_en, hints.step_hint_hinglish, now);
    record('doubts', 'hint_generated', id, `Unblocked doubt in ${body.subject}.`);
    return sendJson(res, 201, { id, ...hints });
  }

  const doubtVote = pathname.match(/^\/api\/learn\/doubts\/([^/]+)\/upvote$/);
  if (method === 'POST' && doubtVote) {
    const id = decodeURIComponent(doubtVote[1]);
    db.prepare('UPDATE doubts SET upvotes = upvotes + 1, solved = 1 WHERE id = ?').run(id);
    return sendJson(res, 200, { ok: true });
  }

  const dppAttempt = pathname.match(/^\/api\/learn\/dpp\/([^/]+)\/answer$/);
  if (method === 'POST' && dppAttempt) {
    const id = decodeURIComponent(dppAttempt[1]);
    const body = await readJson(req);
    const q = db.prepare('SELECT * FROM dpp_questions WHERE id = ?').get(id);
    if (!q) return sendJson(res, 404, { error: 'Practice question not found.' });
    const chosen = Number(body.selected_index);
    const correct = chosen === q.correct_index;
    db.prepare('UPDATE dpp_questions SET attempts = attempts + 1, in_mistake_vault = ? WHERE id = ?')
      .run(correct ? 0 : 1, id);

    // Closed-loop: a wrong answer auto-queues a 1-day spaced flashcard in Study
    let cardSynced = false;
    if (!correct) {
      const todayStr = new Date().toISOString().slice(0, 10);
      const cardId = `fc-dpp-${q.id}`;
      const frontText = cleanText(`[${q.subject} · ${q.topic}] ${q.question}`, 380);
      const backText = cleanText(q.explanation_en, 950);
      db.prepare(
        `INSERT INTO flashcards (id, course_id, front, back, ease_level, interval_days, reviews_count, next_due_at)
         VALUES (?, 'cs301', ?, ?, 1, 1, 0, ?)
         ON CONFLICT(id) DO UPDATE SET front = excluded.front, back = excluded.back, next_due_at = excluded.next_due_at`
      ).run(cardId, frontText, backText, todayStr);
      cardSynced = true;
    } else {
      db.prepare('UPDATE student_profile SET xp_points = xp_points + 20 WHERE id = 1').run();
    }

    record(
      'dpp',
      correct ? 'solved' : 'saved_to_vault',
      id,
      correct ? `Solved ${q.topic} practice question.` : `Saved ${q.topic} to Mistake Vault & queued flashcard.`
    );
    return sendJson(res, 200, {
      correct,
      correct_index: q.correct_index,
      explanation_en: q.explanation_en,
      explanation_hinglish: q.explanation_hinglish,
      in_mistake_vault: !correct,
      card_synced: cardSynced,
    });
  }

  // Focus & Habits (also unlocks Study Reels!)
  if (method === 'GET' && pathname === '/api/focus') {
    const sessions = db.prepare('SELECT * FROM focus_sessions ORDER BY id DESC LIMIT 20').all();
    const habits = db.prepare('SELECT * FROM habits ORDER BY id ASC').all();
    const profile = db.prepare('SELECT * FROM student_profile WHERE id = 1').get();
    const courses = db.prepare('SELECT id, code, title FROM courses ORDER BY code ASC').all();
    const totalMinutes = db.prepare('SELECT COALESCE(SUM(minutes), 0) AS m FROM focus_sessions').get().m;
    return sendJson(res, 200, { sessions, habits, profile, courses, totalMinutes });
  }

  if (method === 'POST' && pathname === '/api/focus/sessions') {
    const body = await readJson(req);
    const minutes = clampNum(body.minutes, 1, 240, 25);
    const label = cleanText(body.task_label || 'Study sprint', 120);
    const now = new Date().toISOString();
    db.prepare('INSERT INTO focus_sessions (task_label, course_id, minutes, mode, completed_at) VALUES (?, ?, ?, ?, ?)')
      .run(label, body.course_id || null, minutes, cleanText(body.mode || 'focus', 20), now);
    db.prepare('UPDATE student_profile SET xp_points = xp_points + ?, reels_unlocked = reels_unlocked + 3 WHERE id = 1').run(minutes * 2);
    record('focus', 'session_logged', label, `Logged ${minutes} min focus sprint (+3 Study Reels unlocked).`);
    return sendJson(res, 201, { ok: true, minutes, xp_earned: minutes * 2, reels_bonus: 3 });
  }

  const habitToggle = pathname.match(/^\/api\/focus\/habits\/([^/]+)\/toggle$/);
  if (method === 'POST' && habitToggle) {
    const id = decodeURIComponent(habitToggle[1]);
    const h = db.prepare('SELECT * FROM habits WHERE id = ?').get(id);
    if (!h) return sendJson(res, 404, { error: 'Habit not found.' });
    const next = h.checked_today ? 0 : 1;
    const delta = next ? 1 : -1;
    db.prepare('UPDATE habits SET checked_today = ?, done_this_week = MAX(0, done_this_week + ?) WHERE id = ?').run(next, delta, id);
    if (next) db.prepare('UPDATE student_profile SET xp_points = xp_points + 20 WHERE id = 1').run();
    record('habits', next ? 'checked' : 'unchecked', id, `${next ? 'Completed' : 'Unchecked'} habit: ${h.title}.`);
    return sendJson(res, 200, { id, checked_today: next });
  }

  // Oral Check
  if (method === 'GET' && pathname === '/api/oral/sessions') {
    const items = db.prepare('SELECT * FROM oral_sessions ORDER BY updated_at DESC').all().map((s) => ({
      ...s,
      checklist: JSON.parse(s.checklist_json || '[]'),
      notes: JSON.parse(s.notes_json || '[]'),
    }));
    return sendJson(res, 200, { items });
  }

  const oralGet = pathname.match(/^\/api\/oral\/sessions\/([^/]+)$/);
  if (method === 'GET' && oralGet) {
    const id = decodeURIComponent(oralGet[1]);
    const s = db.prepare('SELECT * FROM oral_sessions WHERE id = ?').get(id);
    if (!s) return sendJson(res, 404, { error: 'Session not found.' });
    const turns = db.prepare('SELECT * FROM oral_turns WHERE session_id = ? ORDER BY turn_index ASC').all().map((t) => ({
      ...t,
      matched: JSON.parse(t.matched_json || '[]'),
    }));
    return sendJson(res, 200, { ...s, checklist: JSON.parse(s.checklist_json || '[]'), notes: JSON.parse(s.notes_json || '[]'), turns });
  }

  if (method === 'POST' && pathname === '/api/oral/sessions') {
    const body = await readJson(req);
    requireFields(body, ['title', 'work_summary']);
    const id = `oral-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const checklist = [
      { topic: 'Main idea', weight: 35, keywords: ['because', 'reason', 'goal', 'result', 'step', 'works'] },
      { topic: 'What could break', weight: 35, keywords: ['fail', 'backup', 'check', 'limit', 'fix', 'risk'] },
      { topic: 'Real proof', weight: 30, keywords: ['test', 'data', 'example', 'source', 'verify'] },
    ];
    db.prepare(
      `INSERT INTO oral_sessions (id, title, student_name, subject, work_summary, checklist_json, status, overall_score, verdict, notes_json, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 'in_progress', 0, 'Waiting for your answer', '[]', ?, ?)`
    ).run(id, cleanText(body.title, 140), cleanText(body.student_name || 'Alex (Sample)', 80), cleanText(body.subject || 'Class Project', 80), cleanText(body.work_summary, 1000), JSON.stringify(checklist), now, now);
    db.prepare('INSERT INTO oral_turns (session_id, turn_index, role, topic, content, score, matched_json, created_at) VALUES (?, 1, ?, ?, ?, NULL, ?, ?)')
      .run(id, 'checker', checklist[0].topic, `Walk me through "${cleanText(body.title, 120)}" in plain words: why did you build or write it this way?`, '[]', now);
    record('oral', 'started', id, `Started Oral Check "${body.title}".`);
    return sendJson(res, 201, { id });
  }

  const oralTurnPost = pathname.match(/^\/api\/oral\/sessions\/([^/]+)\/turns$/);
  if (method === 'POST' && oralTurnPost) {
    const id = decodeURIComponent(oralTurnPost[1]);
    const session = db.prepare('SELECT * FROM oral_sessions WHERE id = ?').get(id);
    if (!session) return sendJson(res, 404, { error: 'Session not found.' });
    const body = await readJson(req);
    requireFields(body, ['content']);
    const answerText = cleanText(body.content, 4000);

    const checklist = JSON.parse(session.checklist_json || '[]');
    const existingTurns = db.prepare('SELECT * FROM oral_turns WHERE session_id = ? ORDER BY turn_index ASC').all();
    const studentCount = existingTurns.filter((t) => t.role === 'student').length;
    const currentItem = checklist[Math.min(studentCount, checklist.length - 1)] || { topic: 'General', keywords: [] };

    const evalRes = scoreOralAnswer({ topic: currentItem.topic, keywords: currentItem.keywords || [], answerText, turnNumber: studentCount + 1 });
    const now = new Date().toISOString();
    const nextIdx = existingTurns.length + 1;
    db.prepare('INSERT INTO oral_turns (session_id, turn_index, role, topic, content, score, matched_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, nextIdx, 'student', currentItem.topic, answerText, evalRes.score, JSON.stringify(evalRes.matched), now);

    const scores = db.prepare("SELECT score FROM oral_turns WHERE session_id = ? AND role = 'student' AND score IS NOT NULL").all(id).map((r) => r.score);
    const { overall, verdict } = finalizeOralSummary(scores);
    const notes = [...JSON.parse(session.notes_json || '[]'), ...evalRes.notes];
    const done = studentCount + 1 >= checklist.length;

    if (!done) {
      const nextItem = checklist[studentCount + 1];
      db.prepare('INSERT INTO oral_turns (session_id, turn_index, role, topic, content, score, matched_json, created_at) VALUES (?, ?, ?, ?, ?, NULL, ?, ?)')
        .run(id, nextIdx + 1, 'checker', nextItem.topic, `${evalRes.followUp} Next topic (${nextItem.topic}): how does your work handle this?`, '[]', now);
    }

    db.prepare('UPDATE oral_sessions SET status = ?, overall_score = ?, verdict = ?, notes_json = ?, updated_at = ? WHERE id = ?')
      .run(done ? 'completed' : 'in_progress', overall, done ? verdict : 'In progress', JSON.stringify(notes), now, id);
    db.prepare('UPDATE student_profile SET xp_points = xp_points + 30 WHERE id = 1').run();
    record('oral', done ? 'finished' : 'turn_scored', id, `Scored ${evalRes.score}/100 on ${currentItem.topic}. Overall: ${overall}/100.`);
    return sendJson(res, 200, { evaluated: evalRes, overall_score: overall, status: done ? 'completed' : 'in_progress', verdict });
  }

  // Exam & License Coach
  if (method === 'GET' && pathname === '/api/exams/tracks') {
    const tracks = db.prepare('SELECT * FROM exam_tracks ORDER BY id ASC').all().map((t) => {
      const qs = db.prepare('SELECT * FROM exam_questions WHERE track_id = ? ORDER BY mastery_pct ASC').all(t.id);
      const avg = qs.length ? Math.round(qs.reduce((s, q) => s + Number(q.mastery_pct), 0) / qs.length) : 0;
      const weak = qs.filter((q) => Number(q.mastery_pct) < t.target_score).length;
      return { ...t, avg_mastery: avg, weak_count: weak, questions: qs.map((q) => ({ ...q, key_points: JSON.parse(q.key_points_json || '[]') })) };
    });
    const attempts = db.prepare('SELECT * FROM exam_attempts ORDER BY id DESC LIMIT 12').all().map((a) => ({
      ...a,
      points_hit: JSON.parse(a.points_hit_json || '[]'),
      points_missed: JSON.parse(a.points_missed_json || '[]'),
    }));
    return sendJson(res, 200, { tracks, attempts });
  }

  if (method === 'POST' && pathname === '/api/exams/attempt') {
    const body = await readJson(req);
    requireFields(body, ['question_id', 'answer_text']);
    const q = db.prepare('SELECT * FROM exam_questions WHERE id = ?').get(cleanText(body.question_id, 40));
    if (!q) return sendJson(res, 404, { error: 'Question not found.' });
    const resEval = scoreExamAnswer({ question: q, answerText: cleanText(body.answer_text, 4000) });
    const now = new Date().toISOString();
    db.prepare('UPDATE exam_questions SET mastery_pct = ?, attempts_count = attempts_count + 1, interval_days = ?, next_due_at = ? WHERE id = ?')
      .run(resEval.newMastery, resEval.nextInterval, resEval.nextDue, q.id);
    db.prepare('INSERT INTO exam_attempts (question_id, track_id, answer_text, score, points_hit_json, points_missed_json, feedback, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(q.id, q.track_id, cleanText(body.answer_text, 4000), resEval.score, JSON.stringify(resEval.hits), JSON.stringify(resEval.misses), resEval.feedback, now);
    db.prepare('UPDATE student_profile SET xp_points = xp_points + 25 WHERE id = 1').run();
    record('exams', 'practiced', q.id, `Practiced ${q.topic} — score ${resEval.score}/100 (mastery ${resEval.newMastery}%).`);
    return sendJson(res, 200, resEval);
  }

  // Writing Desk
  if (method === 'GET' && pathname === '/api/writing/docs') {
    const items = db.prepare('SELECT * FROM writing_docs ORDER BY updated_at DESC').all().map((d) => ({ ...d, summary: JSON.parse(d.summary_json || '{}') }));
    return sendJson(res, 200, { items });
  }

  const writingGet = pathname.match(/^\/api\/writing\/docs\/([^/]+)$/);
  if (method === 'GET' && writingGet) {
    const id = decodeURIComponent(writingGet[1]);
    const doc = db.prepare('SELECT * FROM writing_docs WHERE id = ?').get(id);
    if (!doc) return sendJson(res, 404, { error: 'Document not found.' });
    const events = db.prepare('SELECT * FROM writing_events WHERE doc_id = ? ORDER BY id DESC').all(id);
    return sendJson(res, 200, { ...doc, summary: summarizeWritingProcess(events), events });
  }

  if (method === 'POST' && pathname === '/api/writing/docs') {
    const body = await readJson(req);
    requireFields(body, ['title']);
    const id = `doc-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const draft = cleanText(body.draft_content || '', 15000);
    db.prepare(
      `INSERT INTO writing_docs (id, title, course, student_name, rule_mode, draft_content, status, summary_json, updated_at)
       VALUES (?, ?, ?, ?, 'Helper allowed with full edit history', ?, 'draft', ?, ?)`
    ).run(id, cleanText(body.title, 150), cleanText(body.course || 'General', 50), 'Alex (Sample)', draft, JSON.stringify({ human_checked_pct: 100, helper_steps: 0, student_steps: 1, big_pastes: 0, status_label: 'Clear, honest process' }), now);
    db.prepare('INSERT INTO writing_events (doc_id, event_type, summary, detail, used_helper, checked_by_student, char_delta, created_at) VALUES (?, ?, ?, ?, 0, 1, ?, ?)')
      .run(id, 'outline', 'Started new draft', 'Created blank document inside Writing Desk.', draft.length, now);
    record('writing', 'doc_created', id, `Started new paper "${body.title}".`);
    return sendJson(res, 201, { id });
  }

  const writingEvPost = pathname.match(/^\/api\/writing\/docs\/([^/]+)\/events$/);
  if (method === 'POST' && writingEvPost) {
    const id = decodeURIComponent(writingEvPost[1]);
    const doc = db.prepare('SELECT * FROM writing_docs WHERE id = ?').get(id);
    if (!doc) return sendJson(res, 404, { error: 'Document not found.' });
    const body = await readJson(req);
    const now = new Date().toISOString();
    db.prepare('INSERT INTO writing_events (doc_id, event_type, summary, detail, used_helper, checked_by_student, char_delta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
      .run(id, cleanText(body.event_type || 'rewrite', 30), cleanText(body.summary || 'Saved edit', 150), cleanText(body.detail || '', 600), body.used_helper ? 1 : 0, body.checked_by_student ? 1 : 0, clampNum(body.char_delta, 0, 50000, 0), now);
    const events = db.prepare('SELECT * FROM writing_events WHERE doc_id = ? ORDER BY id DESC').all(id);
    const summary = summarizeWritingProcess(events);
    const nextDraft = body.draft_content !== undefined ? cleanText(body.draft_content, 20000) : doc.draft_content;
    db.prepare('UPDATE writing_docs SET draft_content = ?, summary_json = ?, updated_at = ? WHERE id = ?').run(nextDraft, JSON.stringify(summary), now, id);
    record('writing', body.event_type || 'edit', id, `${body.summary} (${summary.status_label}).`);
    return sendJson(res, 201, { summary, events });
  }

  // Job & Career Proof (Unified across Portfolio, Job Scenarios, Oral Check & Writing Desk)
  if (method === 'GET' && pathname === '/api/job/overview') {
    const projects = db.prepare('SELECT * FROM portfolio_projects ORDER BY updated_at DESC').all();
    const scenarios = db.prepare('SELECT * FROM job_scenarios ORDER BY id ASC').all().map((s) => ({ ...s, checklist: JSON.parse(s.checklist_json || '[]') }));
    const submissions = db.prepare('SELECT * FROM job_submissions ORDER BY created_at DESC').all().map((sub) => ({ ...sub, scores: JSON.parse(sub.scores_json || '{}') }));
    const oralProof = db.prepare('SELECT id, title, subject, overall_score, verdict, status, updated_at FROM oral_sessions ORDER BY updated_at DESC LIMIT 4').all();
    const writingProof = db.prepare('SELECT id, title, course, status, summary_json, updated_at FROM writing_docs ORDER BY updated_at DESC LIMIT 4').all().map((w) => ({
      id: w.id,
      title: w.title,
      course: w.course,
      status: w.status,
      updated_at: w.updated_at,
      summary: JSON.parse(w.summary_json || '{}'),
    }));
    return sendJson(res, 200, { projects, scenarios, submissions, oralProof, writingProof });
  }

  if (method === 'POST' && pathname === '/api/job/projects') {
    const body = await readJson(req);
    requireFields(body, ['title', 'summary']);
    const id = `proj-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare('INSERT INTO portfolio_projects (id, title, course_or_tag, summary, link_url, skills, verified_score, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?)')
      .run(id, cleanText(body.title, 120), cleanText(body.course_or_tag || 'Personal Project', 60), cleanText(body.summary, 600), cleanText(body.link_url || 'github.com/example/project', 200), cleanText(body.skills || 'Problem Solving', 150), now);
    record('job', 'project_added', id, `Added portfolio project "${body.title}".`);
    return sendJson(res, 201, { id });
  }

  if (method === 'POST' && pathname === '/api/job/submissions') {
    const body = await readJson(req);
    requireFields(body, ['scenario_id', 'candidate_name', 'answer_summary']);
    const sc = db.prepare('SELECT * FROM job_scenarios WHERE id = ?').get(cleanText(body.scenario_id, 40));
    if (!sc) return sendJson(res, 404, { error: 'Scenario not found.' });
    const evalRes = scoreJobScenario({ scenario: sc, candidateName: cleanText(body.candidate_name, 80), projectLink: cleanText(body.project_link || 'github.com/example/project', 200), answerSummary: cleanText(body.answer_summary, 4000) });
    const id = `jsub-${crypto.randomBytes(3).toString('hex')}`;
    db.prepare(
      `INSERT INTO job_submissions (id, scenario_id, candidate_name, project_link, answer_summary, scores_json, overall_score, pacing_note, share_code, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, sc.id, cleanText(body.candidate_name, 80), cleanText(body.project_link || 'github.com/example/project', 200), cleanText(body.answer_summary, 4000), JSON.stringify(evalRes.scores), evalRes.overall, evalRes.pacingNote, evalRes.shareCode, evalRes.status, evalRes.createdAt);
    db.prepare('UPDATE student_profile SET xp_points = xp_points + 40 WHERE id = 1').run();
    record('job', 'skill_verified', id, `${body.candidate_name} scored ${evalRes.overall}/100 on "${sc.title}".`);
    return sendJson(res, 201, { id, ...evalRes });
  }

  const verifyMatch = pathname.match(/^\/api\/job\/verify\/([a-f0-9]+)$/i);
  if (method === 'GET' && verifyMatch) {
    const code = verifyMatch[1].toLowerCase();
    const row = db.prepare('SELECT * FROM job_submissions WHERE LOWER(share_code) = ?').get(code);
    if (!row) return sendJson(res, 404, { valid: false, error: 'Share code not found.' });
    const sc = db.prepare('SELECT title, role_track FROM job_scenarios WHERE id = ?').get(row.scenario_id);
    return sendJson(res, 200, {
      valid: true,
      share_code: row.share_code,
      candidate_name: row.candidate_name,
      project_link: row.project_link,
      scenario: sc?.title || row.scenario_id,
      role_track: sc?.role_track || '',
      overall_score: row.overall_score,
      status: row.status,
      pacing_note: row.pacing_note,
      issued_at: row.created_at,
    });
  }

  return false;
}
