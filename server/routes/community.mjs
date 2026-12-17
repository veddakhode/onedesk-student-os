import crypto from 'node:crypto';
import { requireFields, cleanText } from '../validate.mjs';

export async function handleCommunityRoutes({ req, res, pathname, method, urlObj, db, sendJson, readJson, record }) {
  // Reddit Rival: Verified Anonymous Campus Rooms + Buy & Sell
  if (method === 'GET' && pathname === '/api/community/posts') {
    const folder = urlObj.searchParams.get('folder') || 'all';
    let posts = db.prepare('SELECT * FROM campus_posts ORDER BY upvotes DESC, created_at DESC').all();
    if (folder !== 'all') posts = posts.filter((p) => p.folder === folder);
    const comments = db.prepare('SELECT * FROM campus_comments ORDER BY id ASC').all();
    const enriched = posts.map((p) => ({
      ...p,
      comments: comments.filter((c) => c.post_id === p.id),
    }));
    const folders = ['all', 'Hostel Truth', 'Prof Reviews', 'Old Papers', 'Hackathon Team', 'Buy & Sell', 'Senior AMA'];
    return sendJson(res, 200, { items: enriched, folders });
  }

  if (method === 'POST' && pathname === '/api/community/posts') {
    const body = await readJson(req);
    requireFields(body, ['folder', 'title', 'body']);
    const profile = db.prepare('SELECT campus_token FROM student_profile WHERE id = 1').get();
    const id = `cp-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO campus_posts (id, folder, author_badge, title, body, price_tag, upvotes, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)'
    ).run(id, cleanText(body.folder, 40), profile?.campus_token || 'Verified Student', cleanText(body.title, 180), cleanText(body.body, 2500), cleanText(body.price_tag || '', 30), now);
    record('community', 'post_created', id, `Posted in ${body.folder}: "${body.title}".`);
    return sendJson(res, 201, { id });
  }

  const postUp = pathname.match(/^\/api\/community\/posts\/([^/]+)\/upvote$/);
  if (method === 'POST' && postUp) {
    const id = decodeURIComponent(postUp[1]);
    db.prepare('UPDATE campus_posts SET upvotes = upvotes + 1 WHERE id = ?').run(id);
    return sendJson(res, 200, { ok: true });
  }

  const postComment = pathname.match(/^\/api\/community\/posts\/([^/]+)\/comments$/);
  if (method === 'POST' && postComment) {
    const postId = decodeURIComponent(postComment[1]);
    const body = await readJson(req);
    requireFields(body, ['body']);
    const profile = db.prepare('SELECT campus_token FROM student_profile WHERE id = 1').get();
    const now = new Date().toISOString();
    db.prepare('INSERT INTO campus_comments (post_id, author_badge, body, created_at) VALUES (?, ?, ?, ?)')
      .run(postId, profile?.campus_token || 'Verified Student', cleanText(body.body, 1000), now);
    record('community', 'comment_added', postId, 'Replied in verified campus thread.');
    return sendJson(res, 201, { ok: true });
  }

  // Instagram Rival: 60-Second Focus-Unlocked Study Reels
  if (method === 'GET' && pathname === '/api/community/reels') {
    const profile = db.prepare('SELECT reels_unlocked FROM student_profile WHERE id = 1').get();
    const reels = db.prepare('SELECT * FROM study_reels ORDER BY likes DESC').all().map((r) => ({
      ...r,
      points: JSON.parse(r.card_points_json || '[]'),
    }));
    return sendJson(res, 200, { reels, reels_unlocked: profile?.reels_unlocked ?? 5 });
  }

  const reelLike = pathname.match(/^\/api\/community\/reels\/([^/]+)\/like$/);
  if (method === 'POST' && reelLike) {
    const id = decodeURIComponent(reelLike[1]);
    db.prepare('UPDATE study_reels SET likes = likes + 1 WHERE id = ?').run(id);
    return sendJson(res, 200, { ok: true });
  }

  const reelSave = pathname.match(/^\/api\/community\/reels\/([^/]+)\/save$/);
  if (method === 'POST' && reelSave) {
    const id = decodeURIComponent(reelSave[1]);
    const r = db.prepare('SELECT * FROM study_reels WHERE id = ?').get(id);
    if (!r) return sendJson(res, 404, { error: 'Reel not found.' });
    const next = r.saved ? 0 : 1;
    db.prepare('UPDATE study_reels SET saved = ? WHERE id = ?').run(next, id);
    if (next) {
      const pts = JSON.parse(r.card_points_json || '[]').join('\n• ');
      const now = new Date().toISOString();
      db.prepare('INSERT OR REPLACE INTO study_notes (id, course_id, title, body, tags, updated_at) VALUES (?, ?, ?, ?, ?, ?)')
        .run(`reel-${r.id}`, 'cs301', `Saved Reel: ${r.title}`, `• ${pts}\n\nSimple summary: ${r.hinglish_summary}`, 'saved-reel', now);
      record('reels', 'saved_to_notes', id, `Saved study reel "${r.title}" straight into Notes.`);
    }
    return sendJson(res, 200, { saved: next });
  }

  return false;
}
