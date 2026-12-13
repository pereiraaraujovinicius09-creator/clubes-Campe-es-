import {useState} from "react";
import {Activity,Building2,ArrowLeftRight,Trophy,Briefcase,ChevronRight,Search,X,LayoutGrid,ArrowUpRight} from "lucide-react";
import type {CareerV2} from "@/lib/game/career";
import {MECHANIC_GROUPS,mechanicSignal,type MechanicRoute} from "@/lib/game/mechanic-directory";
const icons=[Activity,Building2,ArrowLeftRight,Trophy,Briefcase];
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function MechanicHub({career:c,onOpen}:{career:CareerV2;onOpen:(r:MechanicRoute)=>void}){
 const [group,setGroup]=useState("Futebol"),[query,setQuery]=useState("");const q=norm(query.trim());
 const visible=MECHANIC_GROUPS.filter(g=>q||g.name===group).map(g=>({...g,items:g.items.filter(m=>!q||norm(g.name+" "+m.label+" "+m.description).includes(q))})).filter(g=>g.items.length);
 const urgent=MECHANIC_GROUPS.flatMap(g=>g.items).filter(m=>mechanicSignal(c,m.id)).slice(0,6);
 return <section className="cc-console-menu cc86-directory ccw-mechanic-hub" aria-label="Central de departamentos">
 <aside className="ccw-mechanic-rail"><header><LayoutGrid size={16}/><div><b>Departamentos</b><small>29 sistemas em evolução</small></div></header>{MECHANIC_GROUPS.map((g,i)=>{const Icon=icons[i]!;return <button key={g.name} aria-pressed={!q&&g.name===group} onClick={()=>{setGroup(g.name);setQuery("");}}><Icon size={18}/><span>{g.name}<small>{g.items.length} acessos</small></span><ChevronRight size={14}/></button>})}</aside>
 <div className="ccw-mechanic-stage"><header><div><small>CLUB CHAMPIONS / CENTRO DE GESTÃO</small><h2>{q?"Resultados da busca":group}</h2></div><label><Search size={15}/><input aria-label="Buscar função do jogo" placeholder="Buscar função..." value={query} onChange={e=>setQuery(e.target.value)}/>{q&&<button aria-label="Limpar busca" onClick={()=>setQuery("")}><X size={15}/></button>}</label></header>
 {!q&&urgent.length>0&&<div className="ccw-mechanic-alerts" aria-label="Pendências da carreira">{urgent.map(m=><button key={m.id} onClick={()=>onOpen(m.route)}><i/><b>{mechanicSignal(c,m.id)}</b><small>{m.label}</small><ArrowUpRight size={12}/></button>)}</div>}
 <div className="ccw-mechanic-scroll">{visible.map(g=><section key={g.name}><div className="ccw-mechanic-group-title"><b>{g.name}</b><small>{g.subtitle}</small></div><div className="ccw-mechanic-grid">{g.items.map(m=><button key={m.id} onClick={()=>onOpen(m.route)}><div className="ccw-mechanic-symbol">{typeof m.id==="number"?String(m.id).padStart(2,"0"):<ArrowUpRight size={15}/>}</div><div><b>{m.label}</b><small>{m.description}</small>{m.automatic&&<em>Simulação / acompanhamento</em>}</div><ChevronRight size={13}/></button>)}</div></section>)}{!visible.length&&<p>Nenhuma função encontrada.</p>}</div></div></section>;
}
