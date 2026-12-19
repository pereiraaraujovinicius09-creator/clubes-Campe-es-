import { useMemo,useRef,useState } from "react";
import { ArrowLeftRight,Grip,Users } from "lucide-react";
import {formationSlots,roleFit,type Role} from "@/lib/game/player-positions";
import type {CareerV2,Pos} from "@/lib/game/career";
import "./tactical-editor.css";
import "@/components/aether/studio.css";
export type TacticalPlayer={id:string;name:string;pos?:string;role?:Role;secondaryRoles?:Role[];positionUnknown?:boolean;rating:number;number?:number;stamina?:number;energy?:number;injured?:boolean};
type Point={x:number;y:number};
type Props={metric?:"energy"|"rating";title?:string;formation?:CareerV2["formation"];players:TacticalPlayer[];bench?:TacticalPlayer[];positions?:Record<string,Point>;editable?:boolean;onMove?:(id:string,p:Point)=>void;onSwap?:(a:string,b:string)=>void;onSubstitute?:(outId:string,inId:string)=>void;onSelect?:(p:TacticalPlayer)=>void};
const initial:Point[]=[{x:8,y:50},{x:25,y:16},{x:22,y:38},{x:22,y:62},{x:25,y:84},{x:43,y:28},{x:40,y:50},{x:43,y:72},{x:69,y:18},{x:74,y:50},{x:69,y:82}];
export function TacticalEditor({metric="rating",title="ESCALAÇÃO TITULAR",formation,players,bench=[],positions={},editable=true,onMove,onSwap,onSubstitute,onSelect}:Props){
 const field=useRef<HTMLDivElement>(null);
 const gesture=useRef<{id:string;startX:number;startY:number;point:Point;moved:boolean}|null>(null);
 const suppress=useRef(false);
 const [drag,setDrag]=useState<{id:string;point:Point}|null>(null);
 const [reserve,setReserve]=useState<string|null>(null);
 const [selected,setSelected]=useState<string|null>(null);
 const starter=players.find(p=>p.id===selected);
 const candidates=starter?.pos?[...bench].sort((a,b)=>Number(!!a.injured)-Number(!!b.injured)||Number(b.pos===starter.pos)-Number(a.pos===starter.pos)):bench;
 const slots=formation?formationSlots(formation):undefined;
 const points=useMemo(()=>Object.fromEntries(players.map((p,i)=>[p.id,slots?.[i]?.point??positions[p.id]??initial[i]??{x:50,y:50}])),[players,positions,formation]);
 const pointFrom=(x:number,y:number):Point=>{const r=field.current?.getBoundingClientRect();return r?{x:Math.max(3,Math.min(97,(x-r.left)/Math.max(1,r.width)*100)),y:Math.max(5,Math.min(95,(y-r.top)/Math.max(1,r.height)*100))}:{x:50,y:50};};
 function cancel(){gesture.current=null;setDrag(null);}
 function choose(p:TacticalPlayer){
  if(!editable){onSelect?.(p);return;}
  if(reserve){onSubstitute?.(p.id,reserve);setReserve(null);setSelected(null);return;}
  if(selected&&selected!==p.id){onSwap?.(selected,p.id);setSelected(null);return;}
  setSelected(selected===p.id?null:p.id);onSelect?.(p);
 }
 function finish(e:React.PointerEvent){
  const g=gesture.current;if(!g)return;
  if(g.moved){
   suppress.current=true;
   const r=field.current!.getBoundingClientRect(),point=pointFrom(e.clientX,e.clientY);
   const target=players.filter(p=>p.id!==g.id).map(p=>({p,d:Math.hypot((points[p.id]!.x-point.x)*r.width/100,(points[p.id]!.y-point.y)*r.height/100)})).sort((a,b)=>a.d-b.d)[0];
   if(target&&target.d<Math.max(24,r.width*.045)&&onSwap)onSwap(g.id,target.p.id);
   // An empty-field drop is cancelled, never moves a formation anchor.
   setSelected(null);
  }
  cancel();
 }
 return <section className="tactical-editor wc-tactics as-lineup" data-studio="lineup" data-metric={metric}><header className="te-header"><div><span className="te-kicker">PLANO DE JOGO</span><h3>{title}</h3></div><span className="te-count">{players.length}/11</span></header>
 <div className="te-field-wrap"><div ref={field} className="te-field" onPointerMove={e=>{const g=gesture.current;if(!g)return;if(Math.hypot(e.clientX-g.startX,e.clientY-g.startY)>7)g.moved=true;if(g.moved)setDrag({id:g.id,point:pointFrom(e.clientX,e.clientY)});}} onPointerUp={finish} onPointerCancel={cancel}>
 <svg className="as-lineup-lines" aria-hidden="true" viewBox="0 0 1000 620" preserveAspectRatio="none"><defs><pattern id="as-grid-lines" width="100" height="62" patternUnits="userSpaceOnUse"><path d="M100 0H0V62" stroke="#77c1d2" strokeOpacity=".14" fill="none"/></pattern></defs><rect width="1000" height="620" fill="url(#as-grid-lines)"/><g stroke="#b3e4ed" strokeWidth="2" fill="none"><rect x="24" y="24" width="952" height="572"/><path d="M500 24V596M24 152H170V468H24M976 152H830V468H976M24 239H78V381H24M976 239H922V381H976"/><circle cx="500" cy="310" r="84"/><path d="M170 251Q222 310 170 369M830 251Q778 310 830 369"/></g><g fill="#b3e4ed"><circle cx="500" cy="310" r="4"/><circle cx="126" cy="310" r="4"/><circle cx="874" cy="310" r="4"/></g></svg>
 {players.map((p,i)=>{const point=points[p.id]??{x:50,y:50},slot=slots?.[i],wrong=slot&&p.pos&&!p.positionUnknown&&roleFit({pos:p.pos as Pos,...(p.role?{role:p.role}:{}),secondaryRoles:p.secondaryRoles??[]},slot)>=10;return <button type="button" key={p.id} className={"te-player"+(drag?.id===p.id?" is-dragging":"")+(selected===p.id?" is-target":"")} style={{left:point.x+"%",top:point.y+"%"}} data-player-id={p.id} data-mismatch={!!wrong} aria-pressed={selected===p.id} aria-label={p.name+" · "+(p.pos??"Jogador")} onPointerDown={e=>{suppress.current=false;if(!editable)return;e.currentTarget.setPointerCapture?.(e.pointerId);gesture.current={id:p.id,startX:e.clientX,startY:e.clientY,point,moved:false};}} onClick={()=>{if(suppress.current){suppress.current=false;return;}choose(p);}}><span className="as-lineup-marker"><strong data-tired={metric==="energy"&&(p.energy??100)<65}>{metric==="energy"?Math.round(p.energy??100)+"%":p.rating}</strong><small>{p.positionUnknown?"?":p.role??p.pos??"—"}</small></span><b>{p.name.split(" ").at(-1)}</b>{wrong&&<em className="te-mismatch">EM {slot?.role}</em>}{p.positionUnknown&&<em className="te-mismatch">POS. NÃO INFORMADA</em>}<i className="te-energy"><i style={{width:Math.max(0,Math.min(100,p.energy??100))+"%"}}/></i>{p.injured&&<em className="te-injured">LESÃO</em>}</button>})}
 {drag&&<div className="te-drag-ghost" style={{left:drag.point.x+"%",top:drag.point.y+"%"}}>↔</div>}<span className="te-field-label">BLUE ECLIPSE</span></div></div>
 {editable&&<aside className="te-bench"><div className="te-bench-head"><div><Users size={15}/><b>RESERVAS</b></div><span>{bench.length}</span></div>{(reserve||selected)&&<div className="te-sub-hint">{reserve?"Toque no titular que vai sair.":"Escolha outro titular ou um reserva."}<button onClick={()=>{setReserve(null);setSelected(null);}}>Cancelar</button></div>}<div className="te-bench-list" key={selected??"all"}>{candidates.map(p=><button type="button" key={p.id} disabled={p.injured} data-fit={!!starter?.pos&&starter.pos===p.pos&&!p.injured} className={"te-reserve"+(reserve===p.id?" active":"")} onClick={()=>{if(selected){onSubstitute?.(selected,p.id);setSelected(null);setReserve(null);}else setReserve(reserve===p.id?null:p.id);}}><span className="te-reserve-num as-lineup-reserve-rating">{metric==="energy"?Math.round(p.energy??100)+"%":p.rating}</span><span className="te-reserve-info"><b>{p.name}</b><small>{p.positionUnknown?"Posição não informada":p.role??p.pos??"—"} · {Math.round(p.energy??100)}% energia</small><i className="te-reserve-energy"><i style={{width:Math.max(0,Math.min(100,p.energy??100))+"%"}}/></i></span><ArrowLeftRight size={14}/></button>)}</div></aside>}
 <div className="te-tip"><Grip size={13}/> Arraste sobre outro atleta para trocar · solte no vazio para cancelar · toque em titular e reserva para substituir.</div></section>;
}
