import crypto from 'node:crypto';

export function computeGpaAndNeededFinal({ currentPct, finalWeightPct, targetGradePct }) {
  const cur = Number(currentPct || 0);
  const w = Math.min(80, Math.max(5, Number(finalWeightPct || 25))) / 100;
  const target = Number(targetGradePct || 90);
  const needed = Math.round(((target - cur * (1 - w)) / w) * 10) / 10;
  return { needed, achievable: needed <= 100, alreadyMet: needed <= 0 };
}

export function evaluateCollegeMatch({ college, rank = 0, maxBudget = 2500000 }) {
  const rankFit = rank <= 0
    ? 'Enter rank to check'
    : rank <= college.cutoff_rank
    ? 'Good match'
    : rank <= college.cutoff_rank * 1.25
    ? 'Borderline'
    : 'Reach';
  const budgetFit = college.total_4yr_cost <= maxBudget ? 'Within budget' : 'Above budget';
  const roiRatio = Math.round((college.median_pkg / Math.max(1, college.total_4yr_cost)) * 100) / 100;
  return { rankFit, budgetFit, roiRatio };
}

export function generateDoubtStepHints({ subject, question, stuckAt }) {
  const q = `${question} ${stuckAt}`.toLowerCase();
  let en = `Break "${subject}" into 3 quick checks: (1) Write down what is given and what units/constraints apply, (2) Identify the single rule governing "${stuckAt || 'this step'}", and (3) Plug in numbers only after checking edge cases.`;
  let hi = `Isko 3 easy steps mein todo: (1) Jo values di hain unko saaf likho, (2) "${stuckAt || 'is step'}" pe kaunsa main rule lag raha hai woh check karo, aur (3) values sabse last mein put karo.`;

  if (q.includes('friction') || q.includes('roll') || q.includes('force')) {
    en = 'Check the velocity of the exact contact point first. If there is no slipping, work done by static friction is zero because that point does not slide relative to the surface.';
    hi = 'Contact point ki speed check karo—bina slip kiye rolling mein neeche wala point ruka hota hai, isliye static friction ka work zero hota hai.';
  } else if (q.includes('sql') || q.includes('index') || q.includes('query')) {
    en = 'Run EXPLAIN on the query first. Check whether your WHERE or JOIN column is actually leading the index, and verify that writes are not slowed by unused indexes.';
    hi = 'Pehle EXPLAIN chala ke dekho ki WHERE wala column index use kar bhi raha hai ya poora table scan ho raha hai.';
  }
  return { step_hint_en: en, step_hint_hinglish: hi };
}

export function scoreOralAnswer({ topic, keywords = [], answerText, turnNumber = 1 }) {
  const text = String(answerText || '').toLowerCase();
  const words = text.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;

  const hits = [];
  const misses = [];
  for (const kw of keywords) {
    if (text.includes(kw.toLowerCase())) hits.push(kw);
    else misses.push(kw);
  }

  const coverage = keywords.length ? hits.length / keywords.length : 0.5;
  const detailBonus = Math.min(24, Math.max(0, (wordCount - 10) * 0.8));
  const score = Math.round(Math.min(98, Math.max(20, 26 + coverage * 52 + detailBonus)));

  const matched = hits.map((h) => `Covered: ${h}`);
  if (wordCount < 14) matched.push('Too short: explain step by step');
  if (/(maybe|probably|i guess|not sure)/.test(text)) matched.push('Unsure wording: give a concrete example');
  if (misses.length) matched.push(`Still missing: ${misses.slice(0, 2).join(', ')}`);

  const notes = [];
  if (wordCount < 10) notes.push(`Turn ${turnNumber}: Very short answer (${wordCount} words) on ${topic}.`);

  const followUp = misses.length
    ? `You explained ${hits.length ? hits.join(', ') : 'the main idea'}, which is good. Now tell me how "${misses[0]}" fits into ${topic}.`
    : `Solid answer on ${topic}. Give one example where this could go wrong and how you would catch it early.`;

  return { score, matched, hits, misses, notes, followUp };
}

