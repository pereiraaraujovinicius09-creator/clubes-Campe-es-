import {ArrowRight,Plus,Play,Settings,Target,Shield,CalendarDays} from "lucide-react";
import {AetherMark} from "@/components/ui/aether-brand";
import {Crest} from "@/components/game/onboarding";
import {clubById} from "@/lib/game/clubs";
import "@/components/ui/elite.css";
type Slot={id:string;clubName:string;manager:string;season:string|number;clubId?:string;division?:string;updatedAt?:string};
export function StudioLauncher({slots,activeId,onOpen,onCreate,onSettings,onChallenges}:{slots:Slot[];activeId?:string;onOpen:(id?:string)=>void;onCreate:()=>void;onSettings:()=>void;onChallenges:()=>void}){
 const active=slots.find(s=>s.id===activeId)??slots[0];
 function crest(slot:Slot){if(slot.clubId){try{return <Crest club={clubById(slot.clubId)} size={42}/>;}catch{}}return <Shield size={35} aria-hidden="true"/>;}
 return <section className="elite-launch" data-elite="launcher" data-studio="launcher">
 <aside className="elite-feature"><div className="elite-brandline"><AetherMark size={30}/><span>CLUB CHAMPIONS <small className="sharingan-signature">SHARINGAN</small></span></div><div className="elite-feature-copy"><small>SEU CLUBE. SUAS DECISÕES.</small><h1>{active?"Sua história continua.":"O futebol começa com você."}</h1><p>{active?active.clubName+" · Temporada "+active.season:"Escolha um clube, monte sua equipe e construa seu legado."}</p></div><button className="elite-primary" onClick={()=>active?onOpen():onCreate()}>{active?<Play size={20}/>:<Plus size={20}/>}<span>{active?"Continuar":"Começar carreira"}</span><ArrowRight size={18}/></button><div className="elite-feature-tools"><button onClick={onChallenges}><Target size={18}/> Desafios</button><button onClick={onSettings}><Settings size={18}/> Ajustes</button></div></aside>
 <section className="elite-library"><header><div><small>SEUS SALVAMENTOS</small><h2>Minhas carreiras</h2></div><span>{slots.length} {slots.length===1?"carreira":"carreiras"}</span></header><div className="elite-slot-scroll">{slots.map((slot,i)=><button key={slot.id} className="elite-slot" data-active={slot.id===active?.id} aria-label={String(i+1).padStart(2,"0")+" "+slot.clubName+" · "+slot.manager+" · Temporada "+slot.season} onClick={()=>onOpen(slot.id)}><span className="elite-slot-number">{String(i+1).padStart(2,"0")}</span>{crest(slot)}<span className="elite-slot-copy"><b>{slot.clubName}</b><small>{slot.manager} · Temporada {slot.season}</small>{slot.division&&<small>Série {slot.division}</small>}</span><ArrowRight size={18}/></button>)}{!slots.length&&<div className="elite-empty"><Shield size={27}/><p>Nenhuma carreira salva. Comece uma nova história.</p></div>}</div><button className="elite-secondary" onClick={onCreate}><Plus size={19}/> Nova carreira <ArrowRight size={17}/></button></section>
 </section>;
}
