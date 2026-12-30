import { Router, type Request, type Response } from 'express';
import { catalogCache } from '../cache/memoryCache';
import { PROVIDER_CONFIG, OFFICIAL_WATCH_READ_HOSTS } from '../config/providers';
import { fetchAniListDetail, fetchAniListHome, fetchAniListSchedule, getAniListRateLimitSnapshot, searchAniListCatalog } from '../providers/anilist.provider';
import { fallbackAnimeDetailOmegaTech, fallbackSearchOmegaTech, fetchOmegaMangaDiscovery, fetchOmegaWeeklyCharts, getOmegaTechStatus } from '../providers/omegatech.provider';
import { OBITOTECH_AUDIT_STATUS, getObitoTechRandomAnime, searchObitoTechAnime } from '../providers/obitotech.provider';
import { catalogSearchQuerySchema, rankingsQuerySchema, scheduleQuerySchema, titleParamsSchema } from '../validation/schemas';
import { getCurrentSeasonAndYear } from '../../src/lib/formatters';
import { sanitizeSafeUrl } from '../../src/lib/sanitize';
import type { HomeResponse } from '../../src/types/kairo';

export const catalogRouter = Router();

catalogRouter.get('/health', (_req:Request,res:Response)=>res.json({ok:true,providers:{anilist:{active:true,rateLimit:getAniListRateLimitSnapshot()},omegatech:getOmegaTechStatus(),obitotech:{enabled:OBITOTECH_AUDIT_STATUS.enabled,host:OBITOTECH_AUDIT_STATUS.host,authRequired:OBITOTECH_AUDIT_STATUS.authRequired,verifiedEndpoints:OBITOTECH_AUDIT_STATUS.verifiedEndpoints,circuit:OBITOTECH_AUDIT_STATUS.circuit()}},playbackPolicy:{allowArbitraryEmbeds:false,officialHostsCount:OFFICIAL_WATCH_READ_HOSTS.length},cache:catalogCache.stats(),timestamp:new Date().toISOString()}));

catalogRouter.get('/home',async(_req:Request,res:Response)=>{
 const cacheKey='home:v2';try{const data=await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.home,fetchAniListHome);res.json(data);return;}
 catch(err){const stale=catalogCache.getStale<HomeResponse>(cacheKey);if(stale){res.json({...stale,fallbackUsed:true});return;}
  try{const [anime,manga]=await Promise.all([fallbackSearchOmegaTech('ANIME',''),fallbackSearchOmegaTech('MANGA','berserk')]);const animeItems=anime.items.filter(i=>i.mediaType==='ANIME');const mangaItems=manga.items.filter(i=>i.mediaType==='MANGA');const {season,year}=getCurrentSeasonAndYear();res.json({hero:animeItems[0]??null,trendingAnime:animeItems.slice(1,9),currentSeason:[],trendingManga:mangaItems.slice(0,8),discoverPicks:[],seasonLabel:{season,year},provider:'OMEGATECH',fallbackUsed:true,fetchedAt:new Date().toISOString()});return;}catch{/* segue para erro controlado */}
  console.error('[catalog/home] failed:',err instanceof Error?err.message:'unknown');res.status(503).json({error:'Não foi possível carregar o catálogo agora. Tente novamente em alguns instantes.'});}
});

catalogRouter.get('/search',async(req:Request,res:Response)=>{
 const parsed=catalogSearchQuerySchema.safeParse(req.query);if(!parsed.success){res.status(400).json({error:'Parâmetros de busca inválidos.'});return;}const input=parsed.data;const cacheKey=`search:${JSON.stringify(input)}`;
 try{const data=await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.search,()=>searchAniListCatalog(input));res.json(data);return;}
 catch(err){const stale=catalogCache.getStale(cacheKey);if(stale){res.json(stale);return;}
  if(input.page===1){try{res.json(await fallbackSearchOmegaTech(input.type,input.q));return;}catch{/* tenta ObitoTech */}
   if(input.type==='ANIME'&&input.q){try{const items=await searchObitoTechAnime(input.q);if(items.length>0){res.json({items,pageInfo:{currentPage:1,hasNextPage:false,lastPage:1,perPage:items.length,total:items.length},provider:'OMEGATECH',fallbackUsed:true,fetchedAt:new Date().toISOString()});return;}}catch{/* segue para erro controlado */}}
  }
  console.error('[catalog/search] failed:',err instanceof Error?err.message:'unknown');res.status(503).json({error:'O catálogo está temporariamente indisponível. Tente novamente em instantes.'});}
});

catalogRouter.get('/manga/extras',async(_req:Request,res:Response)=>{const cacheKey='manga:extras:omega:v1';try{const items=await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.extras,fetchOmegaMangaDiscovery);res.json({items,provider:'OMEGATECH',fetchedAt:new Date().toISOString()});}catch(err){console.error('[catalog/manga/extras] failed:',err instanceof Error?err.message:'unknown');res.json({items:[],provider:'OMEGATECH',fetchedAt:new Date().toISOString()});}});

catalogRouter.get('/rankings/weekly',async(req:Request,res:Response)=>{const raw=String(req.query.category??'anime');const category:'anime'|'characters'|'songs'=raw==='characters'||raw==='songs'?raw:'anime';const cacheKey=`rankings:weekly:${category}`;try{res.json(await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.extras,()=>fetchOmegaWeeklyCharts(category,10)));}catch(err){console.error('[catalog/rankings/weekly] failed:',err instanceof Error?err.message:'unknown');res.status(503).json({error:'O ranking semanal Anitrenz está temporariamente indisponível.'});}});

