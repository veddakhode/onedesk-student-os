export function requireFields(body, fields) {
  const missing = [];
  for (const f of fields) {
    const val = body?.[f];
    if (val === undefined || val === null || String(val).trim() === '') {
      missing.push(f);
    }
  }
  if (missing.length) {
    const err = new Error(`Please fill in: ${missing.join(', ')}`);
    err.status = 400;
    throw err;
  }
}

export function clampNum(val, min, max, fallback = min) {
  const n = Number(val);
  if (Number.isNaN(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function cleanText(val, maxLen = 2000) {
  return String(val ?? '').trim().slice(0, maxLen);
}
