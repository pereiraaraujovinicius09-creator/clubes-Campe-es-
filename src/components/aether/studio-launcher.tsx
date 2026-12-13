import {ArrowRight,Plus,Play,Settings,Target,Shield} from "lucide-react";
import {AetherMark} from "@/components/ui/aether-brand";
import stadium from "@/assets/career-stadium.jpg";
import "./studio.css";
import "./matchday-departments.css";
type Slot={id:string;clubName:string;manager:string;season:string|number};
export function StudioLauncher({slots,activeId,onOpen,onCreate,onSettings,onChallenges}:{slots:Slot[];activeId?:string;onOpen:(id?:string)=>void;onCreate:()=>void;onSettings:()=>void;onChallenges:()=>void}){
 const active=slots.find(s=>s.id===activeId)??slots[0];
 return <section className="as-launch md26-launch" data-studio="launcher">
 <section className="md26-cover" style={{backgroundImage:"linear-gradient(90deg,#080e19 4%,#080e19e0 42%,#080e1940 100%),url("+stadium+")"}}>
 <header><AetherMark size={27}/><span>CLUB CHAMPIONS <small>FOOTBALL MANAGEMENT</small></span><b>26</b></header>
 <div className="md26-cover-copy"><small>MODO CARREIRA</small><h1>O futebol.<br/><em>Suas regras.</em></h1><p>{active?active.clubName+" · Temporada "+active.season:"Escolha seu clube. Construa sua história."}</p></div>
 <div className="md26-cover-actions"><button className="as-primary" onClick={()=>onOpen()}><Play size={19}/><span>{active?"Continuar carreira":"Começar carreira"}</span><ArrowRight size={19}/></button><button className="as-secondary" onClick={onCreate}><Plus size={18}/> Nova carreira</button></div>
 </section><aside className="md26-launch-saves"><header><div><small>MEUS ARQUIVOS</small><h2>Carreiras</h2></div><strong>{String(slots.length).padStart(2,"0")}</strong></header><div className="as-saves">{slots.length?slots.map((slot,i)=><button key={slot.id} className="as-save md26-save" onClick={()=>onOpen(slot.id)} data-active={slot.id===active?.id}><span>{String(i+1).padStart(2,"0")}</span><Shield size={20}/><div><b>{slot.clubName}</b><small>{slot.manager} · {slot.season}</small></div><ArrowRight size={17}/></button>):<p>Seu primeiro clube está esperando por você.</p>}</div><div className="md26-launch-tools"><button onClick={onChallenges}><Target size={19}/> Desafios</button><button onClick={onSettings}><Settings size={19}/> Ajustes</button></div></aside>
 </section>;
}
