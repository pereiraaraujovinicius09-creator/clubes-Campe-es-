import "@/components/aether/sharingan-results.css";
import {useState,useEffect,useRef} from "react";
import {X,ArrowLeftRight,AlertTriangle,Activity,Check,Flag,Swords,Users} from "lucide-react";
import type {MatchWorld,MatchSide,MatchAthlete,ClubInput,MatchClub} from "@/lib/match-new/model";
import {matchState,type LiveAction,type LiveEvent} from "@/lib/match-new/live-session";
import {DEFAULT_TACTICS,type TeamTactics} from "@/lib/game/tactics";
import type {Player} from "@/lib/game/career";
import {PlanControls,IndividualControls} from "@/components/game/match-command";
import {TacticalEditor} from "@/components/game/tactical-editor";
import {getDataPackLogo} from "@/lib/game/datapack";
export function LiveCrest({club}:{club:ClubInput}){
 const [src,setSrc]=useState<string|null>(null);
 useEffect(()=>{let active=true,url:string|undefined;setSrc(null);if(club.id)void getDataPackLogo(club.id).then(blob=>{if(active&&blob){url=URL.createObjectURL(blob);setSrc(url);}}).catch(()=>{});return()=>{active=false;if(url)URL.revokeObjectURL(url);};},[club.id]);
 return <span className="al-crest" style={{borderColor:club.color}}>{src?<img src={src} alt={"Escudo de "+club.name}/>:<b>{club.short}</b>}</span>;
}
const eventLabels:Record<LiveEvent["type"],string>={GOAL:"GOL",CHANCE:"CHANCE",YELLOW_CARD:"AMARELO",RED_CARD:"VERMELHO",SUB:"TROCA",INJURY:"LESÃO",HALF_TIME:"INTERVALO",FULL_TIME:"FIM",TACTIC:"TÁTICA",CORNER:"ESCANTEIO",PENALTY:"PÊNALTI"};
export function EventFeed({events,clubs}:{events:LiveEvent[];clubs:Record<MatchSide,MatchClub>}){
 return <ol className="al-events" aria-label="Histórico de lances">{events.length?events.map(e=><li key={e.id} data-event={e.type}><time>{e.minute}′</time><div><small>{eventLabels[e.type]}{e.side?" · "+clubs[e.side].short:""}</small><p>{e.description}</p></div></li>):<li><div><p>Aguardando os primeiros lances.</p></div></li>}</ol>;
}
export function LiveStats({world}:{world:MatchWorld}){
 const state=matchState(world),h=world.stats.home,a=world.stats.away;
 const rows=[["Posse de bola",state.homePossession,state.awayPossession,"%"],["Finalizações",h.shots,a.shots,""],["No alvo",h.target,a.target,""],["xG",h.xg,a.xg,""],["Escanteios",h.corners,a.corners,""],["Faltas",h.fouls,a.fouls,""],["Amarelos",h.yellows??0,a.yellows??0,""],["Vermelhos",h.reds??0,a.reds??0,""],["Passes certos",h.completedPasses,a.completedPasses,""]] as const;
 return <div className="al-stats"><header><b>{world.clubs.home.short}</b><b>{world.clubs.away.short}</b></header>{rows.map(([label,l,r,suffix])=><div key={label} className="al-stat"><strong>{label==="xG"?l.toFixed(2):l}{suffix}</strong><span>{label}</span><strong>{label==="xG"?r.toFixed(2):r}{suffix}</strong><i><b style={{width:(l+r?100*l/(l+r):50)+"%"}}/></i><i><b style={{width:(l+r?100*r/(l+r):50)+"%"}}/></i></div>)}</div>;
}
export function PlayerCondition({player:p}:{player:MatchAthlete}){
 const energy=Math.round(p.energy),severity=p.injured||energy<45?"critical":energy<70?"warning":"good";
 return <div className="al-athlete"><small>{p.naturalRole??p.role}</small><div><b>{p.name}</b><span className="al-energy" data-severity={severity}><i><b style={{width:energy+"%"}}/></i>{energy}%</span></div><strong>{p.ratingMatch.toFixed(1)}</strong><span className="al-player-alert">{p.injured?<AlertTriangle size={16} aria-label="Lesionado"/>:p.red?<i data-card="red" aria-label="Expulso"/>:p.yellow?<i data-card="yellow" aria-label="Amarelo"/>:null}</span></div>;
}
type DraftView="plan"|"individual"|"subs"|"field"|"stats"|"events";
export type SheetView=DraftView;
const draftFor=(w:MatchWorld,s:MatchSide):TeamTactics=>({...DEFAULT_TACTICS,...w.clubs[s].tactics,formation:w.clubs[s].formation,mentality:w.clubs[s].mentality,pressing:w.clubs[s].pressing===2?"alta":w.clubs[s].pressing===0?"baixa":"media"});
const toPlayer=(p:MatchAthlete):Player=>({id:p.id,name:p.name,pos:p.role,...(p.naturalRole?{role:p.naturalRole}:{}),secondaryRoles:p.secondaryRoles??[],positionUnknown:!!p.positionUnknown,rating:p.rating,age:25,value:0,wage:0,clubId:"live",energy:p.energy,injured:p.injured});
export function MatchSheet({initial,world,side,dispatch,onClose}:{initial:SheetView;world:MatchWorld;side:MatchSide;dispatch:(a:LiveAction)=>void;onClose:()=>void}){
 const [view,setView]=useState(initial),[draft,setDraft]=useState(()=>draftFor(world,side)),[selected,setSelected]=useState<string|null>(null),[out,setOut]=useState<string|null>(null),[incoming,setIncoming]=useState<string|null>(null);
 const closeRef=useRef<HTMLButtonElement>(null);useEffect(()=>{closeRef.current?.focus();},[]);
 const club=world.clubs[side],bench=club.bench.filter(p=>!p.injured&&!p.red&&!club.replacedIds?.includes(p.id)),valid=club.substitutions>0&&!!out&&!!incoming&&club.starters.some(p=>p.id===out&&!p.red)&&bench.some(p=>p.id===incoming);
 const title={plan:"Plano de jogo",individual:"Funções individuais",subs:"Substituições",field:"Escalação",stats:"Estatísticas",events:"Histórico de lances"}[view];
 const nav=(v:DraftView)=>{setView(v);setSelected(null);};
 return <div className="al-sheet-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose();}}><section className="al-sheet sg-match-sheet" data-sharingan-screen={"match-"+view} role="dialog" aria-modal="true" aria-label={title}>
 <header><div><small>BLUE ECLIPSE / {world.minute}′</small><h2>{title}</h2></div><button ref={closeRef} aria-label="Fechar painel" onClick={onClose}><X size={22}/></button></header>
 {(view==="plan"||view==="individual"||view==="subs"||view==="field")&&<nav>{([["plan","Tática"],["individual","Funções"],["subs","Trocas"],["field","Campo"]] as const).map(([v,label])=><button key={v} aria-pressed={view===v} onClick={()=>nav(v)}>{label}</button>)}</nav>}
 <main className="al-sheet-body">
 {view==="plan"&&<PlanControls value={draft} change={setDraft}/>}
 {view==="individual"&&<IndividualControls players={club.starters.map(toPlayer)} value={draft} change={setDraft} selected={selected} onSelect={setSelected}/>}
 {view==="stats"&&<LiveStats world={world}/>}
 {view==="events"&&<EventFeed events={matchState(world).events.slice().reverse()} clubs={world.clubs}/>}
 {view==="subs"&&<><div className="al-sub-banner"><ArrowLeftRight size={18}/><b>{club.substitutions}/5 trocas disponíveis</b><span>Selecione quem sai e quem entra</span></div><div className="al-sub-grid"><section><h3>SAI · Titulares</h3>{club.starters.map(p=><button key={p.id} aria-label={"Sai: "+p.name} disabled={p.red||club.substitutions<=0} aria-pressed={out===p.id} onClick={()=>setOut(p.id)}><PlayerCondition player={p}/></button>)}</section><section><h3>ENTRA · Reservas</h3>{bench.map(p=><button key={p.id} aria-label={"Entra: "+p.name} disabled={club.substitutions<=0} aria-pressed={incoming===p.id} onClick={()=>setIncoming(p.id)}><PlayerCondition player={p}/></button>)}{!bench.length&&<p>Sem reservas disponíveis.</p>}</section></div></>}
 {view==="field"&&<TacticalEditor title={club.formation+" · "+club.name} formation={club.formation} players={club.starters.map(toPlayer)} bench={club.substitutions>0?bench.map(toPlayer):[]} positions={club.anchors} onSwap={(a,b)=>dispatch({type:"SWAP",side,a,b})} onSubstitute={(outId,inId)=>dispatch({type:"SUB",side,outId,inId})}/>}
 </main><footer>{view==="subs"?<button className="al-primary" disabled={!valid} onClick={()=>{if(out&&incoming&&valid){dispatch({type:"SUB",side,outId:out,inId:incoming});setOut(null);setIncoming(null);}}}>Confirmar substituição</button>:view==="plan"||view==="individual"?<button className="al-primary" onClick={()=>{dispatch({type:"TACTICS",side,tactics:draft});onClose();}}>Aplicar {view==="plan"?"plano":"funções"}</button>:<button className="al-primary" onClick={onClose}>Voltar à partida</button>}</footer></section></div>;
}
