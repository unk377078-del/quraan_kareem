const CACHE_PREFIX = 'khatmah_cache_v1:';
const DEFAULT_TTL_MS = 1000 * 60 * 60 * 24 * 14; // 14 days

interface CacheRecord<T> {
  value: T;
  savedAt: number;
  ttl: number;
}

const memoryCache = new Map<string, CacheRecord<unknown>>();

export function getCached<T>(key: string): T | null {
  const now = Date.now();
  const mem = memoryCache.get(key) as CacheRecord<T> | undefined;
  if (mem) {
    if (now - mem.savedAt < mem.ttl) {
      return mem.value;
    }
    memoryCache.delete(key);
  }

  try {
    const raw = localStorage.getItem(CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheRecord<T>;
    if (!parsed || typeof parsed.savedAt !== 'number') {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    if (now - parsed.savedAt >= parsed.ttl) {
      localStorage.removeItem(CACHE_PREFIX + key);
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed.value;
  } catch {
    return null;
  }
}

function evictOldestCacheEntries(count = 6): void {
  try {
    const entries: Array<{ key: string; savedAt: number }> = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (!k || !k.startsWith(CACHE_PREFIX)) continue;
      try {
        const parsed = JSON.parse(localStorage.getItem(k) || '{}') as Partial<CacheRecord<unknown>>;
        entries.push({ key: k, savedAt: parsed.savedAt ?? 0 });
      } catch {
        entries.push({ key: k, savedAt: 0 });
      }
    }
    entries.sort((a, b) => a.savedAt - b.savedAt);
    for (const item of entries.slice(0, count)) {
      localStorage.removeItem(item.key);
    }
  } catch {
    // Ignore storage eviction failures
  }
}

export function setCached<T>(key: string, value: T, ttl = DEFAULT_TTL_MS): void {
  const record: CacheRecord<T> = {
    value,
    savedAt: Date.now(),
    ttl,
  };
  memoryCache.set(key, record);

  try {
    localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(record));
  } catch {
    evictOldestCacheEntries(8);
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(record));
    } catch {
      // Memory cache still holds the entry if localStorage is full
    }
  }
}

export function clearApiCache(): number {
  memoryCache.clear();
  let removed = 0;
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        keys.push(k);
      }
    }
    for (const k of keys) {
      localStorage.removeItem(k);
      removed += 1;
    }
  } catch {
    // Ignore
  }
  return removed;
}

export function getApiCacheStats(): { entries: number; approxKb: number } {
  let entries = 0;
  let bytes = 0;
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(CACHE_PREFIX)) {
        entries += 1;
        const val = localStorage.getItem(k) || '';
        bytes += (k.length + val.length) * 2;
      }
    }
  } catch {
    // Ignore
  }
  return { entries, approxKb: Math.round(bytes / 1024) };
}
