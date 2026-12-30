import type {
  DemoAnimeSummary,
  EpisodeItem,
  PlaybackSource,
  ProviderAudit,
  SeasonItem,
} from '../../src/types/player';
import { isAuthorizedOfficialEmbedUrl, isAuthorizedPlaybackUrl } from '../config/providers';
import { PLAYER_SLOT_COUNT } from '../../src/lib/player-slots';

export const KAIRO_DEMO_ANIME_ID = 'kairo-demo-001';

export const DEMO_ANIME: DemoAnimeSummary = {
  id: KAIRO_DEMO_ANIME_ID,
  title: 'KAIRO Player — Amostra Técnica Autorizada',
  subtitle: 'Mídia de teste licenciada para validar o player nativo HTML5 e HLS',
  synopsis:
    'Esta entrada separada de demonstração permite validar os controles reais do player nativo do KAIRO: MP4 local sem CORS, stream adaptativo HLS (Big Buck Bunny / Mux Open Test Stream), legendas WebVTT (PT-BR e EN), qualidade real do manifesto, modo cinema, atalhos de teclado, retomada de progresso e auto-avanço.',
  coverImage: '/media/kairo-demo-poster.jpg',
  bannerImage: '/media/kairo-demo-poster.jpg',
  year: 2026,
  genres: ['Demo Técnica', 'Teste de Player'],
  episodesCount: 2,
  licenseNote:
    'MP4 local gerado para teste de desenvolvimento no KAIRO + stream HLS aberto de teste Mux (Big Buck Bunny, CC BY 3.0). Não substitui episódios de animes comerciais.',
};

export interface PlaybackProviderAdapter {
  readonly audit: ProviderAudit;
  getSeasons(animeId: string): Promise<SeasonItem[]>;
  getEpisodes(animeId: string, seasonNumber?: number): Promise<EpisodeItem[]>;
  getAuthorizedPlaybackSources(animeId: string, episodeId: string): Promise<PlaybackSource[]>;
  healthCheck(): Promise<{ ok: boolean; status: string; checkedAt: string }>;
}

const AUDIT_DATE = '2026-12-29';

