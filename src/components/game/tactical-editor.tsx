import { useMemo,useRef,useState } from "react";
import { ArrowLeftRight,Grip,Users } from "lucide-react";
import "./tactical-editor.css";
export type TacticalPlayer={id:string;name:string;pos?:string;rating:number;number?:number;stamina?:number;energy?:number;injured?:boolean};
type Point={x:number;y:number};
type Props={title?:string;players:TacticalPlayer[];bench?:TacticalPlayer[];positions?:Record<string,Point>;editable?:boolean;onMove?:(id:string,p:Point)=>void;onSwap?:(a:string,b:string)=>void;onSubstitute?:(outId:string,inId:string)=>void;onSelect?:(p:TacticalPlayer)=>void};
const initial:Point[]=[{x:8,y:50},{x:25,y:16},{x:22,y:38},{x:22,y:62},{x:25,y:84},{x:43,y:28},{x:40,y:50},{x:43,y:72},{x:69,y:18},{x:74,y:50},{x:69,y:82}];
export function TacticalEditor({title="ESCALAÇÃO TITULAR",players,bench=[],positions={},editable=true,onMove,onSwap,onSubstitute,onSelect}:Props){
 const field=useRef<HTMLDivElement>(null);
 const gesture=useRef<{id:string;startX:number;startY:number;point:Point;moved:boolean}|null>(null);
 const suppress=useRef(false);
 const [drag,setDrag]=useState<{id:string;point:Point}|null>(null);
 const [reserve,setReserve]=useState<string|null>(null);
 const [selected,setSelected]=useState<string|null>(null);
 const points=useMemo(()=>Object.fromEntries(players.map((p,i)=>[p.id,positions[p.id]??initial[i]??{x:50,y:50}])),[players,positions]);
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
   const target=players.filter(p=>p.id!==g.id).find(p=>{const pos=points[p.id];return pos&&Math.hypot((pos.x-point.x)*r.width/100,(pos.y-point.y)*r.height/100)<22;});
   if(target&&onSwap)onSwap(g.id,target.id);else onMove?.(g.id,point);
   setSelected(null);
  }
  cancel();
 }
 return <section className="tactical-editor wc-tactics"><header className="te-header"><div><span className="te-kicker">QUADRO TÁTICO</span><h3>{title}</h3></div><span className="te-count">{players.length}/11</span></header>
 <div className="te-field-wrap"><div ref={field} className="te-field" onPointerMove={e=>{const g=gesture.current;if(!g)return;if(Math.hypot(e.clientX-g.startX,e.clientY-g.startY)>7)g.moved=true;if(g.moved)setDrag({id:g.id,point:pointFrom(e.clientX,e.clientY)});}} onPointerUp={finish} onPointerCancel={cancel}>
 <div className="te-lines"><i className="te-midline"/><i className="te-circle"/><i className="te-box te-box-left"/><i className="te-box te-box-right"/><i className="te-goal te-goal-left"/><i className="te-goal te-goal-right"/></div>
 {players.map((p,i)=>{const point=drag?.id===p.id?drag.point:points[p.id]??{x:50,y:50};return <button type="button" key={p.id} className={"te-player"+(drag?.id===p.id?" is-dragging":"")+(selected===p.id?" is-target":"")} style={{left:point.x+"%",top:point.y+"%"}} data-player-id={p.id} aria-pressed={selected===p.id} aria-label={p.name+" · "+(p.pos??"Jogador")} onPointerDown={e=>{suppress.current=false;if(!editable)return;e.currentTarget.setPointerCapture?.(e.pointerId);gesture.current={id:p.id,startX:e.clientX,startY:e.clientY,point,moved:false};}} onClick={()=>{if(suppress.current){suppress.current=false;return;}choose(p);}}><span className="te-shirt">{p.number??i+1}</span><b>{p.name.split(" ").at(-1)}</b><small>{p.pos??"—"} · {p.rating}</small><i className="te-energy"><i style={{width:Math.max(0,Math.min(100,p.energy??100))+"%"}}/></i>{p.injured&&<em className="te-injured">LESÃO</em>}</button>})}
 <span className="te-field-label">CCW</span></div></div>
 {editable&&<aside className="te-bench"><div className="te-bench-head"><div><Users size={15}/><b>RESERVAS</b></div><span>{bench.length}</span></div>{(reserve||selected)&&<div className="te-sub-hint">{reserve?"Toque no titular que vai sair.":"Toque em outro titular para trocar."}<button onClick={()=>{setReserve(null);setSelected(null);}}>Cancelar</button></div>}<div className="te-bench-list">{bench.map(p=><button type="button" key={p.id} disabled={p.injured} className={"te-reserve"+(reserve===p.id?" active":"")} onClick={()=>{if(selected){onSubstitute?.(selected,p.id);setSelected(null);setReserve(null);}else setReserve(reserve===p.id?null:p.id);}}><span className="te-reserve-num">{p.rating}</span><span className="te-reserve-info"><b>{p.name}</b><small>{p.pos??"—"} · {Math.round(p.energy??100)}% energia</small><i className="te-reserve-energy"><i style={{width:Math.max(0,Math.min(100,p.energy??100))+"%"}}/></i></span><ArrowLeftRight size={14}/></button>)}</div></aside>}
 <div className="te-tip"><Grip size={13}/> Arraste para mover · toque em dois titulares para trocar · escolha titular e reserva para substituir.</div></section>;
}
