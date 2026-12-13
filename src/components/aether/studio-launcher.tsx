import {ArrowRight,Plus,Play,Settings,Target,Shield} from "lucide-react";
import {AetherMark} from "@/components/ui/aether-brand";
import stadium from "@/assets/career-stadium.jpg";
import "./studio.css";
type Slot={id:string;clubName:string;manager:string;season:string|number};
export function StudioLauncher({slots,activeId,onOpen,onCreate,onSettings,onChallenges}:{slots:Slot[];activeId?:string;onOpen:(id?:string)=>void;onCreate:()=>void;onSettings:()=>void;onChallenges:()=>void}){
 const active=slots.find(s=>s.id===activeId)??slots[0];
 return <section className="as-launch" data-studio="launcher">
 <div className="as-cover" style={{backgroundImage:"linear-gradient(90deg,#07101eea 0%,#07101e95 55%,#07101e10 100%),url("+stadium+")"}}><div className="as-cover-tag"><AetherMark size={24}/><span>CLUB CHAMPIONS WORLD<br/><b>AETHER STUDIO</b></span></div><div className="as-cover-title"><small>O SEU CLUBE. O SEU CAMINHO.</small><h1>CONQUISTE<br/><em>O MUNDO.</em></h1><p>O futebol começa com a sua decisão.</p></div><div className="as-cover-actions"><button className="as-primary" onClick={()=>onOpen()}><Play size={18}/><span>{active?"Continuar carreira":"Começar carreira"}{active&&<small>{active.clubName} · {active.season}</small>}</span><ArrowRight size={17}/></button><button className="as-secondary" onClick={onCreate}><Plus size={19}/> Nova carreira</button></div></div>
 <aside className="as-garage"><header><small>ARQUIVOS DE CARREIRA</small><strong>{String(slots.length).padStart(2,"0")}</strong></header><div className="as-saves">{slots.length?slots.map((slot,i)=><button key={slot.id} className="as-save" onClick={()=>onOpen(slot.id)} data-active={slot.id===active?.id}><span>{String(i+1).padStart(2,"0")}</span><Shield size={20}/><div><b>{slot.clubName}</b><small>{slot.manager} / {slot.season}</small></div><ArrowRight size={16}/></button>):<p>Seu primeiro clube está esperando por você.</p>}</div><div className="as-garage-tools"><button onClick={onChallenges}><Target size={20}/> Desafios</button><button onClick={onSettings}><Settings size={20}/> Ajustes</button></div></aside>
 </section>;
}
