import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,ChevronDown,Info,Lock,Play,ShieldCheck} from 'lucide-react';
import {catalogApi,playbackApi} from '../../lib/api-client';
import type {DemoAnimeSummary,EpisodeItem,PlaybackProgressRecord,PlaybackSourcesResponse,ProviderAudit,SeasonItem} from '../../types/player';
import type {AppRoute} from '../../hooks/useHashRoute';
import {getPreferredTitle} from '../../lib/formatters';
import {getAnimeLocalPlaybackMap,mergePlaybackProgress,saveLocalPlaybackProgress} from '../../lib/playback-storage';
import {fetchAnimeCloudPlaybackProgress,saveCloudPlaybackProgress} from '../../lib/cloud-sync';
import {KairoPlayer} from '../../components/player/KairoPlayer';
import {PlayerSourceGrid} from '../../components/player/PlayerSourceGrid';
import {EpisodeSidebar} from '../../components/player/EpisodeSidebar';

interface Props{animeId:string;episodeId?:string;onNavigate:(route:AppRoute)=>void;cloudUserId?:string|null;}
function seasonFromEpisode(id?:string){const m=id?.match(/-s(\d+)e\d+$/i);return m?Math.max(1,Number(m[1])||1):1;}
const statusLabel:Record<string,string>={active:'Ativo',pending_review:'Pendente de revisão',disabled:'Desativado',error:'Erro'};
export function WatchPage({animeId,episodeId,onNavigate,cloudUserId=null}:Props){
 const [title,setTitle]=useState(''),[poster,setPoster]=useState<string|null>(null),[demo,setDemo]=useState<DemoAnimeSummary|null>(null);
 const [seasons,setSeasons]=useState<SeasonItem[]>([]),[season,setSeason]=useState(()=>seasonFromEpisode(episodeId)),[episodes,setEpisodes]=useState<EpisodeItem[]>([]);
 const [activeEpisodeId,setActiveEpisodeId]=useState(episodeId??''),[sources,setSources]=useState<PlaybackSourcesResponse|null>(null),[audits,setAudits]=useState<ProviderAudit[]>([]);
 const [progress,setProgress]=useState<Record<string,PlaybackProgressRecord>>(()=>getAnimeLocalPlaybackMap(animeId));
 const [loading,setLoading]=useState(true),[episodeLoading,setEpisodeLoading]=useState(false),[sourceLoading,setSourceLoading]=useState(false),[error,setError]=useState(''),[cinema,setCinema]=useState(false),[auditOpen,setAuditOpen]=useState(false);
 const lastCloud=useRef(0),pendingSeason=useRef<number|null>(null);
 useEffect(()=>{setSeason(seasonFromEpisode(episodeId));setActiveEpisodeId(episodeId??'');},[animeId,episodeId]);
 useEffect(()=>{const c=new AbortController();setLoading(true);setError('');setProgress(getAnimeLocalPlaybackMap(animeId));pendingSeason.current=null;
  (async()=>{try{const [s,a]=await Promise.all([playbackApi.getSeasons(animeId,c.signal),playbackApi.getProvidersAudit(c.signal)]);if(c.signal.aborted)return;setSeasons(s.seasons);setAudits(a.providers);if(s.demoAnime){setDemo(s.demoAnime);setTitle(s.demoAnime.title);setPoster(s.demoAnime.bannerImage);}else if(/^\d+$/.test(animeId)){setDemo(null);const d=await catalogApi.getTitleDetail('ANIME',Number(animeId),c.signal);if(c.signal.aborted)return;setTitle(getPreferredTitle(d.title));setPoster(d.title.bannerImage??d.title.coverImage);}else setTitle(animeId);
   if(cloudUserId){const remote=await fetchAnimeCloudPlaybackProgress(animeId).catch(()=>({}));if(c.signal.aborted)return;const local=getAnimeLocalPlaybackMap(animeId),merged={...local};for(const [id,record] of Object.entries(remote)){const best=mergePlaybackProgress(local[id],record);if(best){merged[id]=best;saveLocalPlaybackProgress(best);}}setProgress(merged);}
  }catch(e){if(!(e instanceof DOMException&&e.name==='AbortError'))setError(e instanceof Error?e.message:'Não foi possível carregar este anime.');}finally{if(!c.signal.aborted)setLoading(false);}})();return()=>c.abort();},[animeId,cloudUserId]);
 useEffect(()=>{if(loading)return;const c=new AbortController();setEpisodeLoading(true);playbackApi.getEpisodes(animeId,season,c.signal).then(r=>{if(c.signal.aborted)return;setEpisodes(r.episodes);if(r.demoAnime){setDemo(r.demoAnime);setTitle(r.demoAnime.title);setPoster(r.demoAnime.bannerImage);}if(pendingSeason.current===season){pendingSeason.current=null;if(r.episodes[0])onNavigate({name:'watch',animeId,episodeId:r.episodes[0].id});}}).catch(e=>{if(!(e instanceof DOMException&&e.name==='AbortError'))setEpisodes([]);}).finally(()=>{if(!c.signal.aborted)setEpisodeLoading(false);});return()=>c.abort();},[animeId,season,loading,onNavigate]);
 const active=useMemo(()=>episodes.find(e=>e.id===episodeId)??episodes.find(e=>e.id===activeEpisodeId)??episodes[0]??null,[episodes,episodeId,activeEpisodeId]);
 useEffect(()=>{if(active)setActiveEpisodeId(active.id);},[active?.id]);
 useEffect(()=>{if(!active||loading)return;const c=new AbortController();setSourceLoading(true);playbackApi.getPlaybackSources(animeId,active.id,c.signal).then(r=>{if(!c.signal.aborted)setSources(r);}).catch(e=>{if(!(e instanceof DOMException&&e.name==='AbortError'))setSources({animeId,episodeId:active.id,sources:[],trailer:null,officialLinks:[],emptyReason:'Nenhuma fonte autorizada disponível para este episódio.',checkedAt:new Date().toISOString()});}).finally(()=>{if(!c.signal.aborted)setSourceLoading(false);});return()=>c.abort();},[animeId,active?.id,loading]);
 const index=active?episodes.findIndex(e=>e.id===active.id):-1,prev=index>0?episodes[index-1]:null,next=index>=0&&index<episodes.length-1?episodes[index+1]:null;
 const selectEpisode=useCallback((ep:EpisodeItem)=>onNavigate({name:'watch',animeId,episodeId:ep.id}),[animeId,onNavigate]);
 const selectSeason=(value:number)=>{pendingSeason.current=value;setSeason(value);};
 const saveProgress=(record:PlaybackProgressRecord)=>{setProgress(p=>({...p,[record.episodeId]:record}));if(cloudUserId&&(record.completed||Date.now()-lastCloud.current>15000)){lastCloud.current=Date.now();void saveCloudPlaybackProgress(record).catch(()=>{});}};
 if(loading)return <div className="py-16 text-center text-sm text-[#A7A5B8]">Carregando tela de reprodução…</div>;
 if(error)return <div className="py-10 rounded-xl bg-[#191B30] p-6"><p className="text-[#E0707A]">{error}</p><button onClick={()=>onNavigate({name:'home'})} className="mt-4 text-sm text-[#55C8D9]">Voltar ao início</button></div>;
 return <div className={`space-y-5 ${cinema?'max-w-none':''}`}>
  <div className="flex flex-wrap items-center justify-between gap-3"><button type="button" onClick={()=>onNavigate({name:'title',mediaType:'ANIME',id:Number(animeId)})} className="inline-flex items-center gap-2 text-sm text-[#A7A5B8] hover:text-white"><ArrowLeft className="w-4 h-4"/>Voltar ao anime</button><button type="button" onClick={()=>setAuditOpen(v=>!v)} className="text-xs text-[#A7A5B8] hover:text-[#E6E3F0] inline-flex items-center gap-1"><Info className="w-3.5 h-3.5"/>Status das fontes</button></div>
  <header className="flex items-center gap-3"><img src={poster??'/media/kairo-demo-poster.jpg'} alt="" className="w-12 h-16 object-cover rounded-md bg-[#24243B]"/><div className="min-w-0"><h1 className="font-display text-lg sm:text-xl font-bold truncate">{title||'KAIRO Player'}</h1><p className="text-xs text-[#A7A5B8]">{active?active.code+' · '+active.title:'Selecione um episódio'}</p></div></header>
  <div className={`grid gap-5 ${cinema?'grid-cols-1':'grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px]'}`}>
   <div className="space-y-3 min-w-0">
    {active?<KairoPlayer animeId={animeId} episode={active} sources={sources?.sources??[]} poster={poster} cinemaMode={cinema} onToggleCinema={()=>setCinema(v=>!v)} hasPrevEpisode={Boolean(prev)} hasNextEpisode={Boolean(next)} onPrevEpisode={prev?()=>selectEpisode(prev):undefined} onNextEpisode={next?()=>selectEpisode(next):undefined} onProgressSaved={saveProgress} cloudUserId={cloudUserId}/>:<div className="aspect-video rounded-xl bg-[#191B30] flex flex-col items-center justify-center text-center gap-3 p-5"><Lock className="w-7 h-7 text-[#A7A5B8]"/><p className="text-sm text-[#A7A5B8]">{episodeLoading?'Carregando episódios…':'Nenhum episódio foi retornado para esta temporada.'}</p></div>}
    {sourceLoading&&<p className="text-xs text-[#A7A5B8]">Verificando fontes disponíveis…</p>}
    {active&&(!sources?.sources.length)&&<div className="rounded-xl border border-[#E0A85B]/25 bg-[#191B30] p-4"><div className="flex items-center gap-2 text-sm font-semibold text-[#E0A85B]"><Lock className="w-4 h-4"/>Fonte de reprodução não disponível</div><p className="mt-1 text-xs leading-relaxed text-[#A7A5B8]">{sources?.emptyReason??'Nenhum provedor autorizado foi validado para este episódio.'}</p><div className="mt-3 flex flex-wrap gap-2">{sources?.officialLinks.map(l=><a key={l.url} href={l.url} target="_blank" rel="noreferrer" className="text-xs text-[#55C8D9] underline">{l.site}</a>)}</div></div>}
    {auditOpen&&<div className="rounded-xl bg-[#191B30] border border-white/10 p-4 space-y-2"><h2 className="text-sm font-semibold">Auditoria de provedores</h2>{audits.map(a=><div key={a.id} className="flex flex-wrap justify-between gap-2 border-t border-white/5 pt-2 text-xs"><span>{a.displayName}</span><span className={a.playbackStatus==='active'?'text-[#4BB58A]':'text-[#E0A85B]'}>{statusLabel[a.playbackStatus]??a.playbackStatus}</span></div>)}</div>}
    {demo&&<p className="text-[11px] text-[#A7A5B8]">{demo.licenseNote}</p>}
   </div>
   {!cinema&&<EpisodeSidebar seasons={seasons} activeSeason={season} onSelectSeason={selectSeason} episodes={episodes} activeEpisodeId={active?.id??''} progressMap={progress} onSelectEpisode={selectEpisode}/>}
  </div>
  <div className="rounded-xl bg-[#191B30] border border-white/10 p-4"><div className="flex items-center justify-between gap-2"><h2 className="text-sm font-semibold">Fontes de reprodução</h2><span className="text-[11px] text-[#A7A5B8]">5 opções no KAIRO Player</span></div><div className="mt-3"><PlayerSourceGrid sources={sources?.sources??[]}/></div></div>
 </div>;
}
