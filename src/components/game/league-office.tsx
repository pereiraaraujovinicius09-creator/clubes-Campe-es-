import {divisionOf} from "@/lib/game/seasons";
import {useMemo,useState,useEffect,useRef} from "react";
import {createPortal} from "react-dom";
import {ArrowLeft,ArrowRight,Search,CheckCircle2} from "lucide-react";
import "./competition-centre.css";
import {Trophy,CalendarDays,Shuffle,ChevronLeft,ChevronRight,ChartNoAxesColumn,Flag,Target,Layers} from "lucide-react";
import {computeTable,DEFAULT_TIEBREAKERS,IMPLEMENTED_TIEBREAKERS,type CareerV2,type Fixture,type Row} from "@/lib/game/career";
import {allFixtures,careerClub,competitionRules,leaders} from "@/lib/game/seasons";
import {confirmedCompetitionGroups,standingZones,ZONE_LABEL,type ZoneMark} from "@/lib/game/standing-zones";
import {fixtureGroups,groupStandings,type FixtureGroup} from "@/lib/game/competition-draw";
import {Crest} from "./onboarding";
import {reportRows} from "@/lib/game/match-report";
import "./league-office.css";
import {CompetitionBracket} from "./competition-bracket";
type View="table"|"games"|"knockout"|"draw"|"stats"|"rules";
const phaseOf=(f:Fixture)=>f.formatPhase??"Fase "+f.round;
const nameOf=(id:string,fs:Fixture[])=>fs[0]?.competitionName??(id==="A"?"Série A":id==="B"?"Série B":id==="cup"?"Copa":"Divisão "+id);
const owns=(f:Fixture,id:string)=>f.home===id||f.away===id;
const played=(f:Fixture)=>f.hg!=null&&f.ag!=null&&f.home!=="BYE"&&f.away!=="BYE";
function Position({rank,marks=[]}:{rank:number;marks?:ZoneMark[]}){
 return <span className="cc-zone-position" title={marks.map(m=>m.label).join(" · ")} aria-label={rank+"º"+(marks.length?" · "+marks.map(m=>m.label).join(" · "):"")}><span>{rank}</span>{marks.length>1&&<span className="cc-zone-dots">{marks.slice(1).map(m=><i key={m.zone} data-zone={m.zone}/>)}</span>}</span>;
}
function Table({career,rows,zones}:{career:CareerV2;rows:Row[];zones:Record<string,ZoneMark[]>}){
 const marks=[...new Set(Object.values(zones).flatMap(x=>x.map(m=>m.zone)))];
 return <><div className="lo-table" role="table" aria-label="Classificação"><div className="lo-tr lo-th" role="row"><span>#</span><span>CLUBE</span><span>J</span><span>V</span><span>E</span><span>D</span><span>SG</span><span>P</span></div>{rows.map((r,i)=><div className="lo-tr" role="row" key={r.clubId} data-zone={zones[r.clubId]?.[0]?.zone} data-own={r.clubId===career.clubId}><Position rank={i+1} marks={zones[r.clubId]}/><span className="lo-club"><Crest club={careerClub(career,r.clubId)} size={20}/><b>{careerClub(career,r.clubId).name}</b></span><span>{r.p}</span><span>{r.w}</span><span>{r.d}</span><span>{r.l}</span><span>{r.gf-r.ga}</span><strong>{r.pts}</strong></div>)}</div>{marks.length>0&&<div className="lo-legend">{marks.map(m=><span key={m}><i data-zone={m}/>{ZONE_LABEL[m]}</span>)}<small>Vagas projetadas</small></div>}</>;
}
function MatchRow({career,f}:{career:CareerV2;f:Fixture}){
 if(f.home==="BYE"||f.away==="BYE")return <div className="lo-match"><b>{careerClub(career,f.winner??(f.home==="BYE"?f.away:f.home)).name}</b><small>Avanço automático</small></div>;
 return <div className="lo-match-item"><div className="lo-match" data-own={owns(f,career.clubId)}><small>{f.date.slice(8,10)}/{f.date.slice(5,7)}</small><span><Crest club={careerClub(career,f.home)} size={20}/><b>{careerClub(career,f.home).short}</b></span><strong>{f.hg==null?"×":f.hg+" – "+f.ag}</strong><span><Crest club={careerClub(career,f.away)} size={20}/><b>{careerClub(career,f.away).short}</b></span>{f.penalties&&<small>Pênaltis {f.penalties.join("–")}</small>}</div>{f.report&&<details className="lo-report"><summary>Relatório da partida</summary>{reportRows(f.report).map(r=><div key={r.label}><b>{r.home}</b><span>{r.label}</span><b>{r.away}</b></div>)}</details>}{!!f.goals?.length&&<details className="lo-report"><summary>Gols e assistências</summary>{f.goals.map((g,i)=><p key={i}>{g.minute}′ {g.player}{g.assist?" · "+g.assist:""}</p>)}</details>}</div>;
}
function DrawShow({career,groups,rows,competitionId,update}:{career:CareerV2;groups:FixtureGroup[];rows:Fixture[];competitionId:string;update?:(c:CareerV2)=>void}){
 const drawGroups=groups.filter(g=>g.name.startsWith("Grupo "));
 const phaseList=[...new Set(drawGroups.map(g=>g.phase))];
 const [phase,setPhase]=useState(phaseList.at(-1)??"");
 const actual=drawGroups.filter(g=>g.phase===(phaseList.includes(phase)?phase:phaseList.at(-1)));
 const [mode,setMode]=useState<"groups"|"ties">(actual.length>1?"groups":"ties");
 const grouped=mode==="groups"&&actual.length>1;
 const matches=rows.filter(f=>f.home!=="BYE"&&f.away!=="BYE"&&(f.formatPhase==="Fase de liga"&&owns(f,career.clubId)||f.competition==="cup"&&!f.id?.endsWith("-volta")));
 const phases=[...new Set(matches.map(phaseOf))];
 const [pairPhase,setPairPhase]=useState(phases.at(-1)??"");
 const pairRows=matches.filter(f=>phaseOf(f)===(phases.includes(pairPhase)?pairPhase:phases.at(-1)));
 const reveals=grouped?Array.from({length:Math.max(...actual.map(g=>g.ids.length))},(_,i)=>actual.flatMap(g=>g.ids[i]?[{id:g.ids[i]!,group:g.name}]:[])).flat():pairRows.map(f=>({id:f.home,group:careerClub(career,f.away).name}));
 const drawKey=career.season+"|"+competitionId+"|"+(grouped?"groups|"+(phaseList.includes(phase)?phase:phaseList.at(-1)):"ties|"+(phases.includes(pairPhase)?pairPhase:phases.at(-1)));
 const [local,setLocal]=useState<Record<string,number>>({}),[auto,setAuto]=useState(false);
 const total=reveals.length,alreadyPlayed=grouped?actual.some(g=>g.fixtures.some(f=>f.hg!=null)):pairRows.some(f=>f.hg!=null);
 const count=Math.min(total,alreadyPlayed?total:career.drawReveal?.[drawKey]??local[drawKey]??0);
 const latest=reveals[count-1];
 const reveal=(n:number)=>{const value=Math.max(count,Math.min(total,n));if(update)update({...career,drawReveal:{...career.drawReveal,[drawKey]:value}});else setLocal(x=>({...x,[drawKey]:value}));};
 useEffect(()=>{if(!auto||count>=total)return;const timer=window.setTimeout(()=>reveal(count+1),350);return()=>window.clearTimeout(timer);},[auto,count,total,drawKey,career]);
 const reset=()=>setAuto(false);
 return <div className="lo-draw"><header><div><small>CERIMÔNIA OFICIAL DA CARREIRA</small><h3>{grouped?"Sorteio dos grupos":"Revelação dos confrontos"}</h3></div><span>{Math.min(count,total)}/{total}</span></header><div className="lo-draw-tools"><div className="lo-tools">{phaseList.length>0&&<button aria-pressed={grouped} onClick={()=>{setMode("groups");reset();}}>Grupos</button>}{phases.length>0&&<button aria-pressed={!grouped} onClick={()=>{setMode("ties");reset();}}>Confrontos</button>}</div>{grouped&&phaseList.length>1&&<select aria-label="Fase do sorteio" value={phase} onChange={e=>{setPhase(e.target.value);reset();}}>{phaseList.map(p=><option key={p}>{p}</option>)}</select>}{!grouped&&phases.length>1&&<select aria-label="Fase dos confrontos" value={pairPhase} onChange={e=>{setPairPhase(e.target.value);reset();}}>{phases.map(p=><option key={p}>{p}</option>)}</select>}</div><div className="lo-draw-stage" aria-live="polite">{latest?<div key={count} className="lo-reveal"><Crest club={careerClub(career,latest.id)} size={52}/><b>{careerClub(career,latest.id).name}</b><small>{grouped?latest.group:"× "+latest.group}</small></div>:<div className="lo-draw-ball"><Shuffle size={30}/><b>{total?"Bolas preparadas":"Aguardando classificados"}</b></div>}</div><div className="lo-draw-actions"><button disabled={count>=total} onClick={()=>{setAuto(false);reveal(count+1);}}>Revelar próximo</button><button disabled={count>=total} onClick={()=>setAuto(v=>!v)}>{auto?"Pausar":"Automático"}</button><button disabled={count>=total} onClick={()=>{setAuto(false);reveal(total);}}>Revelar todos</button>{total>0&&count===total&&<b className="lo-note">Sorteio concluído · resultado definitivo</b>}</div>{grouped?<div className="lo-draw-grid">{actual.map(g=><article key={g.key}><h4>{g.name}</h4>{g.ids.map((id,i)=>{const visible=reveals.slice(0,count).some(r=>r.id===id&&r.group===g.name);return <div key={id} data-own={visible&&id===career.clubId}>{visible?<><Crest club={careerClub(career,id)} size={20}/><b>{careerClub(career,id).name}</b></>:<><span className="lo-hidden-ball">{i+1}</span><small>Aguardando</small></>}</div>;})}</article>)}</div>:<div className="lo-fixtures">{pairRows.slice(0,count).map((f,i)=><MatchRow key={f.id??i} career={career} f={f}/>)}</div>}<p className="lo-note">O resultado é o mesmo do calendário salvo. O resultado é definitivo e a revelação fica salva por competição, fase e temporada.</p></div>;
}
export function LeagueOffice({career,update}:{career:CareerV2;update?:(c:CareerV2)=>void}){
 const all=useMemo(()=>allFixtures(career),[career]);
 const comps=useMemo(()=>confirmedCompetitionGroups(career,all),[career,all]);
 const [selected,setSelected]=useState("");
 const [view,setView]=useState<View|null>(null);
 const [directory,setDirectory]=useState(true),[query,setQuery]=useState("");
 const backRef=useRef<HTMLButtonElement>(null);
 const [chosenGroup,setChosenGroup]=useState("");
 const [round,setRound]=useState(0);
 const [stat,setStat]=useState<"goals"|"assists">("goals");
 const [ownOnly,setOwnOnly]=useState(false);
 const active=comps.find(([id])=>id===selected)??comps.find(([id])=>id===divisionOf(career))??comps.find(([,fs])=>fs.some(f=>owns(f,career.clubId)))??comps[0];
 const id=active?.[0]??"",rows=active?.[1]??[],league=rows.filter(f=>f.competition!=="cup");
 const meta=career.seasonState?.competitionMeta??[];
 const titleFor=(key:string,fs:Fixture[])=>meta.find(c=>c.id===key)?.name??nameOf(key,fs);
 const currentMeta=meta.find(c=>c.id===id);
 const ownGames=rows.filter(f=>owns(f,career.clubId)&&f.home!=="BYE"&&f.away!=="BYE");
 const groups=useMemo(()=>fixtureGroups(rows),[rows]);
 const current=groups.find(g=>g.key===chosenGroup)??[...groups].reverse().find(g=>g.ids.includes(career.clubId))??groups.at(-1);
 const rules=competitionRules(career,id);
 const ids=current?.ids??[...new Set(league.flatMap(f=>[f.home,f.away]))].filter(id=>id!=="BYE");
 const table=current?groupStandings(current,rows,rules):computeTable(league,ids,rules);
 const zoneGroup=current?.name==="Tabela geral"?undefined:current?.name;
 const zones=standingZones(career,id,table,rows,zoneGroup,current?.phase);
 const groupMatches=chosenGroup==="__all"?rows:current?rows.filter(f=>current.fixtures.includes(f)||((current.name==="Leste"||current.name==="Oeste")&&f.formatGroup==="Interconferência"&&current.ids.some(id=>owns(f,id)))):rows;
 const available=groupMatches.filter(f=>!ownOnly||owns(f,career.clubId));
 const rounds=[...new Set(available.map(f=>f.round))].sort((a,b)=>a-b);
 const currentRound=rounds.includes(round)?round:rounds.find(r=>available.some(f=>f.round===r&&f.hg==null))??rounds[0];
 const knockout=rows.filter(f=>f.competition==="cup"),phases=[...new Set(knockout.map(phaseOf))];
 
 const stats=leaders(rows).sort((a,b)=>b[stat]-a[stat]).filter(p=>p[stat]>0).slice(0,30);
 const drawAvailable=groups.some(g=>g.name.startsWith("Grupo "))||rows.some(f=>f.formatPhase==="Fase de liga"||f.competition==="cup");
 const nav:[View,string,typeof Trophy][]=[["table","Tabela",ChartNoAxesColumn],["games","Partidas",CalendarDays],["knockout","Chaveamento",Flag],["draw","Sorteio",Shuffle],["stats","Estatísticas",Target],["rules","Regulamento",Layers]];
 const sections=nav.filter(([key])=>key!=="knockout"||knockout.length>0||currentMeta?.type==="cup").filter(([key])=>key!=="draw"||drawAvailable).filter(([key])=>key!=="table"||league.length>0||groups.length>0);
 const switchComp=(next:string)=>{setSelected(next);setDirectory(false);setView(null);setChosenGroup("");setRound(0);setOwnOnly(false);};
 const openView=(next:View)=>{setView(next);setRound(0);if(next==="games")setChosenGroup("__all");else if(next==="table"&&chosenGroup==="__all")setChosenGroup("");};
 const back=()=>{if(view){setView(null);}else setDirectory(true);};
 useEffect(()=>{if(directory)return;backRef.current?.focus();const handler=(e:Event)=>{e.preventDefault();back();};const key=(e:KeyboardEvent)=>{if(e.key==="Escape"){e.preventDefault();back();}};window.addEventListener("ccw-android-back",handler);window.addEventListener("keydown",key);return()=>{window.removeEventListener("ccw-android-back",handler);window.removeEventListener("keydown",key);};},[directory,view]);
 const sorted=[...comps].sort(([a],[b])=>Number(b===divisionOf(career))-Number(a===divisionOf(career)));
 const filtered=sorted.filter(([key,fs])=>titleFor(key,fs).toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"").includes(query.toLocaleLowerCase("pt-BR").normalize("NFD").replace(/[\u0300-\u036f]/g,"")));
 const latest=[...ownGames].filter(played).sort((a,b)=>b.date.localeCompare(a.date))[0],next=[...ownGames].filter(f=>!played(f)).sort((a,b)=>a.date.localeCompare(b.date))[0];
 const ownRank=table.findIndex(r=>r.clubId===career.clubId),ownRow=table[ownRank];
 const descriptions:Record<View,string>={table:"Classificação, grupos e vagas",games:"Calendário, resultados e relatórios",knockout:"Árvore completa das fases eliminatórias",draw:"Revelação dos grupos e confrontos",stats:"Artilharia e assistências",rules:"Formato e critérios de desempate"};
 const screenName=view?nav.find(([key])=>key===view)?.[1]:"Visão geral";
 return <><section className="lo-office sc-league cc-comp-directory" aria-label="Competições do clube">
 <header className="cc-comp-directory-head"><div><small>TEMPORADA {career.season} / AETHER</small><h2>Competições</h2><span>{comps.length} torneios confirmados</span></div><label><Search size={17}/><input aria-label="Buscar competição" placeholder="Buscar competição" value={query} onChange={e=>setQuery(e.target.value)}/></label></header>
 <div className="cc-comp-directory-scroll">{filtered.map(([key,fs])=>{const m=meta.find(x=>x.id===key),own=fs.filter(f=>owns(f,career.clubId)&&f.home!=="BYE"&&f.away!=="BYE"),done=own.filter(played),upcoming=[...own].filter(f=>!played(f)).sort((a,b)=>a.date.localeCompare(b.date))[0],kind=m?.type==="league"||fs.some(f=>f.competition!=="cup")?"Liga / fases":fs.length?"Copa / mata-mata":"Aguardando calendário";return <button className="cc-comp-card" key={key} onClick={()=>switchComp(key)}><span className="cc-comp-emblem"><Trophy size={26}/></span><div><small>{kind}</small><h3>{titleFor(key,fs)}</h3><span>{upcoming?upcoming.formatPhase??"Rodada "+upcoming.round:own.length&&done.length===own.length?"Jogos definidos concluídos":"Aguardando próximos jogos"}</span></div><div className="cc-comp-card-progress"><b>{done.length}/{own.length}</b><small>JOGOS DO CLUBE</small><i><b style={{width:(own.length?done.length/own.length*100:0)+"%"}}/></i></div><ArrowRight size={19}/></button>;})}{!filtered.length&&<p className="cc-comp-empty">{comps.length?"Nenhuma competição encontrada.":"Nenhuma competição confirmada para o clube."}</p>}</div>
 </section>
 {!directory&&active&&typeof document!=="undefined"&&createPortal(<section className="cc-comp-screen" data-competition-screen={view??"overview"} role="dialog" aria-modal="true" aria-label={view?screenName:titleFor(id,rows)}>
 <header className="cc-comp-screen-head"><button ref={backRef} onClick={back} aria-label={view?"Voltar à competição":"Voltar às competições"}><ArrowLeft size={19}/> <span>Voltar</span></button><div><small>{titleFor(id,rows)} · {career.season}</small><h1>{view?screenName:titleFor(id,rows)}</h1></div><Trophy size={23}/></header>
 {!view?<main className="cc-comp-overview"><section className="cc-comp-summary"><small>SITUAÇÃO NA COMPETIÇÃO</small><h2>{ownRow?ownRank+1+"º lugar":next?.formatPhase??(knockout.length?"Fases eliminatórias":"Participação confirmada")}</h2><div className="cc-comp-overview-metrics"><div><small>JOGOS</small><b>{ownGames.filter(played).length}/{ownGames.length}</b></div><div><small>PONTOS</small><b>{ownRow?.pts??"—"}</b></div></div><div className="cc-comp-next"><small>PRÓXIMO JOGO</small>{next?<><b>{careerClub(career,next.home===career.clubId?next.away:next.home).name}</b><span>{next.date.split("-").reverse().join("/")} · {next.home===career.clubId?"Casa":"Fora"}</span></>:<span>Sem jogos definidos.</span>}</div><div className="cc-comp-next"><small>ÚLTIMO RESULTADO</small>{latest?<><b>{careerClub(career,latest.home).short} {latest.hg} – {latest.ag} {careerClub(career,latest.away).short}</b></>:<span>Sem resultado registrado.</span>}</div>{currentMeta?.raw.simulatedMembership===true&&<small>Participantes completados pela simulação.</small>}</section><nav className="cc-comp-functions" aria-label="Funções da competição">{sections.map(([key,label,Icon])=><button key={key} onClick={()=>openView(key)}><Icon size={25}/><span><b>{label}</b><small>{descriptions[key]}</small></span><ArrowRight size={17}/></button>)}</nav></main>:<main className={"lo-panel cc-comp-page"+(view==="knockout"?" cc-comp-bracket-page":"")} data-view={view}>{currentMeta?.raw.simulatedMembership===true&&<p className="lo-note">Participantes completados por classificação simulada: o DataPack não trazia a lista integral.</p>}{!ownGames.length&&<p className="lo-note">Clube confirmado. Aguardando a definição dos seus jogos.</p>}{(view==="table"&&groups.length>1||view==="games"&&groups.length>0)&&<div className="lo-groups"><label htmlFor="lo-group">Fase / grupo</label><select id="lo-group" value={view==="games"&&chosenGroup==="__all"?"__all":current?.key??""} onChange={e=>{setChosenGroup(e.target.value);setRound(0);}}>{view==="games"&&<option value="__all">Todas as fases</option>}{groups.map(g=><option key={g.key} value={g.key}>{g.phase} · {g.name}{g.ids.includes(career.clubId)?" ★":""}</option>)}</select></div>}{view==="table"&&(table.length?<><div className="lo-table-title"><b>{current?.name??"Classificação"}</b><small>{ids.length} clubes{current?.ids.includes(career.clubId)?" · Seu clube":""}</small></div><Table career={career} rows={table} zones={zones}/></>:<p className="lo-note">{rows.length?<button onClick={()=>openView("knockout")}>Ver confrontos do mata-mata ›</button>:"Aguardando a fase de entrada do clube."}</p>)}{view==="games"&&<><div className="lo-tools"><button aria-label="Rodada anterior" disabled={currentRound===rounds[0]} onClick={()=>setRound(rounds[rounds.indexOf(currentRound!)-1]??0)}><ChevronLeft size={18}/></button><b>Rodada {currentRound??"—"}</b><button aria-label="Próxima rodada" disabled={currentRound===rounds.at(-1)} onClick={()=>setRound(rounds[rounds.indexOf(currentRound!)+1]??0)}><ChevronRight size={18}/></button><button aria-pressed={ownOnly} onClick={()=>{setOwnOnly(v=>!v);setRound(0);}}>Meu clube</button></div><div className="lo-fixtures">{available.filter(f=>f.round===currentRound).map((f,i)=><MatchRow key={f.id??i} career={career} f={f}/>)}</div></>}{view==="knockout"&&<CompetitionBracket key={id} career={career} fixtures={knockout} title={titleFor(id,rows)} fullscreen/>}{view==="draw"&&<DrawShow key={id+"|"+career.season} career={career} groups={groups} rows={rows} competitionId={id} update={update}/>} {view==="stats"&&<><div className="lo-tools"><button aria-pressed={stat==="goals"} onClick={()=>setStat("goals")}>Artilharia</button><button aria-pressed={stat==="assists"} onClick={()=>setStat("assists")}>Assistências</button></div>{stats.map((p,i)=><div key={p.playerId} className="lo-stat"><span>{i+1}</span><Crest club={careerClub(career,p.clubId)} size={21}/><b>{p.player}</b><strong>{p[stat]}</strong></div>)}{!stats.length&&<p className="lo-note">Nenhum lance registrado.</p>}</>}{view==="rules"&&<div className="lo-rules"><h4>Regulamento cadastrado</h4><p>Vitória {rules?.points?.[0]??3} · Empate {rules?.points?.[1]??1} · Derrota {rules?.points?.[2]??0}</p><p>Critérios de desempate (ordem cadastrada):</p><ol>{(rules?.tiebreakers?.length?rules.tiebreakers:DEFAULT_TIEBREAKERS).map(x=><li key={x}>{({wins:"Vitórias",goalDifference:"Saldo de gols",goalsFor:"Gols marcados",awayWins:"Vitórias fora",headToHeadPoints:"Confronto direto",headToHeadGoalDifference:"Saldo no confronto direto",disciplinaryPoints:"Disciplina",drawingLots:"Sorteio",neutralPlayoff:"Jogo de desempate"} as Record<string,string>)[x]??x}{!(IMPLEMENTED_TIEBREAKERS as readonly string[]).includes(x)?" (não simulado)":""}</li>)}</ol><p>{rules?.referenceSeason?"Referência "+rules.referenceSeason:"Regulamento simulado"}. Empates não resolvidos usam ordem alfabética provisória.</p></div>}</main>}
 </section>,document.body)}</>;
}
