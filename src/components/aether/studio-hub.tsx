import {ArrowRight,CalendarDays,ChevronRight,FastForward,Play,Shirt,Swords,Trophy,Newspaper,Briefcase,Activity,Menu} from "lucide-react";
import {CareerDashboardDepartments} from "@/components/game/career-dashboard-departments";
import type {MechanicRoute} from "@/lib/game/mechanic-directory";
import {Crest} from "@/components/game/onboarding";
import {careerClub} from "@/lib/game/seasons";
import {money} from "@/lib/game/career";
import type {CareerV2,Fixture} from "@/lib/game/career";
import "./console-matchday.css";
import "./shock-console.css";
type Target="escalacao"|"tatica"|"treino"|"desempenho"|"calendario"|"tabela"|"noticias"|"projeto"|"planejamento"|"menu"|"financas";
type Standing={clubId:string;position:number;points:number};
type Props={career:CareerV2;fixture:Fixture|undefined|null;matchDay:boolean;days:number;energy:number;morale:number;position:number;points:number;recent:string[];tasks:{title:string;detail:string;urgent:boolean;action:()=>void}[];news:string;seasonDone:boolean;onPrimary:()=>void;onSecondary:()=>void;onNavigate:(t:Target)=>void;onOpenMechanic?:(r:MechanicRoute)=>void;upcoming?:Fixture[];standings?:Standing[]};
const dateLabel=(date:string)=>new Date(date+"T12:00:00Z").toLocaleDateString("pt-BR",{day:"2-digit",month:"short",timeZone:"UTC"});
export function StudioHub({career:c,fixture:f,matchDay,days,energy,morale,position,points,recent,tasks,news,seasonDone,onPrimary,onSecondary,onNavigate,onOpenMechanic,upcoming=[],standings=[]}:Props){
 const own=careerClub(c,c.clubId),h=f?careerClub(c,f.home):null,a=f?careerClub(c,f.away):null;
 const action=f?(matchDay?"Jogar partida":"Avançar ao jogo"):seasonDone?"Iniciar próxima temporada":"Concluir jogos restantes";
 return <div className={"cc-fc-hub cc26-hub shock-hub"+(onOpenMechanic?" ccw-career-dashboard":"")} data-studio="career" aria-label="Central da carreira">
  <section className="cc26-main">
   <div className="cc26-heading"><div><small>CLUB CHAMPIONS / MODO CARREIRA</small><h1>Central da carreira</h1></div><button className="cc26-season ccw-hub-cash" onClick={()=>onNavigate("financas")} aria-label="Consultar saldo e finanças"><small>CAIXA DO CLUBE</small><b>{money(c.balance)}</b></button><span className="cc26-season">{c.season}</span></div>
   <section className="cc26-match" aria-label="Próxima partida">
    
    <header><span className="cc26-kicker">{f?.competitionName??"TEMPORADA"}</span><span className="cc26-status"><i/>{f?(matchDay?"DIA DE JOGO":days===1?"AMANHÃ":Math.max(days,0)+" DIAS"):seasonDone?"ENCERRADA":"RETA FINAL"}</span></header>
    {h&&a?<div className="cc26-fixture"><div><Crest club={h} size={68}/><b>{h.name}</b><small>MANDANTE</small></div><div className="cc26-versus"><strong>VS</strong><span>{dateLabel(f!.date)}</span><small className="ccw-venue" title={f!.venueOverride?.name??h.stadium}>{f!.venueOverride?.name??h.stadium}</small></div><div><Crest club={a} size={68}/><b>{a.name}</b><small>VISITANTE</small></div></div>:<div className="cc26-fixture cc26-no-fixture"><Crest club={own} size={68}/><div><b>{own.name}</b><span>{position?position+"º":"—"} · {points} pts</span></div></div>}
    {onOpenMechanic&&<div className="ccw-dashboard-match-info"><button aria-label="Abrir classificação" onClick={()=>onNavigate("tabela")}><Trophy size={13}/><b>{position?position+"º":"—"} · {points} pts</b></button><button aria-label="Abrir calendário" onClick={()=>onNavigate("calendario")}><CalendarDays size={13}/><span>{upcoming[1]?dateLabel(upcoming[1].date)+" · "+careerClub(c,upcoming[1].home===c.clubId?upcoming[1].away:upcoming[1].home).short:"Calendário"}</span></button></div>}
    <footer><button className="cc26-primary" onClick={onPrimary}>{matchDay&&f?<Play size={19}/>:<FastForward size={19}/>}<span>{action}</span><ArrowRight size={19}/></button><button className="cc26-secondary" onClick={onSecondary}>{f&&matchDay?"Simular":"+1 dia"}</button></footer>
   </section>
   <div className="cc26-shortcuts" aria-label="Preparação do time">{([["escalacao",Shirt,"Escalação"],["tatica",Swords,"Tática"],["treino",Activity,"Treino"],["menu",Menu,"Mais"]] as const).map(([id,Icon,label])=><button key={id} onClick={()=>onNavigate(id)}><Icon size={18}/><span>{label}</span>{id==="menu"&&<small aria-hidden="true" className="ccw-mechanic-link-count">29</small>}</button>)}</div>
  </section>
  {onOpenMechanic&&<CareerDashboardDepartments career={c} onOpen={onOpenMechanic}/>}
  <aside className="cc26-sidebar">
   <section className="cc26-agenda"><header><div><CalendarDays size={16}/><h2>Próximos jogos</h2></div><button aria-label="Abrir calendário" onClick={()=>onNavigate("calendario")}><ChevronRight size={19}/></button></header>
    <div className="cc26-schedule">{upcoming.length?upcoming.slice(0,3).map((match,i)=>{const opponent=careerClub(c,match.home===c.clubId?match.away:match.home);return <button key={match.id??match.date+i} onClick={()=>onNavigate("calendario")}><span>{dateLabel(match.date)}</span><Crest club={opponent} size={22}/><b>{opponent.name}</b><small>{match.home===c.clubId?"C":"F"}</small></button>}):<p>Sem partidas agendadas.</p>}</div>
   </section>
   <section className="cc26-table"><header><div><Trophy size={16}/><h2>Classificação</h2></div><button aria-label="Abrir classificação" onClick={()=>onNavigate("tabela")}><ChevronRight size={19}/></button></header>
    <div className="cc26-ranks">{standings.length?standings.slice(0,5).map(r=>{const club=careerClub(c,r.clubId);return <div key={r.clubId} data-own={r.clubId===c.clubId}><span>{r.position}</span><Crest club={club} size={18}/><b>{club.short||club.name}</b><strong>{r.points}</strong></div>}):<div><span>{position||"—"}</span><Crest club={own} size={18}/><b>{own.short||own.name}</b><strong>{points}</strong></div>}</div>
   </section>
  </aside>
  <section className="cc26-bottom">
    <div className="cc26-state"><button onClick={()=>onNavigate("escalacao")}><small>ENERGIA XI</small><strong>{energy}<em>%</em></strong><i role="meter" aria-label="Energia dos titulares" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(energy)}><b style={{width:Math.max(0,Math.min(100,energy))+"%"}}/></i></button><button onClick={()=>onNavigate("desempenho")}><small>MORAL</small><strong>{morale}<em>%</em></strong><i role="meter" aria-label="Moral do elenco" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(morale)}><b style={{width:Math.max(0,Math.min(100,morale))+"%"}}/></i></button><div><small>FORMA</small><span className="cc26-form">{recent.length?recent.map((r,i)=><b key={i} data-result={r}>{r}</b>):"—"}</span></div></div>
    <div className="cc26-inbox"><div className="cc26-inbox-title"><Briefcase size={16}/><b>Prioridades</b><span>{tasks.length}</span></div><div className="cc26-inbox-items">{tasks.map((t,i)=><button key={i} onClick={t.action}><i data-urgent={t.urgent}/><span><b>{t.title}</b><small>{t.detail}</small></span><ChevronRight size={15}/></button>)}{!tasks.length&&<button onClick={()=>onNavigate("projeto")}><span><b>Objetivos do técnico</b><small>Acompanhar diretoria e torcida</small></span><ChevronRight size={15}/></button>}<button onClick={()=>onNavigate("noticias")}><Newspaper size={16}/><span><b>{news}</b><small>Notícias do futebol</small></span><ChevronRight size={15}/></button></div></div>
  </section>
 </div>;
}
