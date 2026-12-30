import type {
  AnimeTitle,
  CatalogResponse,
  MangaTitle,
  MediaFormat,
  MediaStatus,
  MediaType,
  Title,
  TitleDetail,
} from '../../src/types/kairo';
import { sanitizeDescriptionToParagraphs, sanitizeSafeUrl } from '../../src/lib/sanitize';
import { PROVIDER_CONFIG } from '../config/providers';
import { SimpleCircuitBreaker } from '../cache/circuitBreaker';
import { findOmegaSeriesMatch } from './omega-title-match';

const OMEGATECH_BASE = PROVIDER_CONFIG.omegatech.baseUrl;
const OMEGATECH_TIMEOUT_MS = PROVIDER_CONFIG.omegatech.timeoutMs;
const omegaCircuit = new SimpleCircuitBreaker();

let lastOmegaCallMs = 0;
let omegaQueue: Promise<unknown> = Promise.resolve();

function scheduleOmega<T>(fn: () => Promise<T>): Promise<T> {
  const next = omegaQueue.then(async () => {
    const elapsed = Date.now() - lastOmegaCallMs;
    if (elapsed < PROVIDER_CONFIG.omegatech.minSpacingMs) {
      await new Promise((r) => setTimeout(r, PROVIDER_CONFIG.omegatech.minSpacingMs - elapsed));
    }
    lastOmegaCallMs = Date.now();
    return fn();
  });
  omegaQueue = next.catch(() => undefined);
  return next;
}

interface OmegaSearchResult {
  id?: number;
  malId?: number | null;
  title?: string | { romaji?: string | null; english?: string | null; native?: string | null };
  format?: string | null;
  status?: string | null;
  episodes?: number | null;
  chapters?: number | null;
  volumes?: number | null;
  duration?: number | null;
  season?: string | null;
  seasonYear?: number | null;
  averageScore?: number | null;
  popularity?: number | null;
  favourites?: number | null;
  genres?: string[] | null;
  tags?: string[] | null;
  description?: string | null;
  coverImage?: string | { large?: string | null; extraLarge?: string | null } | null;
  bannerImage?: string | null;
}

export interface OmegaMangaDiscoveryItem {
  id: string;
  source: 'COMICK_KITSU' | 'MANGA_UP';
  title: string;
  coverImage: string | null;
  country: string | null;
  followers: number | null;
  officialUrl: string | null;
}

export interface OmegaWeeklyChartEntry {
  position: number;
  name: string;
  subtitle: string | null;
  votes: number | null;
  image: string | null;
}

export interface OmegaWeeklyChartsResponse {
  season: string | null;
  year: string | null;
  week: number | null;
  date: string | null;
  category: string;
  label: string;
  entries: OmegaWeeklyChartEntry[];
  source: 'OMEGATECH';
}

function extractTitleParts(raw: OmegaSearchResult['title'], fallbackId: number) {
  if (typeof raw === 'string' && raw.trim()) {
    return { romaji: raw.trim(), english: raw.trim(), native: null };
  }
  if (raw && typeof raw === 'object') {
    const romaji = raw.romaji?.trim() || raw.english?.trim() || `Título #${fallbackId}`;
    return {
      romaji,
      english: raw.english?.trim() || null,
      native: raw.native?.trim() || null,
    };
  }
  return { romaji: `Título #${fallbackId}`, english: null, native: null };
}

function extractCover(raw: OmegaSearchResult['coverImage']): string | null {
  if (typeof raw === 'string') return sanitizeSafeUrl(raw);
  if (raw && typeof raw === 'object') {
    return sanitizeSafeUrl(raw.extraLarge ?? raw.large ?? null);
  }
  return null;
}

