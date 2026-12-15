import {useState} from "react";
import {Activity,Building2,ArrowLeftRight,Trophy,Briefcase,Search,ChevronRight,Globe2,ShieldPlus,Users,CalendarDays,Shirt,Wallet,ArrowUpRight,X} from "lucide-react";
import {MECHANIC_GROUPS,mechanicSignal,type MechanicRoute} from "@/lib/game/mechanic-directory";
import type {CareerV2} from "@/lib/game/career";
import {roleOf,canPreside} from "@/lib/game/professional-career";
import "@/components/ui/elite.css";
import "@/components/ui/sharingan-rebuild.css";
const groups=MECHANIC_GROUPS;
const icons=[Activity,Building2,ArrowLeftRight,Trophy,Briefcase];
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const coachFavorites=[["lineup",Shirt],[26,Globe2],["search",ArrowLeftRight],[11,ShieldPlus],[27,Users],["finance",Wallet],["calendar",CalendarDays],[24,Briefcase]] as const;
const presidentFavorites=[["vice-president",Briefcase],["finance",Wallet],[4,Building2],[5,Briefcase],[8,Building2],[9,Users],[26,Globe2],["calendar",CalendarDays],[24,Briefcase]] as const;
export function CareerDashboardDepartments({career:c,onOpen}:{career:CareerV2;onOpen:(r:MechanicRoute)=>void}){
 const [active,setActive]=useState("Atalhos"),[query,setQuery]=useState("");
 const favorites=canPreside(c)?presidentFavorites:coachFavorites;
 const q=normalize(query.trim()),all=groups.flatMap(g=>g.items.map(m=>({...m,group:g.name}))).filter(m=>m.id!=="vice-president"||canPreside(c));
 const rows=q?all.filter(m=>normalize(m.label+" "+m.description+" "+m.group).includes(q)):active==="Atalhos"?favorites.flatMap(([id])=>all.filter(m=>m.id===id)):all.filter(m=>m.group===active);
 return <section className="elite-departments sr-directory" aria-label="Departamentos na central" data-sharingan-screen="directory">
  <header><div><small>ENCONTRE UMA FUNÇÃO</small><h2>Departamentos</h2></div><Activity size={17}/></header><label className="sr-search"><Search size={15}/><input aria-label="Buscar função na central" placeholder="Buscar função" value={query} onChange={e=>setQuery(e.target.value)}/>{q&&<button aria-label="Limpar busca" onClick={()=>setQuery("")}><X size={14}/></button>}</label>
  <nav aria-label="Áreas na central" className="sr-group-nav"><button aria-pressed={!q&&active==="Atalhos"} onClick={()=>{setActive("Atalhos");setQuery("");}}>Atalhos</button>{groups.map((g,i)=>{const Icon=icons[i]!;return <button key={g.name} aria-pressed={!q&&active===g.name} onClick={()=>{setActive(g.name);setQuery("");}}><Icon size={14}/>{g.name}</button>})}</nav>
  <div className="elite-directory-scroll" tabIndex={0}><div className="elite-directory-grid">{rows.map(m=>{const Icon=favorites.find(([id])=>id===m.id)?.[1]??icons[groups.findIndex(g=>g.name===m.group)]??ArrowUpRight;const alert=mechanicSignal(c,m.id);return <button key={m.id} onClick={()=>onOpen(m.route)} title={m.description}><Icon size={19}/><span><b>{m.label}</b><small data-alert={!!alert}>{alert??(m.automatic?"Acompanhamento":m.description)}</small></span><ChevronRight size={14}/></button>})}</div>{!rows.length&&<p>Nenhuma função encontrada.</p>}</div>
 </section>;
}
