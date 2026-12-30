interface CacheEntry<T> { value: T; expiresAt: number; createdAt: number; }

/** Cache em memória com TTL e deduplicação de requisições em andamento (single-flight). */
export class MemoryCache {
  private readonly store = new Map<string, CacheEntry<unknown>>();
  private readonly inflight = new Map<string, Promise<unknown>>();
  constructor(private readonly maxEntries = 400) {}
  get<T>(key: string): T | null {
    const entry = this.store.get(key); if (!entry) return null;
    if (Date.now() > entry.expiresAt) { this.store.delete(key); return null; }
    return entry.value as T;
  }
  getStale<T>(key: string): T | null { const entry = this.store.get(key); return entry ? entry.value as T : null; }
  set<T>(key: string, value: T, ttlMs: number): void {
    if (this.store.size >= this.maxEntries && !this.store.has(key)) { const oldestKey = this.store.keys().next().value; if (oldestKey) this.store.delete(oldestKey); }
    this.store.set(key, { value, createdAt: Date.now(), expiresAt: Date.now() + ttlMs });
  }
  async getOrLoad<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
    const cached = this.get<T>(key); if (cached !== null) return cached;
    const pending = this.inflight.get(key); if (pending) return pending as Promise<T>;
    const promise = loader().then((value) => { this.set(key, value, ttlMs); return value; }).finally(() => this.inflight.delete(key));
    this.inflight.set(key, promise); return promise;
  }
  stats(): { entries: number; inflight: number } { return { entries: this.store.size, inflight: this.inflight.size }; }
}
export const catalogCache = new MemoryCache(500);
export const CACHE_TTL = { TITLE_DETAIL_MS: 6 * 60 * 60 * 1000, HOME_MS: 20 * 60 * 1000, TRENDING_RANKINGS_MS: 20 * 60 * 1000, SEARCH_MS: 10 * 60 * 1000, SCHEDULE_MS: 10 * 60 * 1000 } as const;