export const PROVIDER_AUDITS: readonly ProviderAudit[] = [
  { id: 'kairo-authorized-demo', displayName: 'KAIRO Amostra Local + Mux Open Test Stream', baseUrl: '/media/', status: 'active', playbackStatus: 'active', documentationUrl: 'https://test-streams.mux.dev/', integrationMethod: 'MP4 local próprio (/media/) + manifesto HLS público CORS * (Mux Big Buck Bunny)', authorizationEvidence: 'Arquivos MP4/WebVTT gerados localmente pelo projeto + stream de teste público Big Buck Bunny (CC BY 3.0, access-control-allow-origin: *).', lastCheckedAt: AUDIT_DATE, lastHealthCheck: 'HTTP 200 (MP4 local + HLS Mux CORS *, 5 qualidades reais)', notes: 'Usado exclusivamente na entrada separada kairo-demo-001; nunca substitui episódios reais.' },
  { id: 'anilist', displayName: 'AniList GraphQL', baseUrl: 'https://graphql.anilist.co', status: 'active', playbackStatus: 'disabled', documentationUrl: 'https://docs.anilist.co/', integrationMethod: 'GraphQL público para catálogo, sinopse, links oficiais e trailers', authorizationEvidence: 'API pública de metadados; não fornece episódios completos.', lastCheckedAt: AUDIT_DATE, lastHealthCheck: 'HTTP 200 (x-ratelimit-limit: 30)', notes: 'Ativo para metadados e trailers oficiais (YouTube/Dailymotion quando disponíveis).' },
  { id: 'omegatech', displayName: 'OmegaTech API', baseUrl: 'https://api.omegatech.app', status: 'active', playbackStatus: 'disabled', documentationUrl: 'https://api.omegatech.app/docs', integrationMethod: 'REST público sem chave para metadados (/api/Anime/Crunchyroll?action=search|seasons|episodes, /api/Anime/Manga, MangaUp, Anitrenz)', authorizationEvidence: 'Os endpoints play_tv retornam agregadores de terceiros sem autorização comprovada; rotas alternativas tiveram erros 403/500.', lastCheckedAt: AUDIT_DATE, lastHealthCheck: 'Endpoints de metadados respondem; playback de agregadores desabilitado.', notes: 'Ativo SOMENTE para metadados. Nenhuma rota de vídeo/embed agregador é ativada no player.' },
  { id: 'obitotech', displayName: 'ObitoTech (Dave Tech Apis)', baseUrl: 'https://obitotechapis.devs.surf', status: 'active', playbackStatus: 'pending_review', documentationUrl: 'https://obitotechapis.devs.surf/', integrationMethod: 'REST público read-only (/anime/info/search e /anime/info/random)', authorizationEvidence: 'A documentação verificada não identificou endpoints de episódios ou streaming de anime.', lastCheckedAt: AUDIT_DATE, lastHealthCheck: 'HTTP 200 em /anime/info/search', notes: 'Ativo apenas como contingência read-only de metadados.' },
  { id: 'meusanimes', displayName: 'Meus Animes', baseUrl: 'https://meusanimes.blog', status: 'pending_review', playbackStatus: 'pending_review', documentationUrl: 'https://meusanimes.blog/wp-json/', integrationMethod: 'Auditoria passiva de robots.txt e raiz WordPress REST (/wp-json/)', authorizationEvidence: 'WordPress REST não comprova API licenciada de vídeo nem permissão de incorporação.', lastCheckedAt: AUDIT_DATE, lastHealthCheck: 'home=200, wp-json=200', notes: 'Não habilitada para o player. Nenhum scraping de HTML é realizado.' },
  { id: 'animesonline', displayName: 'Animes Online', baseUrl: 'https://animesonline.app/', status: 'pending_review', playbackStatus: 'pending_review', documentationUrl: 'https://animesonline.app/sobre', integrationMethod: 'Nenhuma integração automática — revisão manual pendente', authorizationEvidence: 'Redirecionamento e bloqueio Cloudflare; não há permissão documentada para incorporação.', lastCheckedAt: AUDIT_DATE, lastHealthCheck: 'HTTP 301 / bloqueio', notes: 'Pendente/desativada. Nenhum bypass de Cloudflare ou proxy é realizado.' },
];

const DEMO_EPISODES: EpisodeItem[] = [
  { id: 'kairo-demo-001-s1e1', animeId: KAIRO_DEMO_ANIME_ID, seasonNumber: 1, episodeNumber: 1, code: 'S01:E01', title: 'Teste de Reprodução Nativa e Legendas', synopsis: 'Valida HTML5 <video>, controles customizados KAIRO, legendas WebVTT (PT-BR e EN), modo cinema e troca para stream adaptativo HLS.', durationSeconds: 18, airDate: null, thumbnail: '/media/kairo-demo-poster.jpg', hasAuthorizedSource: true, metadataSource: 'Amostra Técnica Local KAIRO' },
  { id: 'kairo-demo-001-s1e2', animeId: KAIRO_DEMO_ANIME_ID, seasonNumber: 1, episodeNumber: 2, code: 'S01:E02', title: 'Troca de Episódios e Auto-Avanço', synopsis: 'Confirma avanço automático ao final do episódio, retomada do ponto salvo localmente/Firebase e troca entre fontes autorizadas.', durationSeconds: 15, airDate: null, thumbnail: '/media/kairo-demo-poster.jpg', hasAuthorizedSource: true, metadataSource: 'Amostra Técnica Local KAIRO' },
];

