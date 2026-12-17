import crypto from 'node:crypto';
import { requireFields, cleanText, clampNum } from '../validate.mjs';
import { evaluateCollegeMatch } from '../engine.mjs';

export async function handleCampusRoutes({ req, res, pathname, method, urlObj, db, sendJson, readJson, record }) {
  // Zero-Spam College Finder (Beats College Dekho)
  if (method === 'GET' && pathname === '/api/campus/colleges') {
    const rank = Number(urlObj.searchParams.get('rank') || 0);
    const maxBudget = Number(urlObj.searchParams.get('budget') || 2500000);
    const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();

    let rows = db.prepare('SELECT * FROM colleges ORDER BY cutoff_rank ASC').all();
    if (q) {
      rows = rows.filter((c) => `${c.name} ${c.city} ${c.exam_type}`.toLowerCase().includes(q));
    }
    const profile = db.prepare('SELECT pinned_college_id FROM student_profile WHERE id = 1').get();
    const reviews = db.prepare('SELECT * FROM college_reviews ORDER BY id DESC').all();
    const enriched = rows.map((c) => ({
      ...c,
      pinned: profile?.pinned_college_id === c.id,
      match: evaluateCollegeMatch({ college: c, rank, maxBudget }),
      reviews: reviews.filter((r) => r.college_id === c.id),
    }));
    return sendJson(res, 200, { items: enriched, pinnedCollegeId: profile?.pinned_college_id || null });
  }

  // Pin target College or Hostel to sync directly with Wallet Affordability Calculator
  if (method === 'POST' && pathname === '/api/campus/pin') {
    const body = await readJson(req);
    requireFields(body, ['kind', 'id']);
    if (body.kind === 'college') {
      const col = db.prepare('SELECT id, name FROM colleges WHERE id = ?').get(cleanText(body.id, 40));
      if (!col) return sendJson(res, 404, { error: 'College not found.' });
      db.prepare('UPDATE student_profile SET pinned_college_id = ? WHERE id = 1').run(col.id);
      record('campus', 'college_pinned', col.id, `Pinned ${col.name} to Wallet Cost Estimator.`);
      return sendJson(res, 200, { kind: 'college', id: col.id, name: col.name });
    }
    if (body.kind === 'hostel') {
      const hos = db.prepare('SELECT id, name FROM hostels WHERE id = ?').get(cleanText(body.id, 40));
      if (!hos) return sendJson(res, 404, { error: 'Hostel not found.' });
      db.prepare('UPDATE student_profile SET pinned_hostel_id = ? WHERE id = 1').run(hos.id);
      record('campus', 'hostel_pinned', hos.id, `Pinned ${hos.name} to Wallet Cost Estimator.`);
      return sendJson(res, 200, { kind: 'hostel', id: hos.id, name: hos.name });
    }
    return sendJson(res, 400, { error: 'Unsupported pin kind.' });
  }

  if (method === 'POST' && pathname === '/api/campus/colleges/reviews') {
    const body = await readJson(req);
    requireFields(body, ['college_id', 'pros', 'cons']);
    const profile = db.prepare('SELECT campus_token FROM student_profile WHERE id = 1').get();
    const now = new Date().toISOString();
    db.prepare('INSERT INTO college_reviews (college_id, author_badge, rating, pros, cons, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .run(cleanText(body.college_id, 40), profile?.campus_token || 'Verified Student', clampNum(body.rating, 1, 5, 4), cleanText(body.pros, 500), cleanText(body.cons, 500), now);
    record('colleges', 'review_posted', body.college_id, 'Added verified zero-spam college review.');
    return sendJson(res, 201, { ok: true });
  }

  // Student-Checked Hostels + Roommates + Split Bills (Beats Hostel Dekho)
  if (method === 'GET' && pathname === '/api/campus/living') {
    const maxRent = Number(urlObj.searchParams.get('max_rent') || 25000);
    const profile = db.prepare('SELECT pinned_hostel_id FROM student_profile WHERE id = 1').get();
    const hostels = db.prepare('SELECT * FROM hostels WHERE monthly_all_in <= ? ORDER BY monthly_all_in ASC').all(maxRent).map((h) => ({
      ...h,
      pinned: profile?.pinned_hostel_id === h.id,
    }));
    const roommates = db.prepare('SELECT * FROM roommates ORDER BY id ASC').all();
    const splits = db.prepare('SELECT * FROM expense_splits ORDER BY settled ASC, created_at DESC').all();
    return sendJson(res, 200, { hostels, roommates, splits, pinnedHostelId: profile?.pinned_hostel_id || null });
  }

  if (method === 'POST' && pathname === '/api/campus/hostels') {
    const body = await readJson(req);
    requireFields(body, ['name', 'near_campus', 'monthly_all_in', 'honest_notes']);
    const id = `hos-${crypto.randomBytes(3).toString('hex')}`;
    db.prepare(
      `INSERT INTO hostels (id, name, near_campus, distance_km, monthly_all_in, deposit, wifi_mbps, mess_rating, curfew_rule, live_proof_date, verified_residents, zero_broker, honest_notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Walkthrough added today', 1, 1, ?)`
    ).run(
      id,
      cleanText(body.name, 120),
      cleanText(body.near_campus, 100),
      clampNum(body.distance_km, 0.1, 25, 0.8),
      clampNum(body.monthly_all_in, 2000, 50000, 9000),
      clampNum(body.deposit, 0, 100000, 9000),
      clampNum(body.wifi_mbps, 5, 1000, 100),
      clampNum(body.mess_rating, 1, 5, 4),
      cleanText(body.curfew_rule || 'No curfew', 80),
      cleanText(body.honest_notes, 600)
    );
    record('hostels', 'added', id, `Added student-checked PG "${body.name}" (Rs ${body.monthly_all_in}/mo).`);
    return sendJson(res, 201, { id });
  }

  if (method === 'POST' && pathname === '/api/campus/splits') {
    const body = await readJson(req);
    requireFields(body, ['title', 'total_amount']);
    const id = `sp-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare('INSERT INTO expense_splits (id, title, paid_by, total_amount, people_count, settled, created_at) VALUES (?, ?, ?, ?, ?, 0, ?)')
      .run(id, cleanText(body.title, 120), cleanText(body.paid_by || 'Alex (You)', 60), clampNum(body.total_amount, 1, 500000, 500), clampNum(body.people_count, 2, 12, 2), now);
    record('living', 'split_added', id, `Added shared bill "${body.title}" (Rs ${body.total_amount}).`);
    return sendJson(res, 201, { id });
  }

  const splitToggle = pathname.match(/^\/api\/campus\/splits\/([^/]+)\/settle$/);
  if (method === 'POST' && splitToggle) {
    const id = decodeURIComponent(splitToggle[1]);
    const row = db.prepare('SELECT * FROM expense_splits WHERE id = ?').get(id);
    if (!row) return sendJson(res, 404, { error: 'Bill split not found.' });
    const next = row.settled ? 0 : 1;
    db.prepare('UPDATE expense_splits SET settled = ? WHERE id = ?').run(next, id);
    record('living', 'split_updated', id, `${next ? 'Settled' : 'Reopened'} shared bill "${row.title}".`);
    return sendJson(res, 200, { settled: next });
  }

  // Scholarships & Student Wallet (synced dynamically with pinned College & Hostel!)
  if (method === 'GET' && pathname === '/api/campus/wallet') {
    const profile = db.prepare('SELECT pinned_college_id, pinned_hostel_id FROM student_profile WHERE id = 1').get();
    const pinnedCollege = profile?.pinned_college_id
      ? db.prepare('SELECT id, name, city, total_4yr_cost, median_pkg FROM colleges WHERE id = ?').get(profile.pinned_college_id)
      : null;
    const pinnedHostel = profile?.pinned_hostel_id
      ? db.prepare('SELECT id, name, monthly_all_in, wifi_mbps FROM hostels WHERE id = ?').get(profile.pinned_hostel_id)
      : null;
    const scholarships = db.prepare('SELECT * FROM scholarships ORDER BY deadline ASC').all();
    const entries = db.prepare('SELECT * FROM budget_entries ORDER BY id DESC LIMIT 30').all();
    const income = entries.filter((e) => e.entry_type === 'income').reduce((s, e) => s + e.amount, 0);
    const spent = entries.filter((e) => e.entry_type === 'expense').reduce((s, e) => s + e.amount, 0);

    const appliedAnnualAid = scholarships.filter((s) => s.applied).reduce((sum, s) => sum + Number(s.amount_year), 0);
    const monthlyTuition = pinnedCollege ? Math.round(pinnedCollege.total_4yr_cost / 48) : 0;
    const monthlyHostel = pinnedHostel ? pinnedHostel.monthly_all_in : 0;
    const monthlyAid = Math.round(appliedAnnualAid / 12);
    const netMonthlyCampusCost = Math.max(0, monthlyTuition + monthlyHostel - monthlyAid);

    return sendJson(res, 200, {
      scholarships,
      entries,
      summary: { income, spent, balance: income - spent },
      campusPlan: {
        pinnedCollege,
        pinnedHostel,
        monthlyTuition,
        monthlyHostel,
        monthlyAid,
        netMonthlyCampusCost,
      },
    });
  }

  const scholToggle = pathname.match(/^\/api\/campus\/scholarships\/([^/]+)\/apply$/);
  if (method === 'POST' && scholToggle) {
    const id = decodeURIComponent(scholToggle[1]);
    const s = db.prepare('SELECT * FROM scholarships WHERE id = ?').get(id);
    if (!s) return sendJson(res, 404, { error: 'Scholarship not found.' });
    const next = s.applied ? 0 : 1;
    db.prepare('UPDATE scholarships SET applied = ? WHERE id = ?').run(next, id);
    record('wallet', 'scholarship_updated', id, `${next ? 'Marked applied' : 'Unmarked'} for ${s.name}.`);
    return sendJson(res, 200, { applied: next });
  }

  if (method === 'POST' && pathname === '/api/campus/wallet/entries') {
    const body = await readJson(req);
    requireFields(body, ['label', 'amount']);
    const now = new Date().toISOString();
    db.prepare('INSERT INTO budget_entries (label, category, amount, entry_type, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(cleanText(body.label, 120), cleanText(body.category || 'General', 40), clampNum(body.amount, 1, 1000000, 100), body.entry_type === 'income' ? 'income' : 'expense', now);
    record('wallet', 'entry_added', body.label, `Logged ${body.entry_type || 'expense'}: Rs ${body.amount}.`);
    return sendJson(res, 201, { ok: true });
  }

  return false;
}
