const CACHE_PREFIX = 'onedesk_offline_v2:';

export async function apiFetch<T = any>(path: string, options: RequestInit = {}): Promise<T> {
  const isGet = !options.method || options.method.toUpperCase() === 'GET';
  try {
    const res = await fetch(path, {
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
      ...options,
    });
    const text = await res.text();
    let data: any = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { raw: text };
    }
    if (!res.ok) {
      throw new Error(data?.error || `Request error (${res.status})`);
    }
    if (isGet && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(`${CACHE_PREFIX}${path}`, JSON.stringify(data));
      } catch {
        // ignore quota limits
      }
    }
    return data as T;
  } catch (err) {
    // Graceful offline cache fallback for GET requests
    if (isGet && typeof window !== 'undefined') {
      const cached = window.localStorage.getItem(`${CACHE_PREFIX}${path}`);
      if (cached) {
        try {
          return JSON.parse(cached) as T;
        } catch {
          // fall through
        }
      }
    }
    throw err;
  }
}

export function formatMoney(val: number) {
  if (Math.abs(val) >= 1_000_000) return `$${(val / 1_000_000).toFixed(2)}M`;
  if (Math.abs(val) >= 1_000) return `$${Math.round(val / 1_000)}k`;
  return `$${Math.round(val).toLocaleString()}`;
}

export function formatRupees(val: number) {
  const n = Number(val || 0);
  if (n >= 100000) return `Rs ${(n / 100000).toFixed(2)}L`;
  return `Rs ${Math.round(n).toLocaleString()}`;
}

export function formatTime(iso?: string) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
