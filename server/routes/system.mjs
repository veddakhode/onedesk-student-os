import crypto from 'node:crypto';
import { requireFields, cleanText } from '../validate.mjs';
import { calculateMoneyPlan } from '../engine.mjs';

export async function handleSystemRoutes({ req, res, pathname, method, urlObj, db, sendJson, readJson, record, DB_PATH, sseClients, allowedTables }) {
  if (method === 'GET' && pathname === '/api/health') {
    return sendJson(res, 200, { ok: true, db: DB_PATH, uptime_s: Math.round(process.uptime()) });
  }

  // Market & Competitors (22 incumbents including PW, Reddit, IG, Hostel Dekho, College Dekho)
  if (method === 'GET' && pathname === '/api/market') {
    const layer = urlObj.searchParams.get('layer') || '';
    const q = (urlObj.searchParams.get('q') || '').trim().toLowerCase();
    let incumbents = db.prepare('SELECT * FROM incumbents ORDER BY id ASC').all();
    const layers = [...new Set(incumbents.map((i) => i.layer))];
    if (layer && layer !== 'all') incumbents = incumbents.filter((i) => i.layer === layer);
    if (q) {
      incumbents = incumbents.filter((i) => `${i.name} ${i.layer} ${i.what_they_do} ${i.what_they_miss} ${i.our_opening}`.toLowerCase().includes(q));
    }
    const gaps = db.prepare('SELECT * FROM market_gaps ORDER BY rank ASC').all();
    const facts = db.prepare('SELECT * FROM market_facts ORDER BY sort_order ASC').all();
    return sendJson(res, 200, { incumbents, layers, gaps, facts });
  }

  if (method === 'POST' && pathname === '/api/market/incumbents') {
    const body = await readJson(req);
    requireFields(body, ['name', 'what_they_miss']);
    const info = db.prepare(
      `INSERT INTO incumbents (name, layer, segment, scale_note, what_they_do, what_they_miss, risk_level, our_opening)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(
      cleanText(body.name, 80),
      cleanText(body.layer || 'School Hubs', 50),
      cleanText(body.segment || 'Added by user', 60),
      cleanText(body.scale_note || 'Custom entry', 80),
      cleanText(body.what_they_do || 'Core tools', 250),
      cleanText(body.what_they_miss, 500),
      cleanText(body.risk_level || 'Medium', 30),
      cleanText(body.our_opening || 'Oral Check', 80)
    );
    record('market', 'competitor_added', String(info.lastInsertRowid), `Added competitor "${body.name}" to map.`);
    return sendJson(res, 201, { id: Number(info.lastInsertRowid) });
  }

  // Architecture
  if (method === 'GET' && pathname === '/api/architecture') {
    const nodes = db.prepare('SELECT * FROM architecture_nodes ORDER BY layer_order ASC, col_index ASC').all();
    const edges = db.prepare('SELECT * FROM architecture_edges ORDER BY id ASC').all();
    const layers = [...new Set(nodes.map((n) => n.layer))];
    return sendJson(res, 200, { layers, nodes, edges });
  }

  // Money Plan
  if (method === 'GET' && pathname === '/api/money/scenarios') {
    const items = db.prepare('SELECT * FROM money_scenarios ORDER BY updated_at DESC').all().map((r) => {
      const inputs = JSON.parse(r.inputs_json || '{}');
      return { ...r, inputs, projection: calculateMoneyPlan(inputs) };
    });
    return sendJson(res, 200, { items });
  }

  if (method === 'POST' && pathname === '/api/money/calculate') {
    const body = await readJson(req);
    return sendJson(res, 200, calculateMoneyPlan(body.inputs || body));
  }

  if (method === 'POST' && pathname === '/api/money/scenarios') {
    const body = await readJson(req);
    requireFields(body, ['name', 'inputs']);
    const id = body.id ? cleanText(body.id, 40) : `m-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const exists = db.prepare('SELECT id FROM money_scenarios WHERE id = ?').get(id);
    if (exists) {
      db.prepare('UPDATE money_scenarios SET name = ?, inputs_json = ?, updated_at = ? WHERE id = ?')
        .run(cleanText(body.name, 100), JSON.stringify(body.inputs), now, id);
    } else {
      db.prepare('INSERT INTO money_scenarios (id, name, description, inputs_json, updated_at) VALUES (?, ?, ?, ?, ?)')
        .run(id, cleanText(body.name, 100), 'Custom saved plan', JSON.stringify(body.inputs), now);
    }
    const proj = calculateMoneyPlan(body.inputs);
    record('money', 'plan_saved', id, `Saved plan "${body.name}" (Year 1: $${proj.summary.year1Yearly.toLocaleString()}).`);
    return sendJson(res, exists ? 200 : 201, { id, projection: proj });
  }

  // Backend Explorer
  if (method === 'GET' && pathname === '/api/backend/status') {
    const tables = [...allowedTables].map((name) => {
      const count = db.prepare(`SELECT COUNT(*) AS c FROM ${name}`).get().c;
      const cols = db.prepare(`PRAGMA table_info(${name})`).all().map((c) => ({ name: c.name, type: c.type }));
      return { name, rows: count, columns: cols };
    });
    const logs = db.prepare('SELECT * FROM activity_log ORDER BY id DESC LIMIT 30').all();
    return sendJson(res, 200, {
      runtime: `Node.js ${process.version}`,
      database: 'SQLite WAL (modular v2 schema)',
      db_path: DB_PATH,
      sse_clients: sseClients.size,
      uptime_seconds: Math.round(process.uptime()),
      tables,
      logs,
      endpoints: [
        { method: 'GET', path: '/api/home', desc: 'Stage-aware daily overview and stats' },
        { method: 'GET', path: '/api/classes', desc: 'Timetable and assignments' },
        { method: 'GET', path: '/api/study', desc: 'Notes and 3D flashcards' },
        { method: 'GET', path: '/api/learn/pw', desc: '60s doubt unblocker and DPP Mistake Vault' },
        { method: 'GET', path: '/api/focus', desc: 'Focus sprints and weekly habits' },
        { method: 'GET', path: '/api/oral/sessions', desc: 'Oral check sessions and follow-ups' },
        { method: 'GET', path: '/api/exams/tracks', desc: 'NCLEX / Systems / CPA practice tracks' },
        { method: 'GET', path: '/api/writing/docs', desc: 'Honest step-by-step writing timelines' },
        { method: 'GET', path: '/api/campus/colleges', desc: 'Zero-spam college rankings and reviews' },
        { method: 'GET', path: '/api/campus/living', desc: 'Student-checked hostels, roommates, bill splits' },
        { method: 'GET', path: '/api/campus/wallet', desc: 'Scholarships and pocket-money tracker' },
        { method: 'GET', path: '/api/community/posts', desc: 'Verified anonymous campus rooms & buy/sell' },
        { method: 'GET', path: '/api/community/reels', desc: 'Focus-unlocked 60s study reels' },
        { method: 'GET', path: '/api/job/overview', desc: 'Portfolio projects and verified skill links' },
        { method: 'GET', path: '/api/market', desc: 'All 22 competitors and 4 big openings' },
        { method: 'GET', path: '/api/architecture', desc: '24-block modular v2 architecture map' },
        { method: 'GET', path: '/api/money/scenarios', desc: 'Editable pricing & 3-year projections' },
      ],
    });
  }

  const tblMatch = pathname.match(/^\/api\/backend\/table\/([a-z_]+)$/);
  if (method === 'GET' && tblMatch) {
    const t = tblMatch[1];
    if (!allowedTables.has(t)) return sendJson(res, 404, { error: 'Unknown table.' });
    const rows = db.prepare(`SELECT * FROM ${t} LIMIT 50`).all();
    return sendJson(res, 200, { table: t, count: rows.length, rows });
  }

  return false;
}
