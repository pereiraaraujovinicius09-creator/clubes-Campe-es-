import {ArrowRight,Plus,Play,Settings,Target,Shield} from "lucide-react";
import {AetherMark} from "@/components/ui/aether-brand";
import "./studio.css";
import "./matchday-departments.css";
import "@/components/tactical-console/full-console.css";
type Slot={id:string;clubName:string;manager:string;season:string|number};
export function StudioLauncher({slots,activeId,onOpen,onCreate,onSettings,onChallenges}:{slots:Slot[];activeId?:string;onOpen:(id?:string)=>void;onCreate:()=>void;onSettings:()=>void;onChallenges:()=>void}){
 const active=slots.find(s=>s.id===activeId)??slots[0];
 return <section className="as-launch md26-launch elite-launch" data-studio="launcher">
  <header className="elite-launch-head"><AetherMark size={32}/><div><small>CLUB CHAMPIONS WORLD</small><h1>Minhas carreiras</h1></div><span>{slots.length} {slots.length===1?"carreira":"carreiras"}</span></header>
  <div className="elite-slot-grid">
   {slots.map((slot,i)=><button key={slot.id} className="as-save md26-save elite-slot" onClick={()=>onOpen(slot.id)} data-active={slot.id===active?.id}><span>{String(i+1).padStart(2,"0")}</span><div><b>{slot.clubName}</b><small>{slot.manager} · Temporada {slot.season}</small></div><Shield size={24}/><footer>{slot.id===active?.id?"Continuar carreira":"Abrir carreira"}<ArrowRight size={17}/></footer></button>)}
   <button className="elite-new-slot" onClick={onCreate}><Plus size={28}/><b>Nova carreira</b><small>Escolha o clube e comece sua história</small></button>
  </div>
  <footer className="elite-launch-footer"><button onClick={()=>onOpen()}><Play size={17}/>{active?"Continuar":"Começar carreira"}</button><button onClick={onChallenges}><Target size={17}/> Desafios</button><button onClick={onSettings}><Settings size={17}/> Ajustes</button></footer>
 </section>;
}