function normalizeOmegaItem(raw: OmegaSearchResult, mediaType: MediaType): Title | null {
  if (typeof raw.id !== 'number' || !Number.isFinite(raw.id)) return null;
  const titles = extractTitleParts(raw.title, raw.id);
  const desc = sanitizeDescriptionToParagraphs(raw.description);
  const format = (raw.format ?? null) as MediaFormat | null;

  const base = {
    id: raw.id,
    uid: `ANILIST:${mediaType}:${raw.id}`,
    mediaType,
    subtype: mediaType === 'MANGA' ? ('MANGA' as const) : ('TV' as const),
    titleRomaji: titles.romaji,
    titleEnglish: titles.english,
    titleNative: titles.native,
    alternativeTitles: [],
    description: desc.length > 0 ? desc.join('\n\n') : null,
    coverImage: extractCover(raw.coverImage),
    bannerImage: sanitizeSafeUrl(raw.bannerImage ?? null),
    accentColor: null,
    genres: Array.isArray(raw.genres) ? raw.genres.filter(Boolean) : [],
    tags: Array.isArray(raw.tags) ? raw.tags.filter(Boolean).slice(0, 10) : [],
    status: (raw.status ?? null) as MediaStatus | null,
    format,
    countryOfOrigin: null,
    season: (raw.season ?? null) as AnimeTitle['season'],
    seasonYear: typeof raw.seasonYear === 'number' ? raw.seasonYear : null,
    startDate: null,
    endDate: null,
    averageScore: typeof raw.averageScore === 'number' ? raw.averageScore : null,
    meanScore: typeof raw.averageScore === 'number' ? raw.averageScore : null,
    popularity: typeof raw.popularity === 'number' ? raw.popularity : null,
    favourites: typeof raw.favourites === 'number' ? raw.favourites : null,
    sourceProvider: 'OMEGATECH' as const,
    externalIds: {
      anilist: raw.id,
      mal: raw.malId ?? null,
    },
    externalLinks: [],
    lastSyncedAt: new Date().toISOString(),
  };

  if (mediaType === 'MANGA') {
    return {
      ...base,
      mediaType: 'MANGA',
      chaptersTotal: typeof raw.chapters === 'number' ? raw.chapters : null,
      volumesTotal: typeof raw.volumes === 'number' ? raw.volumes : null,
      authors: [],
    } satisfies MangaTitle;
  }

  return {
    ...base,
    mediaType: 'ANIME',
    episodesTotal: typeof raw.episodes === 'number' ? raw.episodes : null,
    durationMinutes: typeof raw.duration === 'number' ? raw.duration : null,
    studios: [],
  } satisfies AnimeTitle;
}

async function fetchOmegaJson<T>(pathWithQuery: string, attempt = 0): Promise<T> {
  if (omegaCircuit.isOpen()) {
    throw new Error('OmegaTech temporariamente em cooldown após falhas consecutivas.');
  }

  return scheduleOmega(async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), OMEGATECH_TIMEOUT_MS);
    try {
      const res = await fetch(`${OMEGATECH_BASE}${pathWithQuery}`, {
        method: 'GET',
        headers: { Accept: 'application/json', 'User-Agent': 'KAIRO-Catalog/2.0' },
        signal: controller.signal,
      });

      if (res.status === 429) {
        const retryAfter = Number(res.headers.get('retry-after')) || 2;
        if (attempt < 1 && retryAfter <= 5) {
          await new Promise((r) => setTimeout(r, retryAfter * 1000 + Math.floor(Math.random() * 250)));
          return fetchOmegaJson<T>(pathWithQuery, attempt + 1);
        }
        omegaCircuit.recordFailure('HTTP 429 rate limit');
        throw new Error('OmegaTech atingiu limite temporário.');
      }

      if (!res.ok) {
        omegaCircuit.recordFailure(`HTTP ${res.status}`);
        throw new Error(`OmegaTech respondeu HTTP ${res.status}`);
      }

      const json = (await res.json()) as T;
      omegaCircuit.recordSuccess();
      return json;
    } catch (err) {
      omegaCircuit.recordFailure(err instanceof Error ? err.message : 'erro desconhecido');
      throw err;
    } finally {
      clearTimeout(timer);
    }
  });
}

export function getOmegaTechStatus() {
  return {
    active: true,
    baseUrl: OMEGATECH_BASE,
    authRequired: false,
    circuit: omegaCircuit.snapshot(),
    verifiedEndpoints: [
      'GET /api/Info/Anime-Search',
      'GET /api/Info/Anime-Top',
      'GET /api/Info/Anime-Detail',
      'GET /api/Info/Manga-Search',
      'GET /api/Info/Character-Search',
      'GET /api/Anime/Manga (search/trending/genres/detail)',
      'GET /api/Anime/MangaUp (search)',
      'GET /api/Anime/Anitrenz',
      'GET /api/Anime/animelist (search)',
      'GET /api/Anime/Crunchyroll (metadata only: search/detail/seasons/episodes)',
    ],
    disabledUpstream: [
      { path: '/api/Anime/Animein', status: 200, reason: 'Busca retorna 0 resultados para títulos testados e stream sem autorização confirmada.' },
      { path: '/api/movie/Animein', status: 500, reason: 'Erro interno no provedor upstream (PLACEHOLDER is not defined).' },
      { path: '/api/Anime/Anichin', status: 500, reason: 'Bloqueio upstream HTTP 403.' },
      { path: '/api/movie/Donghua', status: 500, reason: 'Bloqueio upstream HTTP 403 (animexin.dev).' },
      { path: '/api/Anime/komikindo', status: 0, reason: 'Leitura de páginas desabilitada sem confirmação de licença.' },
      { path: '/api/Anime/Crunchyroll?action=play_tv', status: 200, reason: 'Retorna agregadores de terceiros (VidSrc.to, VidSrc.me, 2Embed, SuperEmbed, VidLink) sem autorização para o KAIRO.' },
    ],
  };
}