catalogRouter.get('/rankings',async(req:Request,res:Response)=>{
 const parsed=rankingsQuerySchema.safeParse(req.query);if(!parsed.success){res.status(400).json({error:'Parâmetros de ranking inválidos.'});return;}const {type,category,genre,year,season,page}=parsed.data;const current=getCurrentSeasonAndYear();
 const sort=category==='score'?'SCORE_DESC':category==='trending'?'TRENDING_DESC':'POPULARITY_DESC';const searchInput={type,q:'',genre:category==='genre'?genre:'',year:category==='season'?year??current.year:undefined,season:category==='season'&&type==='ANIME'?season??current.season:undefined,sort:sort as 'SCORE_DESC'|'TRENDING_DESC'|'POPULARITY_DESC',page,perPage:24};const cacheKey=`rankings:${JSON.stringify(searchInput)}`;
 try{res.json(await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.trendingRankings,()=>searchAniListCatalog(searchInput)));}catch(err){const stale=catalogCache.getStale(cacheKey);if(stale){res.json(stale);return;}console.error('[catalog/rankings] failed:',err instanceof Error?err.message:'unknown');res.status(503).json({error:'Não foi possível carregar o ranking agora. Tente novamente em alguns segundos.'});}
});

catalogRouter.get('/surprise',async(req:Request,res:Response)=>{
 const parsed=catalogSearchQuerySchema.safeParse({...req.query,page:1,perPage:24});if(!parsed.success){res.status(400).json({error:'Filtros inválidos para o modo surpresa.'});return;}const input=parsed.data;const cacheKey=`surprise:${JSON.stringify(input)}`;
 try{const data=await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.search,()=>searchAniListCatalog(input));if(data.items.length===0){res.status(404).json({error:'Nenhuma obra encontrada com esses filtros.'});return;}const chosen=data.items[Math.floor(Math.random()*data.items.length)];res.json({item:chosen,poolSize:data.items.length,provider:data.provider});}
 catch(err){if(input.type==='ANIME'){try{const random=await getObitoTechRandomAnime();if(random){res.json({item:random,poolSize:1,provider:'OBITOTECH'});return;}}catch{/* segue */}}console.error('[catalog/surprise] failed:',err instanceof Error?err.message:'unknown');res.status(503).json({error:'Não foi possível sortear uma obra agora.'});}
});

catalogRouter.get('/title/:type/:id',async(req:Request,res:Response)=>{
 const parsed=titleParamsSchema.safeParse(req.params);if(!parsed.success){res.status(400).json({error:'Identificador de obra inválido.'});return;}const {type,id}=parsed.data;const cacheKey=`detail:${type}:${id}`;
 try{const detail=await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.titleDetail,()=>fetchAniListDetail(type,id));if(!detail){res.status(404).json({error:'Obra não encontrada no catálogo.'});return;}res.json(detail);}
 catch(err){const stale=catalogCache.getStale(cacheKey);if(stale){res.json(stale);return;}if(type==='ANIME'){try{const fallback=await fallbackAnimeDetailOmegaTech(id);if(fallback){res.json(fallback);return;}}catch{/* segue */}}console.error('[catalog/title] failed:',err instanceof Error?err.message:'unknown');res.status(503).json({error:'Não foi possível carregar os detalhes desta obra agora.'});}
});

catalogRouter.get('/playback/:type/:id',async(req:Request,res:Response)=>{
 const parsed=titleParamsSchema.safeParse(req.params);if(!parsed.success){res.status(400).json({error:'Identificador de obra inválido.'});return;}const {type,id}=parsed.data;
 try{const detail=await catalogCache.getOrLoad(`detail:${type}:${id}`,PROVIDER_CONFIG.cacheTtlMs.titleDetail,()=>fetchAniListDetail(type,id));if(!detail){res.status(404).json({error:'Obra não encontrada.'});return;}const officialLinks=detail.title.externalLinks.filter(l=>l.type==='STREAMING'&&Boolean(sanitizeSafeUrl(l.url))).map(l=>({site:l.site,url:l.url}));res.json({embedAuthorized:false,reason:'Nenhum player incorporado é exibido sem licença ou autorização explícita de incorporação. Use os links oficiais verificados abaixo.',officialLinks});}
 catch{res.status(503).json({embedAuthorized:false,reason:'Não foi possível verificar fontes oficiais agora.',officialLinks:[]});}
});

catalogRouter.get('/schedule',async(req:Request,res:Response)=>{
 const parsed=scheduleQuerySchema.safeParse(req.query);if(!parsed.success){res.status(400).json({error:'Parâmetros de calendário inválidos.'});return;}const {days,offsetDays}=parsed.data;const nowSec=Math.floor(Date.now()/1000);const bucketSec=Math.floor(nowSec/600)*600;const fromUnix=bucketSec+offsetDays*86400;const toUnix=fromUnix+days*86400;const cacheKey=`schedule:${fromUnix}:${toUnix}`;
 try{const items=await catalogCache.getOrLoad(cacheKey,PROVIDER_CONFIG.cacheTtlMs.schedule,()=>fetchAniListSchedule(fromUnix,toUnix));res.json({items,fromUnix,toUnix,provider:'ANILIST',fetchedAt:new Date().toISOString()});}
 catch(err){const stale=catalogCache.getStale(cacheKey);if(stale){res.json(stale);return;}console.error('[catalog/schedule] failed:',err instanceof Error?err.message:'unknown');res.status(503).json({error:'Não foi possível carregar o calendário de lançamentos agora.'});}
});