const DEMO_SOURCES: Record<string, PlaybackSource[]> = {
  'kairo-demo-001-s1e1': [
    { providerId: 'kairo-local-demo', providerName: 'KAIRO Amostra Local', animeId: KAIRO_DEMO_ANIME_ID, episodeId: 'kairo-demo-001-s1e1', sourceId: 'local-mp4-s1e1', mediaType: 'mp4', playbackType: 'mp4', playbackUrl: '/media/kairo-demo-ep1.mp4', embedUrl: null, expiresAt: null, availableAudioTracks: [{ id: 'default-audio', label: 'Áudio de Teste (Estéreo)', language: 'pt-BR', isDefault: true }], availableSubtitleTracks: [{ id: 'sub-pt-br-1', label: 'Português (BR)', language: 'pt-BR', url: '/media/kairo-demo-ep1-pt.vtt', isDefault: true }, { id: 'sub-en-1', label: 'English', language: 'en', url: '/media/kairo-demo-ep1-en.vtt' }], availableQualities: [], isAuthorizedForKairo: true, sourceLabel: 'KAIRO Amostra Local (MP4)', attribution: 'Arquivo local gerado para teste técnico do player.' },
    { providerId: 'mux-open-test-stream', providerName: 'Mux Open Test Stream', animeId: KAIRO_DEMO_ANIME_ID, episodeId: 'kairo-demo-001-s1e1', sourceId: 'mux-hls-bbb-1', mediaType: 'hls', playbackType: 'hls', playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', embedUrl: null, expiresAt: null, availableAudioTracks: [{ id: 'hls-default', label: 'Original (AAC)', language: 'en', isDefault: true }], availableSubtitleTracks: [{ id: 'sub-pt-br-1', label: 'Português (BR)', language: 'pt-BR', url: '/media/kairo-demo-ep1-pt.vtt' }, { id: 'sub-en-1', label: 'English', language: 'en', url: '/media/kairo-demo-ep1-en.vtt' }], availableQualities: [], isAuthorizedForKairo: true, sourceLabel: 'Mux Open Test Stream (HLS · Big Buck Bunny)', attribution: 'Big Buck Bunny — CC BY 3.0 (https://test-streams.mux.dev/).' },
  ],
  'kairo-demo-001-s1e2': [
    { providerId: 'kairo-local-demo', providerName: 'KAIRO Amostra Local', animeId: KAIRO_DEMO_ANIME_ID, episodeId: 'kairo-demo-001-s1e2', sourceId: 'local-mp4-s1e2', mediaType: 'mp4', playbackType: 'mp4', playbackUrl: '/media/kairo-demo-ep2.mp4', embedUrl: null, expiresAt: null, availableAudioTracks: [{ id: 'default-audio-2', label: 'Áudio de Teste (Estéreo)', language: 'pt-BR', isDefault: true }], availableSubtitleTracks: [{ id: 'sub-pt-br-2', label: 'Português (BR)', language: 'pt-BR', url: '/media/kairo-demo-ep2-pt.vtt', isDefault: true }, { id: 'sub-en-2', label: 'English', language: 'en', url: '/media/kairo-demo-ep2-en.vtt' }], availableQualities: [], isAuthorizedForKairo: true, sourceLabel: 'KAIRO Amostra Local (MP4)', attribution: 'Arquivo local gerado para teste técnico do player.' },
    { providerId: 'mux-open-test-stream', providerName: 'Mux Open Test Stream', animeId: KAIRO_DEMO_ANIME_ID, episodeId: 'kairo-demo-001-s1e2', sourceId: 'mux-hls-bbb-2', mediaType: 'hls', playbackType: 'hls', playbackUrl: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', embedUrl: null, expiresAt: null, availableAudioTracks: [{ id: 'hls-default-2', label: 'Original (AAC)', language: 'en', isDefault: true }], availableSubtitleTracks: [{ id: 'sub-pt-br-2', label: 'Português (BR)', language: 'pt-BR', url: '/media/kairo-demo-ep2-pt.vtt' }, { id: 'sub-en-2', label: 'English', language: 'en', url: '/media/kairo-demo-ep2-en.vtt' }], availableQualities: [], isAuthorizedForKairo: true, sourceLabel: 'Mux Open Test Stream (HLS · Big Buck Bunny)', attribution: 'Big Buck Bunny — CC BY 3.0 (https://test-streams.mux.dev/).' },
  ],
};

const demoAdapter: PlaybackProviderAdapter = {
  audit: PROVIDER_AUDITS[0],
  async getSeasons(animeId) { if (animeId !== KAIRO_DEMO_ANIME_ID) return []; return [{ seasonNumber: 1, title: 'Temporada 1', episodeCount: DEMO_EPISODES.length }]; },
  async getEpisodes(animeId, seasonNumber) { if (animeId !== KAIRO_DEMO_ANIME_ID) return []; return seasonNumber ? DEMO_EPISODES.filter((ep) => ep.seasonNumber === seasonNumber) : DEMO_EPISODES; },
  async getAuthorizedPlaybackSources(animeId, episodeId) { if (animeId !== KAIRO_DEMO_ANIME_ID) return []; const list = DEMO_SOURCES[episodeId] ?? []; return list.filter((src) => src.isAuthorizedForKairo && (!src.expiresAt || Date.parse(src.expiresAt) > Date.now()) && isAuthorizedPlaybackUrl(src.playbackUrl)); },
  async healthCheck() { return { ok: true, status: 'active', checkedAt: new Date().toISOString() }; },
};

function createPendingStubAdapter(audit: ProviderAudit): PlaybackProviderAdapter {
  return { audit, async getSeasons() { return []; }, async getEpisodes() { return []; }, async getAuthorizedPlaybackSources() { return []; }, async healthCheck() { return { ok: false, status: audit.playbackStatus, checkedAt: new Date().toISOString() }; } };
}

export const PLAYBACK_ADAPTERS: readonly PlaybackProviderAdapter[] = [
  demoAdapter,
  createPendingStubAdapter(PROVIDER_AUDITS[1]),
  createPendingStubAdapter(PROVIDER_AUDITS[2]),
  createPendingStubAdapter(PROVIDER_AUDITS[3]),
  createPendingStubAdapter(PROVIDER_AUDITS[4]),
  createPendingStubAdapter(PROVIDER_AUDITS[5]),
];

export function isPlaybackSourceAuthorized(source: PlaybackSource, animeId: string, episodeId: string, now = Date.now()): boolean {
  if (!source || !source.isAuthorizedForKairo) return false;
  if (source.animeId !== animeId || source.episodeId !== episodeId) return false;
  if (source.expiresAt) { const expiry = Date.parse(source.expiresAt); if (!Number.isFinite(expiry) || expiry <= now) return false; }
  if (source.playbackType !== source.mediaType) return false;
  if (source.playbackType === 'official_embed') return Boolean(source.embedUrl && isAuthorizedOfficialEmbedUrl(source.embedUrl));
  return isAuthorizedPlaybackUrl(source.playbackUrl);
}

export async function resolveAuthorizedSources(animeId: string, episodeId: string): Promise<PlaybackSource[]> {
  const activeAdapters = PLAYBACK_ADAPTERS.filter((a) => a.audit.playbackStatus === 'active');
  const results = await Promise.allSettled(activeAdapters.map((a) => a.getAuthorizedPlaybackSources(animeId, episodeId)));
  const authorized: PlaybackSource[] = []; const seen = new Set<string>();
  for (const res of results) { if (res.status !== 'fulfilled') continue; for (const src of res.value) { if (!isPlaybackSourceAuthorized(src, animeId, episodeId)) continue; const key = `${src.providerId}:${src.sourceId}`; if (seen.has(key)) continue; seen.add(key); authorized.push(src); if (authorized.length >= PLAYER_SLOT_COUNT) return authorized; } }
  return authorized;
}
