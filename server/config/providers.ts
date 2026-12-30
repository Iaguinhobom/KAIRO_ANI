/** Configuração interna centralizada de provedores públicos do KAIRO. */
export const PROVIDER_CONFIG = {
  anilist: { endpoint: 'https://graphql.anilist.co', defaultRateLimit: 30, minSpacingMs: 220, timeoutMs: 12_000, maxRetries: 2 },
  omegatech: { baseUrl: 'https://api.omegatech.app', minSpacingMs: 250, timeoutMs: 10_000, circuitBreakerThreshold: 3, circuitBreakerCooldownMs: 60_000 },
  obitotech: { baseUrl: 'https://obitotechapis.devs.surf', minSpacingMs: 300, timeoutMs: 9_000, circuitBreakerThreshold: 3, circuitBreakerCooldownMs: 60_000 },
  cacheTtlMs: { home: 20 * 60 * 1000, trendingRankings: 20 * 60 * 1000, search: 10 * 60 * 1000, schedule: 10 * 60 * 1000, titleDetail: 6 * 60 * 60 * 1000, extras: 30 * 60 * 1000, errorNegativeCache: 20 * 1000 },
} as const;
export const ALLOWED_OFFICIAL_EMBED_HOSTS: readonly string[] = ['www.youtube-nocookie.com', 'www.youtube.com', 'www.dailymotion.com'];
export const OFFICIAL_WATCH_READ_HOSTS: readonly string[] = ['crunchyroll.com','netflix.com','disneyplus.com','primevideo.com','hidive.com','max.com','bilibili.tv','mangaplus.shueisha.co.jp','viz.com','global.manga-up.com','kodansha.us','k-manga.kodansha.co.jp','yenpress.com','sevenseasentertainment.com','j-novel.club','global.bookwalker.jp','webtoons.com','tapas.io','tappytoon.com','lezhinus.com','manta.net','azuki.co','comikey.com'];
export const AUTHORIZED_PLAYBACK_HOSTS: readonly string[] = ['test-streams.mux.dev'];
export function isAuthorizedPlaybackUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim(); if (!trimmed) return false;
  if (trimmed.startsWith('/media/') && !trimmed.includes('..') && !trimmed.includes('\\')) return true;
  try { const parsed = new URL(trimmed); if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return false; return AUTHORIZED_PLAYBACK_HOSTS.some((allowed) => parsed.hostname.toLowerCase() === allowed); } catch { return false; }
}
export function isAuthorizedOfficialEmbedUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim()); if (parsed.protocol !== 'https:' || parsed.username || parsed.password || parsed.port) return false;
    const host = parsed.hostname.toLowerCase(); if (!ALLOWED_OFFICIAL_EMBED_HOSTS.includes(host)) return false;
    if (host === 'www.youtube.com' || host === 'www.youtube-nocookie.com') return /^\/embed\/[a-zA-Z0-9_-]{6,32}$/.test(parsed.pathname);
    if (host === 'www.dailymotion.com') return /^\/embed\/video\/[a-zA-Z0-9]+$/.test(parsed.pathname);
    return false;
  } catch { return false; }
}
export function buildOfficialTrailerEmbedUrl(site: string, id: string): {site:'youtube'|'dailymotion';embedUrl:string}|null {
  const cleanId=id.trim(); if(!/^[a-zA-Z0-9_\-]{4,32}$/.test(cleanId)) return null;
  const lower=site.toLowerCase();
  if(lower==='youtube') return {site:'youtube',embedUrl:`https://www.youtube-nocookie.com/embed/${encodeURIComponent(cleanId)}?rel=0`};
  if(lower==='dailymotion') return {site:'dailymotion',embedUrl:`https://www.dailymotion.com/embed/video/${encodeURIComponent(cleanId)}`};
  return null;
}