export async function fallbackSearchOmegaTech(
  type: MediaType,
  query: string
): Promise<CatalogResponse> {
  const endpoint =
    type === 'MANGA'
      ? `/api/Info/Manga-Search?q=${encodeURIComponent(query || 'berserk')}`
      : query
        ? `/api/Info/Anime-Search?q=${encodeURIComponent(query)}`
        : `/api/Info/Anime-Top?type=trending&limit=12`;

  const payload = await fetchOmegaJson<{
    success?: boolean;
    data?: { results?: OmegaSearchResult[] };
  }>(endpoint);

  const items = (payload.data?.results ?? [])
    .map((item) => normalizeOmegaItem(item, type))
    .filter((item): item is Title => item !== null);

  return {
    items,
    pageInfo: {
      currentPage: 1,
      hasNextPage: false,
      lastPage: 1,
      perPage: items.length || 12,
      total: items.length,
    },
    provider: 'OMEGATECH',
    fallbackUsed: true,
    fetchedAt: new Date().toISOString(),
  };
}

export async function fallbackAnimeDetailOmegaTech(id: number): Promise<TitleDetail | null> {
  const payload = await fetchOmegaJson<{
    success?: boolean;
    data?: OmegaSearchResult;
  }>(`/api/Info/Anime-Detail?id=${encodeURIComponent(String(id))}`);

  if (!payload.data) return null;
  const title = normalizeOmegaItem(payload.data, 'ANIME');
  if (!title) return null;

  return {
    title,
    characters: [],
    staff: [],
    relations: [],
    recommendations: [],
  };
}

export async function fetchOmegaMangaDiscovery(): Promise<OmegaMangaDiscoveryItem[]> {
  const [comickRes, mangaUpRes] = await Promise.allSettled([
    fetchOmegaJson<{
      results?: Array<{
        id?: number | string;
        slug?: string;
        title?: string;
        cover?: string;
        country?: string;
        followCount?: number;
      }>;
    }>('/api/Anime/Manga?action=trending&limit=8'),
    fetchOmegaJson<{
      data?: {
        titles?: Array<{
          titleId?: number | string;
          titleName?: string;
          imageUrl?: string;
          numberOfBookmarks?: number;
        }>;
      };
    }>('/api/Anime/MangaUp?action=search&keyword=atelier&limit=4'),
  ]);

  const items: OmegaMangaDiscoveryItem[] = [];

  if (comickRes.status === 'fulfilled') {
    for (const row of comickRes.value.results ?? []) {
      if (!row.title) continue;
      items.push({
        id: `comick-${row.id ?? row.slug ?? row.title}`,
        source: 'COMICK_KITSU',
        title: row.title,
        coverImage: sanitizeSafeUrl(row.cover ?? null),
        country: row.country ? row.country.toUpperCase() : null,
        followers: typeof row.followCount === 'number' ? row.followCount : null,
        officialUrl: null,
      });
    }
  }

  if (mangaUpRes.status === 'fulfilled') {
    for (const row of mangaUpRes.value.data?.titles ?? []) {
      if (!row.titleName) continue;
      const official =
        row.titleId !== undefined
          ? sanitizeSafeUrl(`https://global.manga-up.com/manga/${encodeURIComponent(String(row.titleId))}`)
          : null;
      items.push({
        id: `mangaup-${row.titleId ?? row.titleName}`,
        source: 'MANGA_UP',
        title: row.titleName,
        coverImage: sanitizeSafeUrl(row.imageUrl ?? null),
        country: 'JP',
        followers: typeof row.numberOfBookmarks === 'number' ? row.numberOfBookmarks : null,
        officialUrl: official,
      });
    }
  }

  return items;
}

export async function fetchOmegaWeeklyCharts(
  category: 'anime' | 'characters' | 'songs' = 'anime',
  limit = 10
): Promise<OmegaWeeklyChartsResponse> {
  const safeLimit = Math.max(1, Math.min(15, limit));
  const payload = await fetchOmegaJson<{
    meta?: { season?: string; year?: string; week?: number; date?: string };
    charts?: Array<{
      category?: string;
      label?: string;
      entries?: Array<{
        position?: number;
        name?: string;
        anime?: string;
        artist?: string;
        votes?: number;
        image?: string;
      }>;
    }>;
  }>(`/api/Anime/Anitrenz?category=${encodeURIComponent(category)}&limit=${safeLimit}`);

  const chart = payload.charts?.[0];
  return {
    season: payload.meta?.season ?? null,
    year: payload.meta?.year ?? null,
    week: typeof payload.meta?.week === 'number' ? payload.meta.week : null,
    date: payload.meta?.date ?? null,
    category: chart?.category ?? category,
    label: chart?.label ?? 'Top Semanal',
    entries: (chart?.entries ?? [])
      .filter((e) => typeof e.name === 'string' && e.name.trim().length > 0)
      .map((e, idx) => ({
        position: typeof e.position === 'number' ? e.position : idx + 1,
        name: e.name!.trim(),
        subtitle: e.anime ?? e.artist ?? null,
        votes: typeof e.votes === 'number' ? e.votes : null,
        image: sanitizeSafeUrl(e.image ?? null),
      })),
    source: 'OMEGATECH',
  };
}

