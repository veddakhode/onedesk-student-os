import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, '..', 'data');
export const DB_PATH = path.join(DATA_DIR, 'student_os.sqlite');

export function createHash(value) {
  return crypto.createHash('sha256').update(String(value)).digest('hex').slice(0, 16);
}

export function initDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const db = new DatabaseSync(DB_PATH);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  // Auto-upgrade if v1 schema lacks v2 columns
  const cols = db.prepare("PRAGMA table_info(student_profile)").all().map((c) => c.name);
  if (cols.length > 0 && !cols.includes('stage')) {
    db.exec(`
      ALTER TABLE student_profile ADD COLUMN stage TEXT NOT NULL DEFAULT 'in_college';
      ALTER TABLE student_profile ADD COLUMN campus_token TEXT NOT NULL DEFAULT 'Verified · Year 3 · State Tech';
      ALTER TABLE student_profile ADD COLUMN privacy_shield INTEGER NOT NULL DEFAULT 1;
      ALTER TABLE student_profile ADD COLUMN reels_unlocked INTEGER NOT NULL DEFAULT 5;
    `);
  }
  const updatedCols = db.prepare("PRAGMA table_info(student_profile)").all().map((c) => c.name);
  if (updatedCols.length > 0 && !updatedCols.includes('pinned_college_id')) {
    db.exec(`
      ALTER TABLE student_profile ADD COLUMN pinned_college_id TEXT DEFAULT 'col-1';
      ALTER TABLE student_profile ADD COLUMN pinned_hostel_id TEXT DEFAULT 'hos-1';
    `);
  }

  db.exec(`
    /* --- Student OS Core Tables (A to Z) --- */
    CREATE TABLE IF NOT EXISTS student_profile (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      name TEXT NOT NULL,
      school TEXT NOT NULL,
      major TEXT NOT NULL,
      year_label TEXT NOT NULL,
      target_role TEXT NOT NULL,
      streak_days INTEGER NOT NULL DEFAULT 7,
      xp_points INTEGER NOT NULL DEFAULT 1480,
      daily_goal_minutes INTEGER NOT NULL DEFAULT 120,
      stage TEXT NOT NULL DEFAULT 'in_college',
      campus_token TEXT NOT NULL DEFAULT 'Verified · Year 3 · State Tech',
      privacy_shield INTEGER NOT NULL DEFAULT 1,
      reels_unlocked INTEGER NOT NULL DEFAULT 5,
      pinned_college_id TEXT DEFAULT 'col-1',
      pinned_hostel_id TEXT DEFAULT 'hos-1'
    );

    CREATE TABLE IF NOT EXISTS courses (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      title TEXT NOT NULL,
      instructor TEXT NOT NULL,
      room TEXT NOT NULL,
      schedule_days TEXT NOT NULL,
      schedule_time TEXT NOT NULL,
      credits INTEGER NOT NULL DEFAULT 3,
      current_pct REAL NOT NULL DEFAULT 88,
      target_pct REAL NOT NULL DEFAULT 90,
      color_tag TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS student_tasks (
      id TEXT PRIMARY KEY,
      course_id TEXT,
      title TEXT NOT NULL,
      kind TEXT NOT NULL DEFAULT 'assignment',
      due_date TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'normal',
      weight_pct INTEGER NOT NULL DEFAULT 10,
      status TEXT NOT NULL DEFAULT 'todo',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS study_notes (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      tags TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS flashcards (
      id TEXT PRIMARY KEY,
      course_id TEXT NOT NULL,
      front TEXT NOT NULL,
      back TEXT NOT NULL,
      ease_level INTEGER NOT NULL DEFAULT 1,
      interval_days INTEGER NOT NULL DEFAULT 1,
      reviews_count INTEGER NOT NULL DEFAULT 0,
      next_due_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS focus_sessions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      task_label TEXT NOT NULL,
      course_id TEXT,
      minutes INTEGER NOT NULL,
      mode TEXT NOT NULL DEFAULT 'focus',
      completed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS habits (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      target_per_week INTEGER NOT NULL DEFAULT 5,
      done_this_week INTEGER NOT NULL DEFAULT 0,
      checked_today INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS portfolio_projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      course_or_tag TEXT NOT NULL,
      summary TEXT NOT NULL,
      link_url TEXT NOT NULL,
      skills TEXT NOT NULL,
      verified_score INTEGER DEFAULT 0,
      updated_at TEXT NOT NULL
    );

    /* --- v2 Super App Modules (PW, College Dekho, Hostel Dekho, Reddit, Instagram Rivals) --- */
    CREATE TABLE IF NOT EXISTS colleges (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      exam_type TEXT NOT NULL,
      cutoff_rank INTEGER NOT NULL,
      total_4yr_cost INTEGER NOT NULL,
      median_pkg INTEGER NOT NULL,
      verified_rating REAL NOT NULL,
      placement_truth TEXT NOT NULL,
      hostel_note TEXT NOT NULL,
      zero_spam INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS college_reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      college_id TEXT NOT NULL,
      author_badge TEXT NOT NULL,
      rating REAL NOT NULL,
      pros TEXT NOT NULL,
      cons TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (college_id) REFERENCES colleges(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS hostels (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      near_campus TEXT NOT NULL,
      distance_km REAL NOT NULL,
      monthly_all_in INTEGER NOT NULL,
      deposit INTEGER NOT NULL,
      wifi_mbps INTEGER NOT NULL,
      mess_rating REAL NOT NULL,
      curfew_rule TEXT NOT NULL,
      live_proof_date TEXT NOT NULL,
      verified_residents INTEGER NOT NULL DEFAULT 0,
      zero_broker INTEGER NOT NULL DEFAULT 1,
      honest_notes TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS roommates (
      id TEXT PRIMARY KEY,
      alias TEXT NOT NULL,
      campus TEXT NOT NULL,
      budget_max INTEGER NOT NULL,
      sleep_style TEXT NOT NULL,
      study_style TEXT NOT NULL,
      cleanliness TEXT NOT NULL,
      bio TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS expense_splits (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      paid_by TEXT NOT NULL,
      total_amount INTEGER NOT NULL,
      people_count INTEGER NOT NULL DEFAULT 2,
      settled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS scholarships (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      provider TEXT NOT NULL,
      amount_year INTEGER NOT NULL,
      eligibility TEXT NOT NULL,
      deadline TEXT NOT NULL,
      applied INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS budget_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      category TEXT NOT NULL,
      amount INTEGER NOT NULL,
      entry_type TEXT NOT NULL DEFAULT 'expense',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS doubts (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      question TEXT NOT NULL,
      student_stuck_at TEXT NOT NULL,
      step_hint_en TEXT NOT NULL,
      step_hint_hinglish TEXT NOT NULL,
      replies_count INTEGER NOT NULL DEFAULT 0,
      upvotes INTEGER NOT NULL DEFAULT 1,
      solved INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS dpp_questions (
      id TEXT PRIMARY KEY,
      subject TEXT NOT NULL,
      topic TEXT NOT NULL,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation_en TEXT NOT NULL,
      explanation_hinglish TEXT NOT NULL,
      in_mistake_vault INTEGER NOT NULL DEFAULT 0,
      attempts INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS campus_posts (
      id TEXT PRIMARY KEY,
      folder TEXT NOT NULL,
      author_badge TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      price_tag TEXT DEFAULT '',
      upvotes INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS campus_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id TEXT NOT NULL,
      author_badge TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (post_id) REFERENCES campus_posts(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS study_reels (
      id TEXT PRIMARY KEY,
      tag TEXT NOT NULL,
      title TEXT NOT NULL,
      card_points_json TEXT NOT NULL,
      hinglish_summary TEXT NOT NULL,
      duration_sec INTEGER NOT NULL DEFAULT 45,
      author_badge TEXT NOT NULL,
      likes INTEGER NOT NULL DEFAULT 0,
      saved INTEGER NOT NULL DEFAULT 0
    );

    /* --- Market Landscape & System Architecture Tables --- */
    CREATE TABLE IF NOT EXISTS market_facts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      label TEXT NOT NULL,
      value TEXT NOT NULL,
      detail TEXT NOT NULL,
      source_note TEXT NOT NULL,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS incumbents (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      layer TEXT NOT NULL,
      segment TEXT NOT NULL,
      scale_note TEXT NOT NULL,
      what_they_do TEXT NOT NULL,
      what_they_miss TEXT NOT NULL,
      risk_level TEXT NOT NULL,
      our_opening TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS market_gaps (
      id TEXT PRIMARY KEY,
      rank INTEGER NOT NULL,
      title TEXT NOT NULL,
      short_name TEXT NOT NULL,
      route_key TEXT NOT NULL,
      line_color TEXT NOT NULL,
      problem TEXT NOT NULL,
      why_others_fail TEXT NOT NULL,
      who_pays TEXT NOT NULL,
      pricing_idea TEXT NOT NULL,
      why_it_sticks TEXT NOT NULL,
      first_version TEXT NOT NULL,
      build_phase TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS architecture_nodes (
      id TEXT PRIMARY KEY,
      layer TEXT NOT NULL,
      layer_order INTEGER NOT NULL,
      col_index INTEGER NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL,
      category TEXT NOT NULL,
      pillar TEXT NOT NULL,
      protocol TEXT NOT NULL,
      tech_stack TEXT NOT NULL,
      endpoints TEXT NOT NULL,
      speed_goal TEXT NOT NULL,
      build_phase TEXT NOT NULL,
      description TEXT NOT NULL,
      data_shape TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS architecture_edges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      from_node TEXT NOT NULL,
      to_node TEXT NOT NULL,
      protocol TEXT NOT NULL,
      label TEXT NOT NULL
    );

    /* --- 4 Core Product Pillars --- */
    CREATE TABLE IF NOT EXISTS oral_sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      student_name TEXT NOT NULL,
      subject TEXT NOT NULL,
      work_summary TEXT NOT NULL,
      checklist_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_progress',
      overall_score REAL DEFAULT 0,
      verdict TEXT DEFAULT 'In progress',
      notes_json TEXT DEFAULT '[]',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS oral_turns (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      session_id TEXT NOT NULL,
      turn_index INTEGER NOT NULL,
      role TEXT NOT NULL,
      topic TEXT NOT NULL,
      content TEXT NOT NULL,
      score REAL,
      matched_json TEXT DEFAULT '[]',
      created_at TEXT NOT NULL,
      FOREIGN KEY (session_id) REFERENCES oral_sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exam_tracks (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL,
      name TEXT NOT NULL,
      who_uses_it TEXT NOT NULL,
      why_it_matters TEXT NOT NULL,
      description TEXT NOT NULL,
      target_score INTEGER NOT NULL DEFAULT 80
    );

    CREATE TABLE IF NOT EXISTS exam_questions (
      id TEXT PRIMARY KEY,
      track_id TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty INTEGER NOT NULL,
      prompt TEXT NOT NULL,
      key_points_json TEXT NOT NULL,
      sample_answer TEXT NOT NULL,
      common_mistake TEXT NOT NULL,
      mastery_pct REAL NOT NULL DEFAULT 0,
      attempts_count INTEGER NOT NULL DEFAULT 0,
      interval_days INTEGER NOT NULL DEFAULT 1,
      next_due_at TEXT NOT NULL,
      FOREIGN KEY (track_id) REFERENCES exam_tracks(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS exam_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id TEXT NOT NULL,
      track_id TEXT NOT NULL,
      answer_text TEXT NOT NULL,
      score REAL NOT NULL,
      points_hit_json TEXT NOT NULL,
      points_missed_json TEXT NOT NULL,
      feedback TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (question_id) REFERENCES exam_questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS writing_docs (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      course TEXT NOT NULL,
      student_name TEXT NOT NULL,
      rule_mode TEXT NOT NULL,
      draft_content TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'draft',
      summary_json TEXT DEFAULT '{}',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS writing_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      doc_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      summary TEXT NOT NULL,
      detail TEXT NOT NULL,
      used_helper INTEGER NOT NULL DEFAULT 0,
      checked_by_student INTEGER NOT NULL DEFAULT 0,
      char_delta INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (doc_id) REFERENCES writing_docs(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS job_scenarios (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      role_track TEXT NOT NULL,
      situation TEXT NOT NULL,
      prompt TEXT NOT NULL,
      checklist_json TEXT NOT NULL,
      minutes INTEGER NOT NULL DEFAULT 10
    );

    CREATE TABLE IF NOT EXISTS job_submissions (
      id TEXT PRIMARY KEY,
      scenario_id TEXT NOT NULL,
      candidate_name TEXT NOT NULL,
      project_link TEXT NOT NULL,
      answer_summary TEXT NOT NULL,
      scores_json TEXT NOT NULL,
      overall_score REAL NOT NULL,
      pacing_note TEXT NOT NULL,
      share_code TEXT NOT NULL,
      status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (scenario_id) REFERENCES job_scenarios(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS money_scenarios (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL,
      inputs_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      area TEXT NOT NULL,
      action TEXT NOT NULL,
      item_id TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  seedBase(db);
  seedV2Extensions(db);
  return db;
}

function seedBase(db) {
  const count = db.prepare('SELECT COUNT(*) AS c FROM market_facts').get().c;
  if (count > 0) return;

  const now = new Date().toISOString();
  const todayStr = now.slice(0, 10);
  const plusDays = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);

  db.prepare(
    `INSERT INTO student_profile (id, name, school, major, year_label, target_role, streak_days, xp_points, daily_goal_minutes, stage, campus_token, privacy_shield, reels_unlocked, pinned_college_id, pinned_hostel_id)
     VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'col-1', 'hos-1')`
  ).run('Alex (Sample Student)', 'State Tech Institute', 'Computer Science & Systems', 'Year 3', 'Backend & Product Engineer', 7, 1480, 120, 'in_college', 'Verified · Year 3 · State Tech', 1, 5);

  const addCourse = db.prepare(
    `INSERT INTO courses (id, code, title, instructor, room, schedule_days, schedule_time, credits, current_pct, target_pct, color_tag)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  [
    ['cs301', 'CS 301', 'Data Structures & Databases', 'Prof. Nair', 'Hall 204', 'Mon / Wed / Fri', '09:00 AM', 4, 91, 93, 'blue'],
    ['cs412', 'CS 412', 'Tech Policy & Ethics', 'Dr. Brooks', 'Seminar 12', 'Tue / Thu', '11:00 AM', 3, 87, 90, 'amber'],
    ['math240', 'MATH 240', 'Applied Probability', 'Prof. Alvarez', 'Science 108', 'Mon / Wed', '02:00 PM', 3, 84, 88, 'emerald'],
    ['bus210', 'BUS 210', 'Product & Operations', 'Prof. Patel', 'West 305', 'Tue / Thu', '03:00 PM', 3, 92, 92, 'slate'],
  ].forEach((c) => addCourse.run(...c));

  const addTask = db.prepare(
    `INSERT INTO student_tasks (id, course_id, title, kind, due_date, priority, weight_pct, status, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  [
    ['t-1', 'cs301', 'Finish SQL indexing lab & explain query plan', 'assignment', plusDays(1), 'high', 15, 'in_progress', now],
    ['t-2', 'cs412', 'Review fact-checks on AI policy essay', 'writing', plusDays(2), 'high', 20, 'todo', now],
    ['t-3', 'math240', 'Practice 10 Bayes rule problems before quiz', 'exam_prep', plusDays(3), 'normal', 10, 'todo', now],
    ['t-4', 'bus210', 'Prepare 5-minute spoken project defense', 'oral_check', plusDays(4), 'normal', 15, 'todo', now],
    ['t-5', null, 'Update GitHub portfolio & run mock interview', 'career', plusDays(6), 'normal', 0, 'done', now],
  ].forEach((t) => addTask.run(...t));

  const addNote = db.prepare('INSERT INTO study_notes (id, course_id, title, body, tags, updated_at) VALUES (?, ?, ?, ?, ?, ?)');
  [
    ['n-1', 'cs301', 'Why B-Tree Indexes Speed Up Lookups', 'A B-tree keeps keys sorted inside balanced pages so lookups take O(log n) steps instead of scanning every row.\n\nWatch out: adding too many indexes slows down inserts and updates because every index tree must stay in sync.', 'indexes, sql, midterm', now],
    ['n-2', 'math240', 'Bayes Rule in Plain English', 'Posterior = (Chance of evidence if true × Prior) / Total chance of evidence.\n\nAlways check the base rate first before jumping to conclusions on a rare test result.', 'probability, quiz', now],
    ['n-3', 'cs412', 'Why Text Detectors Fail in Classrooms', 'Writing checkers guess whether text sounds like an AI model, which often flags non-native English writers unfairly. Showing revision history plus a short 5-minute oral check proves real understanding.', 'policy, essay', now],
  ].forEach((n) => addNote.run(...n));

  const addCard = db.prepare('INSERT INTO flashcards (id, course_id, front, back, ease_level, interval_days, reviews_count, next_due_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  [
    ['fc-1', 'cs301', 'When does a database index actually hurt performance?', 'On write-heavy tables (lots of inserts/updates) or on columns with very few unique values.', 1, 1, 2, todayStr],
    ['fc-2', 'cs301', 'What does idempotent mean in a payment API?', 'Sending the exact same request twice produces the exact same result and never charges twice.', 2, 3, 4, todayStr],
    ['fc-3', 'math240', 'What is the base rate trap?', 'Ignoring how rare something is overall when reading a positive test result.', 1, 1, 1, todayStr],
    ['fc-4', 'bus210', 'Why test a product wedge on urgent buyers first?', 'People with an urgent budget adopt fast and give honest feedback instead of waiting 12 months.', 2, 4, 3, plusDays(2)],
  ].forEach((c) => addCard.run(...c));

  const addFocus = db.prepare('INSERT INTO focus_sessions (task_label, course_id, minutes, mode, completed_at) VALUES (?, ?, ?, ?, ?)');
  addFocus.run('SQL indexing lab', 'cs301', 50, 'deep_work', now);
  addFocus.run('Flashcards & Bayes practice', 'math240', 25, 'focus', now);

  const addHabit = db.prepare('INSERT INTO habits (id, title, target_per_week, done_this_week, checked_today) VALUES (?, ?, ?, ?, ?)');
  [
    ['h-1', 'Review due flashcards (10 min)', 7, 5, 1],
    ['h-2', 'Clean study notes after class', 5, 3, 0],
    ['h-3', 'One 25-min distraction-free sprint', 6, 4, 1],
    ['h-4', 'Practice explaining one topic out loud', 3, 2, 0],
  ].forEach((h) => addHabit.run(...h));

  const addProj = db.prepare('INSERT INTO portfolio_projects (id, title, course_or_tag, summary, link_url, skills, verified_score, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  [
    ['proj-1', 'Safe Billing Webhook Queue', 'CS 301 Capstone', 'Built a retry queue with idempotency keys and fallback timers so payment webhooks never double-charge.', 'github.com/example/billing-webhooks', 'SQLite, Node.js, Retries, Testing', 85, now],
    ['proj-2', 'Campus Study Planner Prototype', 'BUS 210 Project', 'Mapped student weekly deadlines and ran 12 peer feedback interviews to trim cluttered menus.', 'github.com/example/study-planner', 'Product Design, SQL, Interviews', 82, now],
  ].forEach((p) => addProj.run(...p));

  const addFact = db.prepare('INSERT INTO market_facts (label, value, detail, source_note, sort_order) VALUES (?, ?, ?, ?, ?)');
  [
    ['Global education tech spend', '$200B+', 'Schools, companies, and learners still spend heavily every year.', 'Market scan (2025-2026)', 1],
    ['Startup funding shift', '-88%', 'Investors stopped funding generic course sites and reward real daily tools.', 'NewMarketPitch (2025-2026)', 2],
    ['Students using chatbots', '85-94%', 'Almost every student uses chatbots for study and homework already.', 'Digital Education Council', 3],
    ['Schools with clear rules', '<26%', 'Most schools still lack clear rules or tools to handle this fairly.', 'Global campus surveys', 4],
  ].forEach((f) => addFact.run(...f));

  const addGap = db.prepare(
    `INSERT INTO market_gaps (id, rank, title, short_name, route_key, line_color, problem, why_others_fail, who_pays, pricing_idea, why_it_sticks, first_version, build_phase)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  [
    ['oral-defense', 1, '5-Minute Oral Check (Prove You Know Your Work)', 'Oral Check', 'oral', 'blue', 'Take-home essays are easy to fake, AI guesses accuse honest students, and webcam spying feels creepy.', 'Plagiarism tools guess from writing style; school portals never ask follow-up questions.', 'Companies training staff, certifiers, and universities', '$5-$15 per check or yearly team plan', 'Clear voice follow-ups + simple rubric scoring', 'Paste assignment -> share link -> 5-min Q&A -> scorecard', 'Step 1 (Start here)'],
    ['licensure-coach', 2, 'Tough Exam & License Coach', 'Exam Coach', 'exams', 'emerald', 'General chatbots answer one question and forget what you struggled with last week.', 'Flashcard apps test memory only; course sites just play long videos.', 'Nursing, medical, finance, law students & training teams', '$25-$80/mo student or team seat', 'Remembers every weak topic and schedules review dates', 'Voice & short-answer drills focused only on weak spots', 'Step 2 (Grow)'],
    ['audited-workspace', 3, 'Honest Writing & Project Desk', 'Writing Desk', 'writing', 'amber', 'Nearly all students use study helpers, yet schools try to ban them instead of checking work steps.', 'Google Docs and Canvas only hand teachers a finished file with zero edit context.', 'College departments, bootcamps, and high schools', '$8-$15 per student each semester', 'Replaces unfair AI detectors with an honest 10-second timeline', 'Clean editor + allowed helper + edit & fact-check log', 'Step 2 (Grow)'],
    ['live-placement', 4, 'Job & Real-Work Skill Proof', 'Job Prep', 'career', 'slate', 'Employers stopped trusting online certificates and remote coding puzzles due to stealth cheating.', 'Job boards only show resumes and fakeable tests instead of real project defense.', 'Hiring teams, recruiters, and career offices', '$20-$50 per candidate checked', 'Connects verified students directly to employers', '10-minute project defense -> tamper-proof shareable skill link', 'Step 3 (Scale)'],
  ].forEach((g) => addGap.run(...g));

  // Oral, Exams, Writing, Job, Money seed
  db.prepare(`INSERT INTO oral_sessions (id, title, student_name, subject, work_summary, checklist_json, status, overall_score, verdict, notes_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run('oral-1', 'SQL Indexing & Payment Queue Defense', 'Alex (Sample)', 'CS 301 · Databases', 'Built a payment webhook processor with B-tree indexes and retry queues so customers are never charged twice.', JSON.stringify([{ topic: 'How it works', weight: 35, keywords: ['index', 'queue', 'latency', 'fast', 'lookup', 'key', 'database'] }, { topic: 'What if something breaks', weight: 35, keywords: ['retry', 'timeout', 'fallback', 'duplicate', 'safe', 'recover'] }]), 'completed', 84, 'Clearly understood', JSON.stringify(['Explained trade-offs clearly without reading from a script.']), now, now);
  db.prepare('INSERT INTO oral_turns (session_id, turn_index, role, topic, content, score, matched_json, created_at) VALUES (?, 1, ?, ?, ?, NULL, ?, ?)')
    .run('oral-1', 'checker', 'How it works', 'Why did you use a unique key and a queue instead of writing directly to the database on every webhook?', '[]', now);
  db.prepare('INSERT INTO oral_turns (session_id, turn_index, role, topic, content, score, matched_json, created_at) VALUES (?, 2, ?, ?, ?, 84, ?, ?)')
    .run('oral-1', 'student', 'How it works', 'A queue keeps latency low during spikes, and the unique database key stops duplicate charges right away.', JSON.stringify(['queue', 'latency', 'database', 'key']), now);

  db.prepare(`INSERT INTO oral_sessions (id, title, student_name, subject, work_summary, checklist_json, status, overall_score, verdict, notes_json, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run('oral-2', 'Hospital Sepsis Triage Plan (Practice)', 'Alex (Sample)', 'Nursing / Clinical Prep', 'First-hour plan for a patient arriving with fever, fast pulse, and low blood pressure.', JSON.stringify([{ topic: 'First safety step', weight: 40, keywords: ['oxygen', 'airway', 'fluid', 'pressure', 'culture', 'fast'] }, { topic: 'Medicine checks', weight: 35, keywords: ['allergy', 'kidney', 'dose', 'slow', 'check'] }]), 'in_progress', 0, 'Waiting for your answer', JSON.stringify([]), now, now);
  db.prepare('INSERT INTO oral_turns (session_id, turn_index, role, topic, content, score, matched_json, created_at) VALUES (?, 1, ?, ?, ?, NULL, ?, ?)')
    .run('oral-2', 'checker', 'First safety step', 'With blood pressure at 82/48 and low oxygen, what do you actually do in the first five minutes and why?', '[]', now);

  const addTrack = db.prepare('INSERT INTO exam_tracks (id, code, name, who_uses_it, why_it_matters, description, target_score) VALUES (?, ?, ?, ?, ?, ?, ?)');
  [
    ['nclex', 'NCLEX-RN', 'Nursing License Exam', 'Nursing students', 'Must pass to work as a nurse', 'Practice bedside priority choices and medicine safety checks.', 80],
    ['cs-sys', 'Systems', 'Coding & System Design', 'CS students & grads', 'Core technical interviews', 'Practice explaining databases, caching, and outages clearly.', 80],
    ['cpa', 'CPA', 'Accounting & Controls', 'Finance & accounting majors', 'Required for CPA license', 'Practice revenue timing and internal control rules.', 78],
  ].forEach((t) => addTrack.run(...t));

  const addExamQ = db.prepare(`INSERT INTO exam_questions (id, track_id, topic, difficulty, prompt, key_points_json, sample_answer, common_mistake, mastery_pct, attempts_count, interval_days, next_due_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
  [
    ['eq-1', 'nclex', 'Airway & Low Blood Pressure', 3, 'A post-op patient has high fever, HR 128, BP 84/50, oxygen 90%. What are your first two steps?', JSON.stringify(['oxygen', 'airway', 'fluid', 'culture', 'call']), 'Give oxygen first, start IV fluids and draw cultures fast, and call the doctor.', 'Waiting on lab tests before fixing oxygen and low blood pressure.', 45, 2, 1, todayStr],
    ['eq-2', 'cs-sys', 'Stopping Duplicate Charges', 2, 'A phone app taps Pay twice on bad Wi-Fi. How do you guarantee only one charge happens?', JSON.stringify(['key', 'unique', 'database', 'same', 'retry']), 'Send a unique idempotency key from the app and enforce uniqueness in the database.', 'Trying to block double-clicks only on the phone UI.', 58, 1, 1, todayStr],
    ['eq-3', 'cpa', 'Counting Upfront Software Cash', 3, 'A client pays $12,000 upfront for 1 year of software. Can you count all $12,000 as day-1 revenue?', JSON.stringify(['month', 'over time', 'unearned', 'deliver']), 'No. Record unearned revenue and recognize it month by month as service is delivered.', 'Counting upfront cash immediately as revenue.', 50, 1, 1, todayStr],
  ].forEach((q) => addExamQ.run(...q));

  db.prepare(`INSERT INTO writing_docs (id, title, course, student_name, rule_mode, draft_content, status, summary_json, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run('doc-1', 'Why Schools Should Stop Using AI Guessers', 'CS 412 · Tech Policy', 'Alex (Sample)', 'Helper allowed with full edit history', 'Almost 9 out of 10 students already use study chatbots, yet fewer than 1 in 4 schools have clear rules.\n\nText-guessing tools punish honest writers. A better answer is keeping a clear draft history plus a short 5-minute spoken check.', 'submitted', JSON.stringify({ human_checked_pct: 80, helper_steps: 2, student_steps: 3, big_pastes: 0, status_label: 'Clear, honest process' }), now);
  db.prepare('INSERT INTO writing_events (doc_id, event_type, summary, detail, used_helper, checked_by_student, char_delta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run('doc-1', 'outline', 'Wrote 3-part outline', 'Planned problem, detector flaws, and oral check solution.', 0, 1, 180, now);

  db.prepare('INSERT INTO job_scenarios (id, title, role_track, situation, prompt, checklist_json, minutes) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .run('job-1', 'Fix a Broken Payment Webhook', 'Backend Engineer', 'A partner outage caused retry storms and duplicate charges.', 'Explain one project you built, then walk through how you stop duplicate charges safely.', JSON.stringify([{ name: 'Finding the bug', weight: 35, keywords: ['key', 'duplicate', 'queue', 'timeout', 'database'] }, { name: 'Code ownership', weight: 35, keywords: ['test', 'index', 'rollback'] }, { name: 'User comms', weight: 30, keywords: ['refund', 'notify', 'status'] }]), 10);
  db.prepare(`INSERT INTO job_submissions (id, scenario_id, candidate_name, project_link, answer_summary, scores_json, overall_score, pacing_note, share_code, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .run('jsub-1', 'job-1', 'Alex (Sample)', 'github.com/example/billing-webhooks', 'Use a unique key in the database to block duplicate charges, queue retries, test rollback, and refund affected users.', JSON.stringify({ 'Finding the bug': 88, 'Code ownership': 80, 'User comms': 84 }), 84, 'Steady pace · linked to real project', createHash('jsub-1|job-1|84|' + now), 'verified', now);

  db.prepare('INSERT INTO money_scenarios (id, name, description, inputs_json, updated_at) VALUES (?, ?, ?, ?, ?)')
    .run('m-base', 'Steady Plan (Editable)', 'Start with Oral Check & Exam Coach, then add schools and hiring partners.', JSON.stringify({ oralOrgs: 15, oralYearlyPrice: 18000, oralGrowthPct: 110, studentProUsers: 1800, studentMonthlyPrice: 18, studentGrowthPct: 130, schoolCount: 8, schoolStudentsEach: 1000, schoolPricePerYear: 16, schoolGrowthPct: 100, hiringCompanies: 10, screensPerMonth: 90, pricePerScreen: 28, hiringGrowthPct: 140, marginPct: 78, monthlyCosts: 42000 }), now);

  db.prepare('INSERT INTO activity_log (area, action, item_id, message, created_at) VALUES (?, ?, ?, ?, ?)')
    .run('system', 'ready', 'onedesk_v2', 'OneDesk v2 Student Super App loaded (36 SQLite tables).', now);
}

function seedV2Extensions(db) {
  const now = new Date().toISOString();

  // Upsert all 22 incumbents (17 original + 5 newly named competitors: PW, Reddit, Instagram, Hostel Dekho, College Dekho!)
  const addInc = db.prepare(
    `INSERT OR IGNORE INTO incumbents (name, layer, segment, scale_note, what_they_do, what_they_miss, risk_level, our_opening)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  [
    ['College Dekho', 'College Hunt', 'Admissions & counseling', 'Major Indian portal', 'Lists colleges, cutoffs, brochures, and connects tele-counselors.', 'Floods students with spam calls by selling phone numbers to private colleges; reviews feel biased.', 'High', 'Zero-Spam College Finder'],
    ['Hostel Dekho', 'Campus Living', 'PG & hostel search', 'Regional PG aggregators', 'Shows PG rooms, monthly rent, and contact numbers.', 'Fake or old photos, hidden broker fees, and bait-and-switch rent prices.', 'High', 'Student-Checked Hostels'],
    ['Physics Wallah (PW)', 'Exam Prep & Coaching', 'JEE/NEET/Boards batches', 'Millions of aspirants', 'Affordable video batches, PDF notes, DPPs, and doubt portals.', 'Doubt replies lag at peak hours; drops students once they enter college with zero GPA/job tools.', 'Medium', '60s Doubt Unblocker + Full OS'],
    ['Reddit (Student Subs)', 'Campus Community', 'r/Indian_Academia, r/Btechtards', 'Huge organic traffic', 'Honest anonymous discussions on exams, hostels, and placements.', 'Anyone can fake credentials; good threads get buried in clutter and panic.', 'Medium', 'Verified Anonymous Campus Rooms'],
    ['Instagram', 'Social & Reels', 'Student life & creators', 'Ubiquitous daily habit', 'Short reels, campus memes, clubs, and creator tips.', 'Steals 2-3 hours/day with addictive ads and brain-rot doomscrolling.', 'High', 'Focus-Unlocked Study Reels'],
    ['Coursera', 'Courses & Videos', 'College & job courses', '200M+ signed-up users', 'Video lessons, quizzes, and certificates.', 'Employers distrust video completion certificates.', 'Medium', 'Job Prep Skill Check'],
    ['Udemy', 'Courses & Videos', 'Self-paced courses', 'Huge course catalog', 'Recorded classes on coding and work skills.', 'Watching videos does not prove real job skill.', 'Medium', 'Real Scenario Practice'],
    ['Skillsoft', 'Courses & Videos', 'Company training', 'Enterprise L&D', 'Mandatory safety and compliance videos.', 'Clicking through slides does not prove retention.', 'Medium', 'Short Voice Check'],
    ['upGrad', 'Courses & Videos', 'Career programs', 'Online cohorts', 'Guided university-partner programs.', 'Human grading and mentoring is slow and costly.', 'Low-Medium', 'Auto Oral Check'],
    ['Eruditus', 'Courses & Videos', 'Executive classes', '~$448M revenue scale', 'University-branded business programs.', 'High price; few post-course mastery checks.', 'Low', 'Practice Case Defense'],
    ['Duolingo', 'Daily Study Apps', 'Language learning', '$1B+ revenue scale', 'Daily streaks, short drills, and voice chats.', 'Only covers languages, not classes or jobs.', 'Low', 'Exam & License Coach'],
    ['Quizlet', 'Daily Study Apps', 'Flashcards', 'Student study sets', 'Flashcards and matching games.', 'Surface memorization only; weak for deep exams.', 'High', 'Notes + Mistake Vault'],
    ['Khanmigo', 'Study Helpers', 'K-12 tutoring', 'Trusted K-12 reach', 'Socratic hints without giving away answers.', 'No college planner, housing, or job proof.', 'Low', 'All-in-One Student OS'],
    ['ChatGPT / Claude', 'Study Helpers', 'General chatbots', 'Used everywhere', 'Answers homework and writes essays quickly.', 'Disconnected from classes, honest edit history, and peer proof.', 'Huge shift', 'Honest Writing Desk'],
    ['Chegg', 'Study Helpers', 'Homework answers', 'Traffic & sales fell hard', 'Paid textbook solutions.', 'Killed by free chatbots almost overnight.', 'Critical', 'Never copy this'],
    ['MagicSchool', 'Teacher Tools', 'Teacher worksheets', 'Fast teacher growth', 'Drafts lesson plans and quizzes.', 'Saves teacher prep time; does not verify student mastery.', 'Low', '5-Min Oral Check'],
    ['Brisk', 'Teacher Tools', 'Browser helper', 'Chrome teacher tool', 'Quick feedback drafts.', 'Does not give students a daily study OS.', 'Low-Medium', 'Process Timeline'],
    ['Google Classroom', 'School Hubs', 'Daily class folders', 'Massive K-12 reach', 'Collects files and posts announcements.', 'Sees only the final file, not honest work steps.', 'Low', 'Writing Desk Plug-in'],
    ['Canvas', 'School Hubs', 'College portal', 'Main university hub', 'Syllabi, assignments, and grades.', 'No flashcards, focus timer, oral check, or job proof.', 'Low', 'One-click LMS link'],
    ['Blackboard', 'School Hubs', 'University software', 'Entrenched contracts', 'Course folders and old quizzes.', 'Outdated UI; poor AI process handling.', 'Medium', 'Modern Student OS'],
    ['Moodle', 'School Hubs', 'Open-source portal', 'Global campuses', 'Customizable course pages.', 'Missing modern voice checks and process logs.', 'Low', 'Open Plug-in'],
    ['Turnitin', 'School Hubs', 'Plagiarism check', 'Legacy cheating tool', 'Similarity scan and AI-text guessing.', 'AI detectors falsely accuse honest writers.', 'High', 'Replace with Oral Check + History'],
  ].forEach((row) => addInc.run(...row));

  // Always refresh architecture nodes/edges to v2 28-node modular scale map
  db.exec('DELETE FROM architecture_edges; DELETE FROM architecture_nodes;');
  const addNode = db.prepare(
    `INSERT INTO architecture_nodes (id, layer, layer_order, col_index, title, subtitle, category, pillar, protocol, tech_stack, endpoints, speed_goal, build_phase, description, data_shape)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  [
    // L0: Screens & Access
    ['ch-student', '1. Student & Campus Apps', 0, 0, 'Student Super App (PWA)', 'Offline-ready web & mobile dock', 'channel', 'Student OS', 'HTTPS + IndexedDB', 'React 18 + Tailwind + Motion + PWA', '/today, /learn, /campus, /community', 'Works offline', 'Step 1', '5-mode Student OS with bottom dock, 3D flashcards, timetable grid, PW-style doubts, and offline study cache.', '{ stage, courses, notes, cards, offline_queue }'],
    ['ch-living', '1. Student & Campus Apps', 0, 1, 'College & Hostel Explorer', 'Zero-spam rankings + live PG check', 'channel', 'Campus & Living', 'HTTPS / JSON', 'Map & filter cards + live video proof', '/api/campus/colleges, /hostels', '<200ms filter', 'Step 1', 'Lets students compare cutoffs, 4-yr costs, and verified hostel walkthroughs without leaking phone numbers.', '{ college_id, cutoff, total_cost, verified_reviews }'],
    ['ch-community', '1. Student & Campus Apps', 0, 2, 'Campus Rooms & Study Reels', 'Anonymous verified threads + 60s cards', 'channel', 'Community', 'WSS + HTTPS', 'Swipe deck + verified badge threads', '/api/community/posts, /reels', 'Focus-capped', 'Step 2', 'Replaces noisy Reddit & addictive Instagram with college-verified rooms and focus-unlocked study reels.', '{ folder, author_badge, reels_unlocked }'],
    ['ch-org', '1. Student & Campus Apps', 0, 3, 'Teacher & Employer Portals', 'LTI 1.3 + verified hiring links', 'channel', 'Shared', 'LTI 1.3 / REST', 'Canvas/Moodle embed + public verify', '/lti/launch, /api/job/verify/:code', '<300ms verify', 'Step 2', 'Gives professors 10-sec writing timelines and gives recruiters tamper-proof skill scores.', '{ doc_timeline, oral_score, share_code }'],

    // L1: Gateway & Trust Shield
    ['gw-api', '2. Modular API & Trust Shield', 1, 0, 'Modular Route Gateway', 'Clean split routes + Zod validation', 'gateway', 'Shared', 'HTTP / JSON', 'routes/student, campus, community, system', '/api/*', '<35ms reply', 'Step 1', 'Clean domain route modules with strict input validation replacing one giant server file.', '{ validated_payload, status }'],
    ['gw-vault', '2. Modular API & Trust Shield', 1, 1, 'Private Identity Vault', 'Phone & .edu ID never sold', 'gateway', 'Privacy Moat', 'Encrypted Vault', 'AES-256 PII store + Zero-Spam guard', '/auth/verify-campus', 'Zero lead sales', 'Step 1', 'Stores phone & college ID in an isolated vault so zero private colleges or PG brokers ever get spam leads.', '{ user_id, encrypted_edu_id, never_share: true }'],
    ['gw-token', '2. Modular API & Trust Shield', 1, 2, 'Anonymous Campus Proof', 'Prove college/hostel without real name', 'gateway', 'Privacy Moat', 'Signed Token', 'EdDSA badge: "Verified · Yr 3 · Hostel"', '/api/auth/proof-badge', '100% honest', 'Step 1', 'Issues verifiable campus & hostel resident badges so reviews stay anonymous yet 100% authentic.', '{ campus_token, hostel_id, year }'],
    ['gw-rooms', '2. Modular API & Trust Shield', 1, 3, 'Scoped WebSocket & SSE Bus', 'Room-level live chat & doubt updates', 'gateway', 'Shared', 'WS + SSE', 'Channels: campus:{id}, study:{id}', '/api/events, /ws/rooms', 'Real-time', 'Step 2', 'Routes live study sprints, roommate bill updates, and doubt replies only to members in that room.', '{ channel, room_id, event, ts }'],

    // L2: Core Pillars & Super App Modules
    ['pil-learn', '3. Daily Learning & Exam Pillars', 2, 0, 'Doubt Solver & Mistake Vault', 'PW rival: 60s hints + Hinglish/EN', 'pillar', 'Learn', 'REST', 'Step-by-step hints + 3-day DPP queue', '/api/learn/doubts, /dpp', 'Instant hint', 'Step 1', 'Unblocks students line-by-line instead of slow text dumps, and auto-saves wrong MCQs to Mistake Vault.', '{ doubt_id, hint_en, hint_hinglish, vault }'],
    ['pil-oral', '3. Daily Learning & Exam Pillars', 2, 1, 'Oral Check & Exam Coach', '5-min spoken check + NCLEX/CPA drills', 'pillar', 'Oral Check', 'REST + Speech', 'Browser voice + adaptive follow-ups', '/api/oral/*, /api/exams/*', '<200ms grade', 'Step 1', 'Tests real understanding out loud and schedules tough exam topics until mastery hits target.', '{ session_id, topic, mastery_pct, next_due }'],
    ['pil-write', '3. Daily Learning & Exam Pillars', 2, 2, 'Honest Writing Desk', 'Edit timeline replaces AI detectors', 'pillar', 'Writing Desk', 'REST', 'Draft editor + helper + paste alerts', '/api/writing/docs, /events', '<60ms save', 'Step 2', 'Logs outlines, rewrites, helper prompts, and big pastes cleanly so honest students never get falsely flagged.', '{ doc_id, student_checked_pct, big_pastes }'],
    ['pil-job', '3. Daily Learning & Exam Pillars', 2, 3, 'Career & Skill Proof Hub', 'Projects + scenarios + senior referrals', 'pillar', 'Job Prep', 'REST', 'Portfolio defense + SHA-256 links', '/api/job/*', '<150ms issue', 'Step 3', 'Turns real student projects and mock job checks into verified shareable links trusted by employers.', '{ project_id, overall_score, share_code }'],

    // L3: Living, Community & Intelligence Engines
    ['eng-match', '4. Living, Social & Match Engines', 3, 0, 'College ROI & Hostel Trust Engine', 'Rank vs 4-yr cost + broker filter', 'engine', 'Campus & Living', 'Internal Engine', 'Cutoff predictor + resident freshness check', 'evaluateCollegeRoi()', '<40ms rank', 'Step 1', 'Sorts colleges by real net cost vs median pay, and scores hostels by fresh student-uploaded video proof.', '{ cutoff_fit, roi_ratio, resident_trust }'],
    ['eng-split', '4. Living, Social & Match Engines', 3, 1, 'Roommate & Bill Split Engine', 'Sleep/habit match + hostel ledger', 'engine', 'Campus & Living', 'Internal Engine', 'Compatibility scorer + equal/custom split', '/api/campus/splits', '<30ms settle', 'Step 1', 'Matches roommates cleanly and tracks shared PG rent, Wi-Fi, and mess bills with instant settle-up.', '{ match_pct, owed_by, settled }'],
    ['eng-study', '4. Living, Social & Match Engines', 3, 2, 'Spaced Review & Focus Engine', '1d/3d/7d cards + reel unlock gate', 'engine', 'Student OS', 'Internal Engine', 'Flashcard scheduler + sprint -> reels lock', '/api/study/*, /api/focus/*', '<25ms update', 'Step 1', 'Reschedules flashcards & DPPs, tracks 8-bit study streaks, and unlocks Study Reels only after focus sprints.', '{ next_due, streak_days, reels_unlocked }'],
    ['eng-money', '4. Living, Social & Match Engines', 3, 3, 'Scholarship, Wallet & Plan Math', 'Budget + GPA + 3-yr business model', 'engine', 'Shared', 'Internal Engine', 'GPA final target + budget + ARR projection', '/api/money/*, /api/classes/gpa', '<20ms math', 'Step 1', 'Helps students track pocket money/scholarships and lets you model platform revenue across all tiers.', '{ gpa_needed, balance, year3_sales }'],

    // L4: Data, Search & Media Storage
    ['db-pg', '5. Data, Search & Media Layer', 4, 0, 'Primary Relational DB', 'SQLite (Local) -> PostgreSQL', 'data', 'Shared', 'SQL (WAL)', '36 normalized tables with FK safety', 'server/db.mjs', '<10ms query', 'Step 1', 'Stores courses, notes, flashcards, colleges, hostels, doubts, campus posts, oral checks, and skill proofs.', '36 structured relational tables'],
    ['db-search', '5. Data, Search & Media Layer', 4, 1, 'Fast Search & Filter Index', 'Typo-tolerant college/hostel/doubt search', 'data', 'Shared', 'FTS5 / Meili', 'Instant query across 5+ catalogs', '/api/campus?q=, /api/market?q=', '<30ms search', 'Step 2', 'Powers instant search across colleges, PG amenities, PW-style doubts, old exam papers, and campus posts.', '{ index_name, query, filters, hits }'],
    ['db-cdn', '5. Data, Search & Media Layer', 4, 2, 'Media & Video Proof Vault', 'Hostel walkthroughs, PDFs, swipe reels', 'data', 'Shared', 'S3 + CDN', 'EXIF date check + auto-expiring audio', 'Pre-signed CDN URLs', 'Fast load', 'Step 2', 'Holds student-verified PG room videos, handwritten PDF notes, and Study Reel visual cards.', '{ media_id, verified_date, cdn_url }'],
    ['db-proof', '5. Data, Search & Media Layer', 4, 3, 'Tamper-Proof Skill & Audit Log', 'SHA-256 credentials + honest history', 'data', 'Shared', 'Append + SHA-256', 'Immutable activity log + verify API', '/api/job/verify/:code', '<20ms check', 'Step 1', 'Prevents fake certificates and records every writing step, grade update, and verified credential.', '{ share_code, valid, issued_at }'],

    // L5: Background Jobs, AI & Hosting
    ['inf-queue', '6. Background Workers & Infra', 5, 0, 'Background Job Queue', 'Video checks, PDF notes, deadline alerts', 'infra', 'Shared', 'Async Jobs', 'Worker queue (BullMQ / Redis)', 'Async background tasks', 'Zero UI lag', 'Step 2', 'Handles video compression, checking hostel photo dates, and sending deadline reminders without slowing clicks.', '{ job_id, type, status }'],
    ['inf-ai', '6. Background Workers & Infra', 5, 1, 'Swappable Model Bridge', 'Use Gemini, Claude, or local models', 'infra', 'Shared', 'HTTPS Adapter', 'Zero vendor lock-in + zero training', 'Swappable provider', 'No lock-in', 'Step 2', 'Routes doubt hints, oral checks, and bilingual Hinglish explanations while guaranteeing student notes are never trained on.', '{ provider, model, privacy_safe }'],
    ['inf-sync', '6. Background Workers & Infra', 5, 2, 'Offline Sync & Health Monitor', 'IndexedDB cache + uptime & table check', 'infra', 'Shared', 'Sync + Health', 'Local queue + /api/backend/status', '/api/backend/status', 'Always ready', 'Step 1', 'Keeps notes and flashcards working in weak hostel Wi-Fi and tracks live server uptime & row counts.', '{ pending_sync, uptime_s, tables }'],
    ['inf-bill', '6. Background Workers & Infra', 5, 3, 'Fair Student-First Monetization', 'Free core OS; zero lead-selling ever', 'infra', 'Business', 'Subscriptions', 'Student Pro + Exam Packs + Schools + Hiring', '/api/money/scenarios', 'Zero spam', 'Step 3', 'Makes money from optional Exam Coach/Pro packs, school tools, and hiring checks—never selling student phone numbers.', '{ plan, zero_lead_sales: true }'],
  ].forEach((n) => addNode.run(...n));

  const addEdge = db.prepare('INSERT INTO architecture_edges (from_node, to_node, protocol, label) VALUES (?, ?, ?, ?)');
  [
    ['ch-student', 'gw-api', 'HTTP/Offline', 'Daily tasks, notes, doubts'],
    ['ch-living', 'gw-api', 'HTTPS', 'College & hostel search'],
    ['ch-community', 'gw-rooms', 'WSS', 'Live campus threads & reels'],
    ['ch-org', 'gw-api', 'LTI / REST', 'Teacher & employer views'],
    ['gw-api', 'gw-vault', 'Encrypt', 'Isolate phone & .edu ID'],
    ['gw-vault', 'gw-token', 'Sign', 'Issue anonymous proof badge'],
    ['gw-api', 'gw-rooms', 'Broadcast', 'Live room updates'],
    ['gw-token', 'ch-community', 'Verify', 'Show verified student tag'],
    ['gw-api', 'pil-learn', 'Route', 'Doubts & mistake vault'],
    ['gw-api', 'pil-oral', 'Route', 'Oral check & exam drills'],
    ['gw-api', 'pil-write', 'Route', 'Writing history steps'],
    ['gw-api', 'pil-job', 'Route', 'Job scenarios & referrals'],
    ['ch-living', 'eng-match', 'Rank', 'Zero-spam ROI & PG trust'],
    ['ch-living', 'eng-split', 'Compute', 'Roommates & bill split'],
    ['pil-learn', 'eng-study', 'Schedule', '3-day mistake review'],
    ['ch-student', 'eng-study', 'Timer', 'Unlock study reels'],
    ['ch-student', 'eng-money', 'Calc', 'GPA, wallet, scholarships'],
    ['pil-oral', 'inf-ai', 'Adapter', 'Voice & Hinglish hints'],
    ['pil-job', 'db-proof', 'SHA-256', 'Sign skill share link'],
    ['eng-match', 'db-search', 'Query', 'Instant filter search'],
    ['eng-study', 'db-pg', 'SQL', 'Save notes & flashcards'],
    ['eng-split', 'db-pg', 'SQL', 'Save shared hostel bills'],
    ['pil-write', 'db-proof', 'Append', 'Honest work timeline'],
    ['ch-living', 'db-cdn', 'Stream', 'Live hostel video proof'],
    ['db-cdn', 'inf-queue', 'Process', 'Check photo/video dates'],
    ['db-pg', 'inf-sync', 'Inspect', 'Offline sync & health'],
    ['gw-rooms', 'inf-bill', 'Track', 'Pro & hiring usage'],
  ].forEach((e) => addEdge.run(...e));

  // Seed v2 tables if empty
  if (db.prepare('SELECT COUNT(*) AS c FROM colleges').get().c === 0) {
    const addCol = db.prepare(`INSERT INTO colleges (id, name, city, exam_type, cutoff_rank, total_4yr_cost, median_pkg, verified_rating, placement_truth, hostel_note, zero_spam) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`);
    [
      ['col-1', 'NIT Surathkal (Public)', 'Mangalore', 'JEE Main', 4200, 780000, 1650000, 4.6, '88% placed on campus; core tech & analytics strong.', 'Old blocks affordable; fast campus fiber; clean private beach access.', ],
      ['col-2', 'DTU Delhi (Public)', 'New Delhi', 'JEE Main', 12500, 960000, 1480000, 4.4, 'Strong software hiring; large batch size means competitive CGPA.', 'Outside PGs in Rohini abundant (Rs 8k-12k/mo).', ],
      ['col-3', 'RVCE Bengaluru', 'Bengaluru', 'COMEDK / KCET', 1800, 1450000, 1250000, 4.2, 'Great city tech exposure; strict attendance rules in Year 1-2.', 'Campus hostel limited; many zero-broker student PGs nearby.', ],
      ['col-4', 'Private Metro University (Example)', 'Pune', 'Direct / Entrance', 55000, 2150000, 620000, 3.1, 'Heavy marketing brochures; real median package much lower than advertised top offer.', 'Expensive mandatory Year-1 hostel with strict 8 PM curfew.', ],
    ].forEach((c) => addCol.run(...c));

    db.prepare('INSERT INTO college_reviews (college_id, author_badge, rating, pros, cons, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run('col-1', 'Verified · B.Tech Year 4 · NITK', 4.7, 'Peer coding culture is great and tuition + hostel stays under Rs 8L total.', 'Mess menu gets repetitive mid-semester; humid weather.', now);
    db.prepare('INSERT INTO college_reviews (college_id, author_badge, rating, pros, cons, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run('col-4', 'Verified · Year 2 · Alumni Note', 3.0, 'Nice buildings and clubs.', 'High fees vs realistic Rs 6.2L median salary; watch out for hype claims.', now);

    const addHos = db.prepare(`INSERT INTO hostels (id, name, near_campus, distance_km, monthly_all_in, deposit, wifi_mbps, mess_rating, curfew_rule, live_proof_date, verified_residents, zero_broker, honest_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`);
    [
      ['hos-1', 'GreenOak Student Residency (2-Sharing)', 'State Tech North Gate', 0.4, 8500, 8500, 145, 4.3, 'No curfew for students with ID', 'Walkthrough recorded 4 days ago', 19, 'Includes electricity up to 120 units + 3 meals. Quiet study floor on 3rd level.'],
      ['hos-2', 'Scholar Hive Co-Living PG', 'Metro Station / Engineering Block', 0.9, 10200, 10200, 210, 4.5, '11:30 PM gate rule', 'Walkthrough recorded yesterday', 31, 'Verified fast Wi-Fi speed test (210 Mbps). Weekly laundry + fresh evening tiffin included.'],
      ['hos-3', 'Budget Boys & Girls Annex (3-Sharing)', 'South Bus Stop', 1.3, 6200, 5000, 65, 3.6, '10:30 PM curfew', 'Walkthrough recorded 6 days ago', 11, 'Very affordable all-in rent. Backup inverter works; lunch menu is basic but hygienic.'],
    ].forEach((h) => addHos.run(...h));

    const addRoom = db.prepare('INSERT INTO roommates (id, alias, campus, budget_max, sleep_style, study_style, cleanliness, bio) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    [
      ['rm-1', 'Rohan K. (Year 2 CS)', 'State Tech', 9500, 'Night owl (1 AM)', 'Quiet headphones', 'Neat', 'Looking for 1 clean roommate near North Gate. Splits groceries and Wi-Fi fairly.'],
      ['rm-2', 'Sneha M. (Year 3 ECE)', 'State Tech', 11000, 'Early riser (11 PM)', 'Desk + library', 'Very tidy', 'Prefers bright ventilated twin room with zero smoking and steady study routine.'],
      ['rm-3', 'Kabir D. (Prep / Year 1)', 'Metro Hub', 7500, 'Balanced (12 AM)', 'Late-night problem sets', 'Moderate', 'Quiet, cooks simple breakfast, splits mess & electricity evenly.'],
    ].forEach((r) => addRoom.run(...r));

    const addSplit = db.prepare('INSERT INTO expense_splits (id, title, paid_by, total_amount, people_count, settled, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)');
    addSplit.run('sp-1', 'March Fiber Wi-Fi + Electricity Top-up', 'Alex (You)', 2400, 3, 0, now);
    addSplit.run('sp-2', 'Shared Water Filter & Cleaning Supplies', 'Rohan K.', 900, 3, 1, now);

    const addSchol = db.prepare('INSERT INTO scholarships (id, name, provider, amount_year, eligibility, deadline, applied) VALUES (?, ?, ?, ?, ?, ?, ?)');
    [
      ['sch-1', 'Merit-cum-Means STEM Grant', 'State Higher Ed Dept', 50000, 'Family income < Rs 8L/yr + GPA >= 8.0', '2026-04-30', 0],
      ['sch-2', 'Open Source Student Builder Stipend', 'Tech Foundation India', 75000, 'Any undergrad with 1 verified live project', '2026-05-15', 1],
      ['sch-3', 'First-Gen College Hostel Aid', 'Alumni Endowment', 36000, 'Outstation students living in verified hostels', '2026-06-01', 0],
    ].forEach((s) => addSchol.run(...s));

    const addBud = db.prepare('INSERT INTO budget_entries (label, category, amount, entry_type, created_at) VALUES (?, ?, ?, ?, ?)');
    addBud.run('Monthly Allowance + Part-time Lab', 'Income', 14000, 'income', now);
    addBud.run('Hostel & Mess Rent', 'Housing', 8500, 'expense', now);
    addBud.run('Textbooks & Exam Fees', 'Study', 1200, 'expense', now);

    const addDoubt = db.prepare('INSERT INTO doubts (id, subject, question, student_stuck_at, step_hint_en, step_hint_hinglish, replies_count, upvotes, solved, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    [
      ['d-1', 'Physics · Mechanics', 'Why does static friction not do work when a wheel rolls without slipping?', 'Stuck on why point of contact velocity is zero.', 'At the exact instant the bottom of the wheel touches the ground, that bottom point has zero velocity relative to the road. Work = Force × displacement of contact point = 0.', 'Dekho, jab wheel bina slip kiye roll karta hai, toh neeche wala point ground ke respect mein 0 speed par hota hai. Jab displacement hi 0 hai, toh friction ka work bhi 0 hoga.', 4, 29, 1, now],
      ['d-2', 'Organic Chem', 'Why is SN1 faster in polar protic solvents while SN2 prefers polar aprotic?', 'Confused between carbocation stabilization vs nucleophile freedom.', 'SN1 needs help pulling the leaving group off and stabilizing the (+) carbocation—protic solvents hug both ions. SN2 needs a free, fast nucleophile—aprotic solvents leave the nucleophile unblocked.', 'SN1 mein carbocation banta hai jisko protic solvent stabilize karta hai. SN2 mein nucleophile ko seedha attack karna hai, isliye aprotic solvent usko block nahi karta.', 3, 18, 0, now],
    ].forEach((d) => addDoubt.run(...d));

    const addDpp = db.prepare('INSERT INTO dpp_questions (id, subject, topic, question, options_json, correct_index, explanation_en, explanation_hinglish, in_mistake_vault, attempts) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    [
      ['dpp-1', 'Physics', 'Rotational Motion', 'A solid sphere rolls down an incline without slipping. What fraction of its kinetic energy is rotational?', JSON.stringify(['2/5', '2/7', '1/3', '5/7']), 1, 'Total KE = (1/2)mv²(1 + 2/5) = (7/10)mv². Rotational KE = (1/5)mv². Ratio = (1/5)/(7/10) = 2/7.', 'Total KE = 7/10 mv² aur rotational = 1/5 mv². Dono ko divide karoge toh exact 2/7 milega.', 1, 1],
      ['dpp-2', 'CS / DSA', 'Time Complexity', 'Looking up a key in a balanced B-Tree database index with 1,000,000 rows takes roughly how many comparisons?', JSON.stringify(['About 1,000,000', 'About 20', 'About 1,000', 'Exactly 1']), 1, 'Since log2(1,000,000) is roughly 20 (and B-trees have wide branching), only a tiny handful of page hops are needed.', '10 lakh rows mein bhi tree height bas log base se ~20 steps ke aas-paas rehti hai, poora table scan nahi karna padta.', 0, 2],
      ['dpp-3', 'Chemistry', 'Equilibrium', 'Adding an inert gas at constant volume to an equilibrium reaction shifts the equilibrium toward:', JSON.stringify(['Products', 'Reactants', 'More moles', 'No shift at all']), 3, 'At constant volume, adding an inert gas does not change the partial pressures or concentrations of reacting gases.', 'Volume constant hai toh reactants aur products ka pressure same rahega, matlab koi shift nahi hoga.', 0, 0],
    ].forEach((q) => addDpp.run(...q));

    const addPost = db.prepare('INSERT INTO campus_posts (id, folder, author_badge, title, body, price_tag, upvotes, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
    [
      ['cp-1', 'Hostel Truth', 'Verified · Year 3 · State Tech', 'Honest update on North Gate PGs after monsoon week', 'GreenOak 3rd floor stayed dry with 140 Mbps Wi-Fi, while two corner buildings behind the market had waterlogging. Always inspect the street drain before paying any token.', '', 42, now],
      ['cp-2', 'Prof Reviews', 'Verified · Year 4 · CS Dept', 'CS 301 Databases with Prof. Nair — how to actually score an A', 'Do not skip the query-plan lab in Week 5. Her oral checks focus heavily on why an index helps reads vs slows writes.', '', 31, now],
      ['cp-3', 'Hackathon Team', 'Verified · Year 2 · ECE', 'Need 1 backend teammate for Weekend FinTech Buildathon', 'We already have frontend & pitch deck. Looking for someone comfortable with SQLite/Postgres and clean APIs.', '', 14, now],
      ['cp-4', 'Buy & Sell', 'Verified · Year 3 · Hosteller', 'Casio fx-991CW Scientific Calculator + DSA Notes Binder', 'Barely used for 2 semesters, mint condition. Handover near library cafe only.', 'Rs 750', 9, now],
    ].forEach((p) => addPost.run(...p));

    db.prepare('INSERT INTO campus_comments (post_id, author_badge, body, created_at) VALUES (?, ?, ?, ?)')
      .run('cp-1', 'Verified · Year 2 · State Tech', 'Can confirm — living in GreenOak right now and mess dal/roti improved a lot this month.', now);

    const addReel = db.prepare('INSERT INTO study_reels (id, tag, title, card_points_json, hinglish_summary, duration_sec, author_badge, likes, saved) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
    [
      ['rl-1', '60s Concept', 'Why Databases Use B-Trees Instead of Plain Lists', JSON.stringify(['Scanning 1M rows one-by-one takes ~500ms.', 'A sorted B-Tree finds the exact page in 3-4 jumps.', 'Trade-off: writes update the tree too, so index only what you search!']), 'Simple logic: book ke index ki tarah seedha page number pe jump karo, poori book mat padho.', 45, 'Verified · Senior CS Mentor', 128, 1],
      ['rl-2', 'Career Win', 'How to Answer "Tell Me About a Production Bug" in Interviews', JSON.stringify(['1. State the user impact in 1 sentence (no fluff).', '2. Show how logs/metrics proved the root cause.', '3. Explain the permanent fix + guardrail test you added.']), 'Faltu story mat sunao: Seedha impact -> proof -> permanent fix bolo, interviewer impress ho jayega.', 50, 'Verified · Alumni @ TechCo', 94, 0],
      ['rl-3', 'Exam Hack', 'Spot the Base-Rate Trap in 10 Seconds', JSON.stringify(['A 99% accurate test sounds foolproof.', 'If only 1 in 1,000 people actually have the issue, false alarms outnumber true positives!', 'Always multiply prevalence × population first.']), 'Percentage dekh ke mat phaso—total population mein rare case kitne hain woh pehle calculate karo.', 40, 'Verified · Prof. Helper', 76, 0],
    ].forEach((r) => addReel.run(...r));
  }
}

export function logActivity(db, area, action, itemId, message) {
  const createdAt = new Date().toISOString();
  const info = db.prepare(
    'INSERT INTO activity_log (area, action, item_id, message, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(area, action, itemId, message, createdAt);
  return {
    id: Number(info.lastInsertRowid),
    area,
    action,
    item_id: itemId,
    message,
    created_at: createdAt,
  };
}
