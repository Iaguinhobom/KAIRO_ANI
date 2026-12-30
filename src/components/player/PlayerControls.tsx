import {
  Flag, Layers, Maximize, Minimize, Pause, Play, RectangleHorizontal,
  RotateCcw, RotateCw, SkipBack, SkipForward, SlidersHorizontal, Volume2, VolumeX,
} from 'lucide-react';
import { formatSeconds } from '../../lib/playback-storage';

interface PlayerControlsProps {
  visible:boolean; episodeCode:string; episodeTitle:string; sourceLabel?:string;
  isPlaying:boolean; currentTime:number; duration:number; bufferedEnd:number;
  volume:number; isMuted:boolean; isFullscreen:boolean; cinemaMode:boolean; autoNext:boolean;
  hasPrevEpisode:boolean; hasNextEpisode:boolean; hasMultipleSources:boolean;
  onTogglePlay:()=>void; onSeek:(nextSeconds:number)=>void; onSkip:(deltaSeconds:number)=>void;
  onToggleMute:()=>void; onVolumeChange:(nextVolume:number)=>void; onToggleAutoNext:()=>void;
  onToggleCinema:()=>void; onToggleFullscreen:()=>void; onPrevEpisode?:()=>void; onNextEpisode?:()=>void;
  onToggleSettingsMenu:()=>void; onToggleSourceMenu:()=>void; onToggleReport:()=>void;
  settingsOpen:boolean; sourceMenuOpen:boolean;
}
export function PlayerControls(p:PlayerControlsProps){
 const safeDuration=p.duration>0&&Number.isFinite(p.duration)?p.duration:0;
 const played=safeDuration>0?Math.min(100,p.currentTime/safeDuration*100):0;
 const buffered=safeDuration>0?Math.min(100,p.bufferedEnd/safeDuration*100):0;
 return <div className={`absolute inset-0 flex flex-col justify-between pointer-events-none transition-opacity duration-200 ${p.visible?'opacity-100':'opacity-0'}`}>
  <div className="pointer-events-auto px-3 sm:px-5 pt-3 pb-8 flex items-start justify-between gap-3" style={{background:'linear-gradient(180deg, rgba(17,19,35,.88), rgba(17,19,35,.4) 60%, transparent)'}}>
   <div className="min-w-0"><p className="text-[11px] font-mono-nums font-medium text-[#55C8D9] truncate">{p.episodeCode}{p.sourceLabel?` · ${p.sourceLabel}`:''}</p><h2 className="text-xs sm:text-sm font-semibold text-[#E6E3F0] truncate">{p.episodeTitle}</h2></div>
   <button type="button" onClick={p.onToggleReport} aria-label="Reportar problema" className="h-9 px-2.5 rounded-lg bg-[#191B30]/75 hover:bg-[#24243B] border border-white/10 text-xs inline-flex items-center gap-1.5"><Flag className="w-3.5 h-3.5"/> <span className="hidden sm:inline">Reportar</span></button>
  </div>
  <div className="pointer-events-auto px-3 sm:px-5 pb-3 pt-10 space-y-2" style={{background:'linear-gradient(0deg, rgba(17,19,35,.95), rgba(17,19,35,.68) 60%, transparent)'}}>
   <div className="relative h-6 flex items-center group"><div className="w-full h-1.5 rounded-full bg-white/20 overflow-hidden relative group-hover:h-2"><div className="absolute inset-y-0 left-0 bg-white/35" style={{width:`${buffered}%`}}/><div className="absolute inset-y-0 left-0 bg-[#8065D9]" style={{width:`${played}%`}}/></div><input type="range" min={0} max={safeDuration||100} step={.1} value={Math.min(p.currentTime,safeDuration||100)} disabled={!safeDuration} onChange={e=>p.onSeek(Number(e.target.value))} aria-label="Linha do tempo" className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"/><div className="w-3.5 h-3.5 rounded-full bg-[#55C8D9] border-2 border-[#111323] absolute -translate-x-1/2 pointer-events-none" style={{left:`${played}%`}}/></div>
   <div className="flex items-center justify-between gap-1 sm:gap-2">
    <div className="flex items-center gap-0.5 sm:gap-1 min-w-0">
     <button type="button" onClick={p.onTogglePlay} aria-label={p.isPlaying?'Pausar':'Reproduzir'} className="h-10 w-10 rounded-lg hover:bg-white/10 flex items-center justify-center">{p.isPlaying?<Pause/>:<Play className="fill-current"/>}</button>
     <button type="button" onClick={()=>p.onSkip(-10)} aria-label="Voltar 10 segundos" className="h-10 w-10 rounded-lg hover:bg-white/10 hidden sm:flex items-center justify-center"><RotateCcw className="w-4 h-4"/></button>
     <button type="button" onClick={()=>p.onSkip(10)} aria-label="Avançar 10 segundos" className="h-10 w-10 rounded-lg hover:bg-white/10 hidden sm:flex items-center justify-center"><RotateCw className="w-4 h-4"/></button>
     {p.hasPrevEpisode&&p.onPrevEpisode&&<button type="button" onClick={p.onPrevEpisode} aria-label="Episódio anterior" className="h-10 w-10 rounded-lg hover:bg-white/10 hidden md:flex items-center justify-center"><SkipBack className="w-4 h-4"/></button>}
     {p.hasNextEpisode&&p.onNextEpisode&&<button type="button" onClick={p.onNextEpisode} aria-label="Próximo episódio" className="h-10 w-10 rounded-lg hover:bg-white/10 flex items-center justify-center"><SkipForward className="w-4 h-4"/></button>}
     <button type="button" onClick={p.onToggleMute} aria-label={p.isMuted?'Ativar som':'Silenciar'} className="h-10 w-10 rounded-lg hover:bg-white/10 flex items-center justify-center">{p.isMuted||p.volume===0?<VolumeX className="w-4 h-4"/>:<Volume2 className="w-4 h-4"/>}</button>
     <input type="range" min={0} max={1} step={.05} value={p.isMuted?0:p.volume} onChange={e=>p.onVolumeChange(Number(e.target.value))} aria-label="Volume" className="hidden sm:block w-16 accent-[#8065D9]"/>
     <span className="text-[11px] font-mono-nums pl-1 tabular-nums">{formatSeconds(p.currentTime)}<span className="hidden sm:inline text-[#A7A5B8]"> / {formatSeconds(safeDuration)}</span></span>
    </div>
    <div className="flex items-center gap-0.5 shrink-0">
     {p.hasNextEpisode&&<button type="button" onClick={p.onToggleAutoNext} aria-pressed={p.autoNext} className={`h-9 px-2 rounded-lg text-[11px] hidden md:inline-flex ${p.autoNext?'bg-[#8065D9]/35':'hover:bg-white/10'}`}>Auto</button>}
     {p.hasMultipleSources&&<button type="button" onClick={p.onToggleSourceMenu} aria-expanded={p.sourceMenuOpen} aria-label="Trocar player" className="h-10 w-10 rounded-lg hover:bg-white/10 flex items-center justify-center"><Layers className="w-4 h-4"/></button>}
     <button type="button" onClick={p.onToggleSettingsMenu} aria-expanded={p.settingsOpen} aria-label="Legendas e qualidade" className="h-10 w-10 rounded-lg hover:bg-white/10 flex items-center justify-center"><SlidersHorizontal className="w-4 h-4"/></button>
     <button type="button" onClick={p.onToggleCinema} aria-pressed={p.cinemaMode} aria-label="Modo cinema" className={`h-10 w-10 rounded-lg hidden lg:flex items-center justify-center ${p.cinemaMode?'bg-[#8065D9]/35':'hover:bg-white/10'}`}><RectangleHorizontal className="w-4 h-4"/></button>
     <button type="button" onClick={p.onToggleFullscreen} aria-label="Tela cheia" className="h-10 w-10 rounded-lg hover:bg-white/10 flex items-center justify-center">{p.isFullscreen?<Minimize className="w-4 h-4"/>:<Maximize className="w-4 h-4"/>}</button>
    </div>
   </div>
  </div>
 </div>;
}
