import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { DEMO_ANIME, KAIRO_DEMO_ANIME_ID, PLAYBACK_ADAPTERS, PROVIDER_AUDITS, resolveAuthorizedSources } from '../providers/playback-adapters';
import { fetchAniListDetail } from '../providers/anilist.provider';
import { fetchOmegaAnimeSeasonsMetadata, fetchOmegaSeasonEpisodesMetadata } from '../providers/omegatech.provider';
import { catalogCache } from '../cache/memoryCache';
import { PROVIDER_CONFIG } from '../config/providers';
import { sanitizeSafeUrl } from '../../src/lib/sanitize';
import type { EpisodeItem, PlaybackProgressRecord, PlaybackSourcesResponse, SeasonItem } from '../../src/types/player';

export const playbackRouter = Router();
const idParamSchema = z.string().regex(/^[a-zA-Z0-9_\-]{1,120}$/);
const reportSchema = z.object({ animeId: idParamSchema.optional(), reason: z.enum(['playback_error','subtitle_error','wrong_episode','broken_source','other']), details: z.string().max(400).optional(), sourceId: z.string().max(120).optional() });
const progressSchema = z.object({ animeId: idParamSchema, episodeId: idParamSchema, positionSeconds: z.number().finite().min(0).max(86400), durationSeconds: z.number().finite().min(0).max(86400), completed: z.boolean() });
const recentReports: Array<{episodeId:string;animeId:string|null;reason:string;details:string;sourceId:string|null;createdAt:string}> = [];
const sessionProgress = new Map<string, PlaybackProgressRecord>();

async function loadRealSeasonsForAnime(numericId: number) {
  const detail = await catalogCache.getOrLoad(`detail:ANIME:${numericId}`, PROVIDER_CONFIG.cacheTtlMs.titleDetail, () => fetchAniListDetail('ANIME', numericId));
  if (!detail || detail.title.mediaType !== 'ANIME') return null;
  const titleCandidates = [detail.title.titleEnglish, detail.title.titleRomaji].filter((t): t is string => Boolean(t && t.trim()));
  const omegaMeta = await catalogCache.getOrLoad(`omega:cr-seasons:${numericId}`, PROVIDER_CONFIG.cacheTtlMs.titleDetail, () => fetchOmegaAnimeSeasonsMetadata(titleCandidates));
  return { detail, anime: detail.title, omegaMeta };
}

playbackRouter.get('/providers/audit', (_req: Request, res: Response) => { res.json({ providers: PROVIDER_AUDITS, demoAnime: DEMO_ANIME, checkedAt: new Date().toISOString() }); });

playbackRouter.get('/anime/:animeId/seasons', async (req: Request, res: Response) => {
  const parsed=idParamSchema.safeParse(req.params.animeId); if(!parsed.success){res.status(400).json({error:'Identificador de anime inválido.'});return;}
  const animeId=parsed.data;
  if(animeId===KAIRO_DEMO_ANIME_ID){res.json({animeId,demoAnime:DEMO_ANIME,seasons:[{seasonNumber:1,title:'Temporada 1',episodeCount:2}]});return;}
  const numericId=Number(animeId);if(!Number.isInteger(numericId)||numericId<=0){res.status(404).json({error:'Anime não encontrado.'});return;}
  try{const loaded=await loadRealSeasonsForAnime(numericId);if(!loaded){res.status(404).json({error:'Anime não encontrado.'});return;}
    const seasons:SeasonItem[]=loaded.omegaMeta?loaded.omegaMeta.seasons.map(s=>({seasonNumber:s.seasonNumber,externalSeasonId:s.externalSeasonId,title:s.title,episodeCount:s.episodeCount})):[];
    res.json({animeId,seasons,metadataSource:loaded.omegaMeta?'OmegaTech (Crunchyroll metadata)':null});
  }catch{res.status(503).json({error:'Não foi possível carregar as temporadas agora.'});}
});