export interface OmegaMetadataSeason {
  seasonNumber: number;
  externalSeasonId: string;
  title: string;
  episodeCount: number;
}

export interface OmegaMetadataEpisode {
  externalEpisodeId: string;
  seasonNumber: number;
  episodeNumber: number;
  title: string;
  durationSeconds: number | null;
  airDate: string | null;
}

/**
 * Busca apenas metadados reais de temporadas via OmegaTech (/api/Anime/Crunchyroll?action=search|seasons).
 * NUNCA chama action=play_tv nem devolve embeds agregadores não autorizados.
 */
export async function fetchOmegaAnimeSeasonsMetadata(
  candidates: string[]
): Promise<{ crSeriesId: string; seasons: OmegaMetadataSeason[] } | null> {
  const uniqueQueries = [...new Set(candidates.map((c) => c.trim()).filter((c) => c.length >= 2))];
  if (uniqueQueries.length === 0) return null;

  for (const query of uniqueQueries.slice(0, 2)) {
    try {
      const searchPayload = await fetchOmegaJson<{
        success?: boolean;
        data?: {
          results?: Array<{ crId?: string; type?: string; title?: string }>;
        };
      }>(`/api/Anime/Crunchyroll?action=search&q=${encodeURIComponent(query)}`);

      const results = searchPayload.data?.results ?? [];
      const exact = findOmegaSeriesMatch(query, results);
      if (!exact?.crId) continue;

      const seasonsPayload = await fetchOmegaJson<{
        success?: boolean;
        data?: {
          seasons?: Array<{
            id?: string;
            title?: string;
            season_number?: number;
            episode_count?: number;
          }>;
        };
      }>(`/api/Anime/Crunchyroll?action=seasons&crSeriesId=${encodeURIComponent(exact.crId)}`);

      const seasons = (seasonsPayload.data?.seasons ?? [])
        .filter((s) => typeof s.id === 'string' && typeof s.season_number === 'number')
        .map((s) => ({
          seasonNumber: s.season_number!,
          externalSeasonId: s.id!,
          title: (s.title || `Temporada ${s.season_number}`).trim(),
          episodeCount: typeof s.episode_count === 'number' ? s.episode_count : 0,
        }))
        .sort((a, b) => a.seasonNumber - b.seasonNumber);

      if (seasons.length > 0) {
        return { crSeriesId: exact.crId, seasons };
      }
    } catch {
      // tenta próximo candidato ou faz fallback sem derrubar o endpoint
    }
  }

  return null;
}

/**
 * Busca apenas metadados reais de episódios de uma temporada via OmegaTech (/api/Anime/Crunchyroll?action=episodes).
 */
export async function fetchOmegaSeasonEpisodesMetadata(
  crSeasonId: string,
  fallbackSeasonNumber: number
): Promise<OmegaMetadataEpisode[]> {
  if (!/^[a-zA-Z0-9_\-]{4,40}$/.test(crSeasonId)) return [];
  const payload = await fetchOmegaJson<{
    success?: boolean;
    data?: {
      episodes?: Array<{
        id?: string;
        title?: string;
        episode_number?: number;
        season_number?: number;
        duration_ms?: number;
        air_date?: string;
      }>;
    };
  }>(`/api/Anime/Crunchyroll?action=episodes&crSeasonId=${encodeURIComponent(crSeasonId)}`);

  return (payload.data?.episodes ?? [])
    .filter((ep) => typeof ep.id === 'string' && typeof ep.episode_number === 'number')
    .map((ep) => ({
      externalEpisodeId: ep.id!,
      seasonNumber: typeof ep.season_number === 'number' ? ep.season_number : fallbackSeasonNumber,
      episodeNumber: ep.episode_number!,
      title: typeof ep.title === 'string' && ep.title.trim() ? ep.title.trim() : `Episódio ${ep.episode_number}`,
      durationSeconds:
        typeof ep.duration_ms === 'number' && ep.duration_ms > 0
          ? Math.round(ep.duration_ms / 1000)
          : null,
      airDate: typeof ep.air_date === 'string' && ep.air_date.length >= 10 ? ep.air_date : null,
    }))
    .sort((a, b) => a.episodeNumber - b.episodeNumber);
}