export function finalizeOralSummary(scores) {
  if (!scores.length) return { overall: 0, verdict: 'In progress' };
  const overall = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);
  let verdict = 'Needs review';
  if (overall >= 80) verdict = 'Clearly understood';
  else if (overall >= 65) verdict = 'Mostly clear';
  return { overall, verdict };
}

export function scoreExamAnswer({ question, answerText }) {
  const keyPoints = JSON.parse(question.key_points_json || '[]');
  const text = String(answerText || '').toLowerCase();
  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;

  const hits = [];
  const misses = [];
  for (const kp of keyPoints) {
    if (text.includes(kp.toLowerCase())) hits.push(kp);
    else misses.push(kp);
  }

  const coverage = keyPoints.length ? hits.length / keyPoints.length : 0.5;
  const score = Math.round(Math.min(100, Math.max(18, coverage * 76 + Math.min(24, wordCount * 0.6))));

  const prev = Number(question.mastery_pct || 0);
  const newMastery = Math.round(prev === 0 ? score : prev * 0.45 + score * 0.55);

  let nextInterval = 1;
  if (score >= 85) nextInterval = Math.min(21, Math.max(2, Number(question.interval_days || 1) * 2));
  else if (score >= 65) nextInterval = Math.min(7, Number(question.interval_days || 1) + 1);

  const nextDue = new Date(Date.now() + nextInterval * 86400000).toISOString().slice(0, 10);
  const feedback = score >= 80
    ? `Nice job on ${question.topic}. You covered ${hits.join(', ')}. Review again in ${nextInterval} day(s).`
    : `Watch out for: ${question.common_mistake} Next time include: ${misses.join(', ')}. Review in ${nextInterval} day(s).`;

  return { score, newMastery, nextInterval, nextDue, hits, misses, feedback };
}

export function summarizeWritingProcess(events) {
  if (!events.length) {
    return { human_checked_pct: 0, helper_steps: 0, student_steps: 0, big_pastes: 0, status_label: 'Nothing logged yet' };
  }
  const helperSteps = events.filter((e) => Number(e.used_helper) === 1).length;
  const studentSteps = events.filter((e) => Number(e.used_helper) === 0).length;
  const checked = events.filter((e) => Number(e.checked_by_student) === 1).length;
  const factChecks = events.filter((e) => e.event_type === 'fact_check').length;
  const bigPastes = events.filter((e) => e.event_type === 'paste_alert' || Number(e.char_delta) >= 500).length;
  const pct = Math.round((checked / events.length) * 100);

  let statusLabel = 'Clear, honest process';
  if (bigPastes > 0 && factChecks === 0) statusLabel = 'Oral check suggested (big paste)';
  else if (bigPastes > 0 || pct < 50) statusLabel = 'Needs quick look';

  return { human_checked_pct: pct, helper_steps: helperSteps, student_steps: studentSteps, big_pastes: bigPastes, fact_checks: factChecks, status_label: statusLabel };
}

export function scoreJobScenario({ scenario, candidateName, projectLink, answerSummary }) {
  const checklist = JSON.parse(scenario.checklist_json || '[]');
  const text = String(answerSummary || '').toLowerCase();
  const words = text.trim().split(/\s+/).filter(Boolean).length;

  const scores = {};
  let weighted = 0;
  let totalWeight = 0;

  for (const item of checklist) {
    const kws = item.keywords || [];
    const matched = kws.filter((k) => text.includes(k.toLowerCase())).length;
    const ratio = kws.length ? matched / kws.length : 0.5;
    const val = Math.round(Math.min(98, Math.max(25, 28 + ratio * 55 + Math.min(15, words * 0.45))));
    scores[item.name] = val;
    weighted += val * (item.weight || 33);
    totalWeight += item.weight || 33;
  }

  const overall = totalWeight ? Math.round(weighted / totalWeight) : 0;
  const status = overall >= 75 ? 'verified' : overall >= 58 ? 'close' : 'needs_practice';
  const pacingNote = words < 18 ? 'Short answer · add specific steps' : 'Steady pace · linked to real project';
  const now = new Date().toISOString();
  const shareCode = crypto.createHash('sha256').update(`${scenario.id}|${candidateName}|${projectLink}|${overall}|${now}`).digest('hex').slice(0, 16);

  return { scores, overall, status, pacingNote, shareCode, createdAt: now };
}

