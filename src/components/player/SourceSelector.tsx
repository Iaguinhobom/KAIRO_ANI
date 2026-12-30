import { Layers } from 'lucide-react';
import type { PlaybackSource } from '../../types/player';
import { PlayerSourceGrid } from './PlayerSourceGrid';
interface Props{sources:PlaybackSource[];activeSourceId:string;onSelect:(source:PlaybackSource)=>void;onClose:()=>void;}
export function SourceSelector({sources,activeSourceId,onSelect,onClose}:Props){if(sources.length<=1)return null;return <div role="dialog" aria-label="Selecionar player para este episódio" className="w-[min(34rem,calc(100vw-1.5rem))] rounded-xl border border-[rgba(220,220,255,0.16)] bg-[#191B30]/98 p-2.5 shadow-2xl backdrop-blur-md"><div className="mb-2 flex items-center gap-2 px-1 text-xs font-semibold uppercase tracking-wider text-[#A7A5B8]"><Layers className="h-3.5 w-3.5 text-[#55C8D9]" aria-hidden="true"/><span>Players deste episódio</span></div><PlayerSourceGrid sources={sources} activeSourceId={activeSourceId} compact onSelect={source=>{onSelect(source);onClose();}}/></div>;}
