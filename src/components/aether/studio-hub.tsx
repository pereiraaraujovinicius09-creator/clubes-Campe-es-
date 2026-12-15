import {ArrowRight,CalendarDays,ChevronRight,FastForward,Play,Shirt,Swords,Trophy,Newspaper,Briefcase,Activity,Menu} from "lucide-react";
import {CareerDashboardDepartments} from "@/components/game/career-dashboard-departments";
import type {MechanicRoute} from "@/lib/game/mechanic-directory";
import {Crest} from "@/components/game/onboarding";
import {careerClub} from "@/lib/game/seasons";
import {money} from "@/lib/game/career";
import type {CareerV2,Fixture} from "@/lib/game/career";
import "@/components/ui/elite.css";
import {roleOf,canPreside} from "@/lib/game/professional-career";
import {boardAdvice} from "@/lib/game/vice-president";
type Target="escalacao"|"tatica"|"treino"|"desempenho"|"calendario"|"tabela"|"noticias"|"projeto"|"planejamento"|"menu"|"financas"|"clube"|"estadio"|"manager"|"mercado";
type Standing={clubId:string;position:number;points:number};
type Props={career:CareerV2;fixture:Fixture|undefined|null;matchDay:boolean;days:number;energy:number;morale:number;position:number;points:number;recent:string[];tasks:{title:string;detail:string;urgent:boolean;action:()=>void}[];news:string;seasonDone:boolean;onPrimary:()=>void;onSecondary:()=>void;onNavigate:(t:Target)=>void;onOpenMechanic?:(r:MechanicRoute)=>void;upcoming?:Fixture[];standings?:Standing[]};
const dateLabel=(date:string)=>new Date(date+"T12:00:00Z").toLocaleDateString("pt-BR",{day:"2-digit",month:"short",timeZone:"UTC"});
export function StudioHub({career:c,fixture:f,matchDay,days,energy,morale,position,points,recent,tasks,news,seasonDone,onPrimary,onSecondary,onNavigate,onOpenMechanic,upcoming=[],standings=[]}:Props){
 const own=careerClub(c,c.clubId),h=f?careerClub(c,f.home):null,a=f?careerClub(c,f.away):null,role=roleOf(c),president=role==="president",label=role==="both"?"Presidente e treinador":president?"Presidente":"Treinador";
 const action=f?(matchDay?(president?"Acompanhar partida":"Jogar partida"):"Avançar ao jogo"):seasonDone?"Iniciar próxima temporada":"Concluir jogos restantes";
 const vice=canPreside(c)&&onOpenMechanic?boardAdvice(c):null;
 const sorted=[...tasks].sort((x,y)=>Number(y.urgent)-Number(x.urgent)),shortcuts=president?([["financas",Briefcase,"Finanças"],["clube",Trophy,"Clube"],["mercado",Shirt,"Mercado"],["estadio",CalendarDays,"Estádio"]] as const):([["escalacao",Shirt,"Escalação"],["tatica",Swords,"Tática"],["treino",Activity,"Treino"],["noticias",Newspaper,"Notícias"]] as const);
 return <div className="cc-fc-hub elite-hub" data-elite="career" aria-label="Central da carreira">
 <section className="elite-match-column">
 <header className="elite-hub-heading"><div><small>{label.toUpperCase()} · {c.season}</small><h1>Central da carreira</h1></div><button onClick={()=>onNavigate("financas")} aria-label="Consultar saldo e finanças"><small>CAIXA</small><b>{money(c.balance)}</b></button></header>
 <section className="elite-match" aria-label="Próxima partida">
 <header><small>{f?.competitionName??"TEMPORADA"}</small><b>{f?(matchDay?"DIA DE JOGO":days===1?"AMANHÃ":Math.max(days,0)+" DIAS"):seasonDone?"ENCERRADA":"RETA FINAL"}</b></header>
 {h&&a&&f?<div className="elite-fixture"><div><Crest club={h} size={54}/><b>{h.name}</b><small>MANDANTE</small></div><div><strong>VS</strong><span>{dateLabel(f.date)}</span><small>{f.venueOverride?.name??h.stadium}</small></div><div><Crest club={a} size={54}/><b>{a.name}</b><small>VISITANTE</small></div></div>:<div className="elite-fixture elite-no-match"><Crest club={own} size={54}/><b>{own.name}</b><span>{position?position+"º":"—"} · {points} pts</span></div>}
 <footer><button className="elite-primary" onClick={onPrimary}>{matchDay&&f?<Play size={18}/>:<FastForward size={18}/>}<span>{action}</span><ArrowRight size={16}/></button><button className="elite-secondary" onClick={onSecondary}>{f&&matchDay?"Simular":"+1 dia"}</button></footer>
 </section>
 <div className="elite-quick" aria-label="Atalhos do cargo">{shortcuts.map(([id,Icon,name])=><button key={id} onClick={()=>onNavigate(id)}><Icon size={17}/><span>{name}</span></button>)}</div>
 <div className="elite-indicators"><button onClick={()=>onNavigate("tabela")} aria-label="Abrir classificação"><small>POSIÇÃO</small><strong>{position?position+"º":"—"}</strong><span>{points} pts</span></button><button onClick={()=>onNavigate("escalacao")}><small>ENERGIA XI</small><strong>{energy}<em>%</em></strong><i role="meter" aria-label="Energia dos titulares" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(energy)}><b style={{width:Math.max(0,Math.min(100,energy))+"%"}}/></i></button><button onClick={()=>onNavigate("desempenho")}><small>MORAL</small><strong>{morale}<em>%</em></strong><i role="meter" aria-label="Moral do elenco" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(morale)}><b style={{width:Math.max(0,Math.min(100,morale))+"%"}}/></i></button><div><small>FORMA</small><div className="elite-form">{recent.length?recent.map((r,i)=><b key={i} data-result={r}>{r}</b>):"—"}</div></div></div>
 </section>
 <aside className="elite-side"><section className="elite-priorities"><header><h2>Prioridades</h2>{vice&&onOpenMechanic?<button className="elite-vice-entry" aria-label="Abrir vice-presidente virtual" onClick={()=>onOpenMechanic({tab:"manager",detail:"vice-president"})}><Briefcase size={13}/><span>Vice-presidente {vice.length?("· "+vice.length):""}</span></button>:<span>{tasks.length} pendências</span>}</header><div className="elite-priority-scroll">{sorted.map((t,i)=><button key={i} onClick={t.action}><i data-urgent={t.urgent}/><span><b>{t.title}</b><small>{t.detail}</small></span><ChevronRight size={16}/></button>)}{!tasks.length&&<button onClick={()=>onNavigate("projeto")}><span><b>Objetivos do técnico</b><small>Acompanhar diretoria e torcida</small></span><ChevronRight size={16}/></button>}</div><button className="elite-news" onClick={()=>onNavigate("noticias")}><Newspaper size={17}/><span>{news}</span><ChevronRight size={15}/></button></section>
 {onOpenMechanic?<CareerDashboardDepartments career={c} onOpen={onOpenMechanic}/>:<section className="elite-agenda"><header><h2>Próximos jogos</h2><button aria-label="Abrir calendário" onClick={()=>onNavigate("calendario")}><CalendarDays size={18}/></button></header>{upcoming.slice(0,3).map((match,i)=>{const opponent=careerClub(c,match.home===c.clubId?match.away:match.home);return <button key={match.id??match.date+i} onClick={()=>onNavigate("calendario")}><span>{dateLabel(match.date)}</span><Crest club={opponent} size={22}/><b>{opponent.name}</b></button>})}{!upcoming.length&&<p>Sem partidas agendadas.</p>}</section>}
 </aside>
 </div>;
}