export function calculateMoneyPlan(inputs) {
  const m = {
    oralOrgs: Number(inputs.oralOrgs || 0),
    oralYearlyPrice: Number(inputs.oralYearlyPrice || 0),
    oralGrowthPct: Number(inputs.oralGrowthPct || 0),
    studentProUsers: Number(inputs.studentProUsers || 0),
    studentMonthlyPrice: Number(inputs.studentMonthlyPrice || 0),
    studentGrowthPct: Number(inputs.studentGrowthPct || 0),
    schoolCount: Number(inputs.schoolCount || 0),
    schoolStudentsEach: Number(inputs.schoolStudentsEach || 0),
    schoolPricePerYear: Number(inputs.schoolPricePerYear || 0),
    schoolGrowthPct: Number(inputs.schoolGrowthPct || 0),
    hiringCompanies: Number(inputs.hiringCompanies || 0),
    screensPerMonth: Number(inputs.screensPerMonth || 0),
    pricePerScreen: Number(inputs.pricePerScreen || 0),
    hiringGrowthPct: Number(inputs.hiringGrowthPct || 0),
    marginPct: Math.min(95, Math.max(25, Number(inputs.marginPct || 75))),
    monthlyCosts: Number(inputs.monthlyCosts || 35000),
  };

  const y1Oral = m.oralOrgs * m.oralYearlyPrice;
  const y1Pro = m.studentProUsers * m.studentMonthlyPrice * 12;
  const y1Schools = m.schoolCount * m.schoolStudentsEach * m.schoolPricePerYear;
  const y1Hiring = m.hiringCompanies * m.screensPerMonth * m.pricePerScreen * 12;

  const g = (pct) => 1 + pct / 100;
  const years = [0, 1, 2].map((idx) => {
    const oral = Math.round(y1Oral * Math.pow(g(m.oralGrowthPct), idx));
    const pro = Math.round(y1Pro * Math.pow(g(m.studentGrowthPct), idx));
    const schools = Math.round(y1Schools * Math.pow(g(m.schoolGrowthPct), idx));
    const hiring = Math.round(y1Hiring * Math.pow(g(m.hiringGrowthPct), idx));
    const total = oral + pro + schools + hiring;
    const afterMargin = Math.round(total * (m.marginPct / 100));
    const costs = Math.round(m.monthlyCosts * 12 * Math.pow(1.3, idx));
    return { year: `Year ${idx + 1}`, oral, pro, schools, hiring, total, afterMargin, netResult: afterMargin - costs };
  });

  const quarters = [];
  for (let q = 1; q <= 12; q++) {
    const t = q / 4 - 1;
    const scale = (pct) => Math.max(0.1, Math.pow(g(pct), t));
    const oral = Math.round(y1Oral * scale(m.oralGrowthPct));
    const pro = Math.round(y1Pro * scale(m.studentGrowthPct));
    const schools = Math.round(y1Schools * scale(m.schoolGrowthPct));
    const hiring = Math.round(y1Hiring * scale(m.hiringGrowthPct));
    quarters.push({ label: `Q${q}`, oral, pro, schools, hiring, total: oral + pro + schools + hiring });
  }

  return {
    inputs: m,
    years,
    quarters,
    summary: {
      year1Yearly: years[0].total,
      year1Monthly: Math.round(years[0].total / 12),
      year3Yearly: years[2].total,
      marginPct: m.marginPct,
      year3Net: years[2].netResult,
    },
  };
}