playbackRouter.get('/anime/:animeId/episodes', async (req: Request, res: Response) => {
  const parsed=idParamSchema.safeParse(req.params.animeId);if(!parsed.success){res.status(400).json({error:'Identificador de anime inválido.'});return;}
  const animeId=parsed.data;const requestedSeason=Number(req.query.seasonNumber)||1;
  if(animeId===KAIRO_DEMO_ANIME_ID){const episodes=await PLAYBACK_ADAPTERS[0].getEpisodes(animeId);res.json({animeId,demoAnime:DEMO_ANIME,episodes,metadataSource:'Amostra Técnica Local KAIRO'});return;}
  const numericId=Number(animeId);if(!Number.isInteger(numericId)||numericId<=0){res.status(404).json({error:'Anime não encontrado.'});return;}
  try{
    const loaded=await loadRealSeasonsForAnime(numericId);if(!loaded){res.status(404).json({error:'Anime não encontrado.'});return;}
    if(!loaded.omegaMeta||loaded.omegaMeta.seasons.length===0){res.json({animeId,episodes:[] as EpisodeItem[],totalKnown:loaded.anime.episodesTotal,metadataSource:null,seasonNumber:requestedSeason});return;}
    const season=loaded.omegaMeta.seasons.find(s=>s.seasonNumber===requestedSeason)??loaded.omegaMeta.seasons[0];
    const realEpisodes=await catalogCache.getOrLoad(`omega:cr-episodes:${season.externalSeasonId}`,PROVIDER_CONFIG.cacheTtlMs.titleDetail,()=>fetchOmegaSeasonEpisodesMetadata(season.externalSeasonId,season.seasonNumber));
    const episodes:EpisodeItem[]=realEpisodes.map(ep=>({id:`${animeId}-s${ep.seasonNumber}e${ep.episodeNumber}`,animeId,seasonNumber:ep.seasonNumber,episodeNumber:ep.episodeNumber,code:`S${String(ep.seasonNumber).padStart(2,'0')}:E${String(ep.episodeNumber).padStart(2,'0')}`,title:ep.title,synopsis:null,durationSeconds:ep.durationSeconds,airDate:ep.airDate,thumbnail:loaded.detail.title.coverImage,hasAuthorizedSource:false,metadataSource:'OmegaTech (Crunchyroll metadata)'}));
    res.json({animeId,seasonNumber:season.seasonNumber,episodes,totalKnown:loaded.anime.episodesTotal,metadataSource:'OmegaTech (Crunchyroll metadata)'});
  }catch{res.status(503).json({error:'Não foi possível carregar a lista de episódios agora.'});}
});

playbackRouter.get('/episodes/:episodeId/playback-sources', async (req: Request, res: Response) => {
  const parsedEp=idParamSchema.safeParse(req.params.episodeId);const parsedAnime=idParamSchema.safeParse(String(req.query.animeId??'').trim());
  if(!parsedEp.success||!parsedAnime.success){res.status(400).json({error:'Parâmetros animeId e episodeId obrigatórios e válidos.'});return;}
  res.setHeader('Cache-Control','no-store');const episodeId=parsedEp.data;const animeId=parsedAnime.data;
  const authorizedSources=await resolveAuthorizedSources(animeId,episodeId);
  let trailer:PlaybackSourcesResponse['trailer']=null;let officialLinks:PlaybackSourcesResponse['officialLinks']=[];
  if(animeId!==KAIRO_DEMO_ANIME_ID&&/^\d+$/.test(animeId)){
    try{const detail=await catalogCache.getOrLoad(`detail:ANIME:${Number(animeId)}`,PROVIDER_CONFIG.cacheTtlMs.titleDetail,()=>fetchAniListDetail('ANIME',Number(animeId)));
      if(detail){trailer=detail.trailer??null;officialLinks=detail.title.externalLinks.filter(l=>l.type==='STREAMING'&&Boolean(sanitizeSafeUrl(l.url))).map(l=>({site:l.site,url:l.url}));}
    }catch{/* mantém vazio sem derrubar o endpoint */}
  }
  const response:PlaybackSourcesResponse={animeId,episodeId,sources:authorizedSources,trailer,officialLinks,emptyReason:authorizedSources.length===0?'Nenhuma fonte autorizada de reprodução disponível para este episódio no momento.':null,checkedAt:new Date().toISOString()};res.json(response);
});

playbackRouter.post('/episodes/:episodeId/report',(req:Request,res:Response)=>{
  const parsedEp=idParamSchema.safeParse(req.params.episodeId);const parsedBody=reportSchema.safeParse(req.body);if(!parsedEp.success||!parsedBody.success){res.status(400).json({error:'Dados de reporte inválidos.'});return;}
  const entry={episodeId:parsedEp.data,animeId:parsedBody.data.animeId??null,reason:parsedBody.data.reason,details:(parsedBody.data.details??'').trim(),sourceId:parsedBody.data.sourceId??null,createdAt:new Date().toISOString()};recentReports.unshift(entry);if(recentReports.length>50)recentReports.length=50;
  res.status(201).json({ok:true,message:'Reporte registrado localmente no servidor de desenvolvimento. Obrigado por avisar.',reportId:`${entry.episodeId}-${Date.now()}`});
});

playbackRouter.post('/playback/progress',(req:Request,res:Response)=>{
  const parsed=progressSchema.safeParse(req.body);if(!parsed.success){res.status(400).json({error:'Dados de progresso inválidos.'});return;}
  const key=`${parsed.data.animeId}:${parsed.data.episodeId}`;const record:PlaybackProgressRecord={...parsed.data,updatedAt:new Date().toISOString()};sessionProgress.set(key,record);res.json({ok:true,progress:record});
});
