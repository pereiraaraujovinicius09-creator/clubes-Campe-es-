import {ArrowRight,Plus,Play,Settings,Target,Shield} from "lucide-react";
import {AetherMark} from "@/components/ui/aether-brand";
import {Crest} from "@/components/game/onboarding";
import {clubById} from "@/lib/game/clubs";
import "./sharingan-launcher.css";
type Slot={id:string;clubName:string;manager:string;season:string|number;clubId?:string;division?:string;updatedAt?:string};
export function StudioLauncher({slots,activeId,onOpen,onCreate,onSettings,onChallenges}:{slots:Slot[];activeId?:string;onOpen:(id?:string)=>void;onCreate:()=>void;onSettings:()=>void;onChallenges:()=>void}){
 const active=slots.find(s=>s.id===activeId)??slots[0];
 function crest(slot:Slot,size:number){if(slot.clubId){try{return <Crest club={clubById(slot.clubId)} size={size}/>;}catch{}}return <Shield size={size} aria-hidden="true"/>;}
 return <section className="sg-launcher" data-elite="launcher" data-studio="launcher" data-sharingan-screen="launcher">
 <header className="sg-launch-top"><div><small>SEU FUTEBOL. SEU LEGADO.</small><h1>Central do jogo</h1></div><span className="sg-launch-edition"><AetherMark size={23}/> SHARINGAN</span></header>
 <div className="sg-launch-body"><article className="sg-active"><div className="sg-active-kicker"><span>{active?"CARREIRA ATIVA":"NOVA JORNADA"}</span><span>01 / COMANDO</span></div>
 <div className="sg-active-identity"><div className="sg-active-crest">{active?crest(active,64):<AetherMark size={64}/>}</div><div><h2>{active?active.clubName:"Seu próximo capítulo"}</h2><p>{active?active.manager:"Técnico, presidente ou ambos."}</p></div></div>
 <div className="sg-active-metrics"><div><small>TEMPORADA</small><strong>{active?.season??"—"}</strong></div><div><small>DIVISÃO</small><strong>{active?.division?("Série "+active.division):"—"}</strong></div></div>
 <button className="sg-action sg-action-primary" onClick={()=>active?onOpen(active.id):onCreate()}>{active?<Play size={18}/>:<Plus size={18}/>}<span>{active?"Continuar carreira":"Começar carreira"}</span><ArrowRight size={17}/></button></article>
 <section className="sg-saves"><header><div><small>ARQUIVO</small><h2>Minhas carreiras</h2></div><span>{slots.length}</span></header>
 <div className="sg-save-scroll">{slots.map((slot,i)=><button key={slot.id} className="sg-save-row" aria-current={slot.id===active?.id?"true":undefined} aria-label={String(i+1).padStart(2,"0")+" "+slot.clubName+" · "+slot.manager+" · Temporada "+slot.season} onClick={()=>onOpen(slot.id)}><span className="sg-save-index">{String(i+1).padStart(2,"0")}</span>{crest(slot,32)}<span className="sg-save-label"><b>{slot.clubName}</b><small>{slot.manager} · Temporada {slot.season}</small></span><ArrowRight size={15}/></button>)}{!slots.length&&<div className="sg-empty"><Shield size={26}/><p>Nenhuma carreira salva.</p><small>Comece uma nova história.</small></div>}</div>
 <button className="sg-action" onClick={onCreate}><Plus size={17}/><span>Nova carreira</span><ArrowRight size={15}/></button></section></div>
 <footer className="sg-launch-bottom"><button className="sg-action" onClick={onChallenges}><Target size={17}/><span>Desafios diários</span></button><button className="sg-action" onClick={onSettings}><Settings size={17}/><span>Configurações</span></button></footer>
 </section>;
}
