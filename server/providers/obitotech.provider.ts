import type { AnimeTitle, MediaStatus } from '../../src/types/kairo';
import { sanitizeDescriptionToParagraphs, sanitizeSafeUrl } from '../../src/lib/sanitize';
import { PROVIDER_CONFIG } from '../config/providers';
import { SimpleCircuitBreaker } from '../cache/circuitBreaker';
const OBITOTECH_BASE=PROVIDER_CONFIG.obitotech.baseUrl;
const obitoCircuit=new SimpleCircuitBreaker(PROVIDER_CONFIG.obitotech.circuitBreakerThreshold,PROVIDER_CONFIG.obitotech.circuitBreakerCooldownMs);
interface ObitoAnimeRaw {title?:string;english?:string;image?:string;score?:number;episodes?:number;status?:string;genres?:string[];synopsis?:string;}
function normalizeObitoAnime(raw:ObitoAnimeRaw,idx:number):AnimeTitle|null {
 const titleRomaji=raw.title?.trim()||raw.english?.trim(); if(!titleRomaji)return null;
 const desc=sanitizeDescriptionToParagraphs(raw.synopsis);
 const score100=typeof raw.score==='number'&&Number.isFinite(raw.score)?(raw.score<=10?Math.round(raw.score*10):Math.round(raw.score)):null;
 const idMatch=raw.image?.match(/bx(\d+)-/); const anilistId=idMatch?Number.parseInt(idMatch[1],10):900_000+idx;
 return {id:anilistId,uid:`ANILIST:ANIME:${anilistId}`,mediaType:'ANIME',subtype:'TV',titleRomaji,titleEnglish:raw.english?.trim()||null,titleNative:null,alternativeTitles:[],description:desc.length>0?desc.join('\n\n'):null,coverImage:sanitizeSafeUrl(raw.image??null),bannerImage:null,accentColor:null,genres:Array.isArray(raw.genres)?raw.genres.filter(Boolean):[],tags:[],status:(raw.status??null) as MediaStatus|null,format:'TV',countryOfOrigin:'JP',season:null,seasonYear:null,startDate:null,endDate:null,averageScore:score100,meanScore:score100,popularity:null,favourites:null,sourceProvider:'OMEGATECH',externalIds:{anilist:idMatch?anilistId:null},externalLinks:[],lastSyncedAt:new Date().toISOString(),episodesTotal:typeof raw.episodes==='number'?raw.episodes:null,durationMinutes:null,studios:[]};
}
async function fetchObitoJson<T>(pathWithQuery:string):Promise<T> {
 if(obitoCircuit.isOpen())throw new Error('ObitoTech temporariamente em cooldown.');
 const controller=new AbortController();const timer=setTimeout(()=>controller.abort(),PROVIDER_CONFIG.obitotech.timeoutMs);
 try {const res=await fetch(`${OBITOTECH_BASE}${pathWithQuery}`,{method:'GET',headers:{Accept:'application/json','User-Agent':'KAIRO-Catalog/2.0'},signal:controller.signal});if(!res.ok){obitoCircuit.recordFailure(`HTTP ${res.status}`);throw new Error(`ObitoTech respondeu HTTP ${res.status}`);}const data=await res.json() as T;obitoCircuit.recordSuccess();return data;}
 catch(err){obitoCircuit.recordFailure(err instanceof Error?err.message:'erro desconhecido');throw err;}finally{clearTimeout(timer);}
}
export async function searchObitoTechAnime(query:string):Promise<AnimeTitle[]> {const payload=await fetchObitoJson<{status?:boolean;result?:ObitoAnimeRaw[]}>(`/anime/info/search?q=${encodeURIComponent(query)}`);if(!payload.status||!Array.isArray(payload.result))return[];return payload.result.map((item,idx)=>normalizeObitoAnime(item,idx)).filter((i):i is AnimeTitle=>i!==null);}
export async function getObitoTechRandomAnime():Promise<AnimeTitle|null> {const payload=await fetchObitoJson<{status?:boolean;result?:ObitoAnimeRaw}>('/anime/info/random');if(!payload.status||!payload.result)return null;return normalizeObitoAnime(payload.result,Math.floor(Math.random()*9999));}
export const OBITOTECH_AUDIT_STATUS={enabled:true,host:OBITOTECH_BASE,authRequired:false,auditedAt:'2026-12-29',verifiedEndpoints:['GET /anime/info/search','GET /anime/info/random'],excludedEndpoints:['/anime/waifu','/anime/neko','/anime/random','/anime/wallpapers'],reason:'Somente endpoints de metadados estruturados integrados como contingência/surpresa.',circuit:()=>obitoCircuit.snapshot()} as const;
