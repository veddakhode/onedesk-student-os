import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { URL, fileURLToPath } from 'node:url';

import { initDb, logActivity, DB_PATH } from './db.mjs';
import { handleStudentRoutes } from './routes/student.mjs';
import { handleCampusRoutes } from './routes/campus.mjs';
import { handleCommunityRoutes } from './routes/community.mjs';
import { handleSystemRoutes } from './routes/system.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3089);
const HOST = process.env.HOST || '127.0.0.1';

const db = initDb();
const sseClients = new Set();

function broadcast(ev) {
  const payload = `data: ${JSON.stringify(ev)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

function record(area, action, itemId, message) {
  const ev = logActivity(db, area, action, itemId, message);
  broadcast(ev);
  return ev;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw.trim()) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        const err = new Error('Invalid JSON');
        err.status = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const ALLOWED_TABLES = new Set([
  'student_profile',
  'courses',
  'student_tasks',
  'study_notes',
  'flashcards',
  'focus_sessions',
  'habits',
  'portfolio_projects',
  'colleges',
  'college_reviews',
  'hostels',
  'roommates',
  'expense_splits',
  'scholarships',
  'budget_entries',
  'doubts',
  'dpp_questions',
  'campus_posts',
  'campus_comments',
  'study_reels',
  'market_facts',
  'incumbents',
  'market_gaps',
  'architecture_nodes',
  'architecture_edges',
  'oral_sessions',
  'oral_turns',
  'exam_tracks',
  'exam_questions',
  'exam_attempts',
  'writing_docs',
  'writing_events',
  'job_scenarios',
  'job_submissions',
  'money_scenarios',
  'activity_log',
]);

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;
  const method = req.method;

  if (method === 'GET' && pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    res.write(': connected\n\n');
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  const ctx = { req, res, pathname, method, urlObj, db, sendJson, readJson, record, DB_PATH, sseClients, allowedTables: ALLOWED_TABLES };

  if (await handleStudentRoutes(ctx) !== false) return;
  if (await handleCampusRoutes(ctx) !== false) return;
  if (await handleCommunityRoutes(ctx) !== false) return;
  if (await handleSystemRoutes(ctx) !== false) return;

  return sendJson(res, 404, { error: `Unknown endpoint: ${method} ${pathname}` });
}

function serveStatic(res, pathname) {
  if (!fs.existsSync(DIST_DIR)) {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('API server running. Start Vite with `npm run dev` or build UI with `npm run build`.');
    return;
  }
  const safe = pathname === '/' ? '/index.html' : pathname;
  const resolved = path.normalize(path.join(DIST_DIR, safe));
  if (!resolved.startsWith(DIST_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }
  const filePath = fs.existsSync(resolved) && !fs.statSync(resolved).isDirectory()
    ? resolved
    : path.join(DIST_DIR, 'index.html');
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  res.end(fs.readFileSync(filePath));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://${req.headers.host || `${HOST}:${PORT}`}`);
  try {
    if (urlObj.pathname.startsWith('/api/')) {
      await handleApi(req, res, urlObj);
      return;
    }
    serveStatic(res, urlObj.pathname);
  } catch (err) {
    console.error('[server]', err);
    if (!res.headersSent) sendJson(res, err.status || 500, { error: err.message || 'Server error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`OneDesk v2 Student Super App running at http://${HOST}:${PORT}`);
  console.log(`Database ready at ${DB_PATH}`);
});
