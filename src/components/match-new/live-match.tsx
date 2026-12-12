import "@/components/ui/future-console.css";
import {momentumPresentation} from "@/lib/presentation/view-model";
import {emitFeedback} from "@/lib/presentation/feedback";
import {FORMATIONS,formationSlots,normalizeFormation} from "@/lib/game/player-positions";
import { captureReplayFrame, openGodotReplay, godotReplayAvailable, type ReplayFrame } from "@/lib/match-new/godot-replay";
import type { MatchReport } from "@/lib/game/match-report";
import { useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, Pause, Play, Trophy, Users, Swords, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NewPitch } from "@/components/match-new/pitch";
import { TacticalEditor } from "@/components/game/tactical-editor";
import {StadiumCrowd} from "@/components/game/stadium-crowd";
import {MatchCommand,halfTimePending} from "@/components/game/match-command";
import "@/components/match-new/match.css";
import { advanceMatchBatch, buildClub, buildSquad, createWorld, swapMatchSlots, setMatchTactic, substituteMatch } from "@/lib/match-new/simulation";
import type { ClubInput, MatchFormation, MatchGoal, MatchMood, MatchSide, MatchWorld, SquadInput } from "@/lib/match-new/model";

type Props={
 home:ClubInput;away:ClubInput;roster?:{name:string;pos?:string}[];seed:string;storageKey?:string;
 homeSquad?:SquadInput[];awaySquad?:SquadInput[];homeFormation?:MatchFormation;awayFormation?:MatchFormation;homePositions?:Record<string,{x:number;y:number}>;awayPositions?:Record<string,{x:number;y:number}>;
 tactics?:import("@/lib/game/tactics").TeamTactics;
 managedSide?:MatchSide;boost?:{energyDrainMult:number;halftimeEnergyBonus:number};
 onFinish:(score:{home:number;away:number;goals:MatchGoal[];squad:{id:string;energy:number;injured:boolean;injuryDays:number}[];lineupIds:string[];positions:Record<string,{x:number;y:number}>;playedMinutes?:Record<string,number>;cards?:import('@/lib/game/career').MatchDiscipline;report?:MatchReport})=>void;onClose:()=>void;
};
const formations=FORMATIONS;
const moods:MatchMood[]=["defensiva","equilibrada","ofensiva"];
type Tab="lances"|"times"|"tática"|"elenco"|"dados";
const fmt=(n:number)=>String(Math.floor(n)).padStart(2,"0");

export function LiveMatch({home,away,seed,storageKey=seed,homeSquad,awaySquad,roster,homeFormation,awayFormation,homePositions,awayPositions,managedSide="home",boost,tactics,onFinish,onClose}:Props){
 const initial=useMemo(()=>{
  const legacyRoster=(roster??[]).map((p,i)=>({id:seed+"-roster-"+i,name:p.name,pos:(p.pos??"ATA") as SquadInput["pos"],rating:home.rating}));
  const h=buildClub(home,buildSquad(seed+"-home",home.rating,homeSquad??legacyRoster),homeFormation??"4-3-3",boost);
  const a=buildClub(away,buildSquad(seed+"-away",away.rating,awaySquad??[]),awayFormation??"4-4-2");
  const world=createWorld(h,a,seed,managedSide);
  if(tactics){const club=world.clubs[managedSide];club.tactics=tactics;club.mentality=tactics.mentality;club.pressing=tactics.pressing==="alta"?2:tactics.pressing==="baixa"?0:1;}
  Object.assign(world.clubs.home.anchors,homePositions??{});Object.assign(world.clubs.away.anchors,awayPositions??{});
  (["home","away"] as MatchSide[]).forEach(side=>world.clubs[side].starters.forEach(p=>{const a=world.clubs[side].anchors[p.id];if(a){const x=side==="home"?a.x:100-a.x;world.positions[side][p.id]={x,y:a.y,tx:x,ty:a.y,facing:side==="home"?1:-1};}}));
  return world;
 },[home,away,seed,homeSquad,awaySquad,roster,homeFormation,awayFormation,homePositions,awayPositions,managedSide,boost,tactics]);
 const [world,setWorld]=useState<MatchWorld>(initial);
 const [tab,setTab]=useState<Tab>("lances");
 const [command,setCommand]=useState<"lineup"|"plan"|"individual"|null>(null);
 const openCommand=(view:"lineup"|"plan"|"individual")=>{setWorld(w=>({...w,running:false}));setCommand(view);};
 const [started,setStarted]=useState(false);
 const [selected,setSelected]=useState<{side:MatchSide;id:string}|null>(null);
 const [subOut,setSubOut]=useState<string|null>(null);
 const [tacticalSelected,setTacticalSelected]=useState<string|null>(null);
 const [restored,setRestored]=useState(false);
 const finished=useRef(false);
 const feedbackScore=useRef<number|null>(null);
 useEffect(()=>{if(!restored)return;const n=world.score.home+world.score.away;if(feedbackScore.current!==null&&n>feedbackScore.current)emitFeedback("goal",storageKey+":"+n);feedbackScore.current=n;},[restored,world.score.home,world.score.away,storageKey]);
 const replayFrames=useRef<ReplayFrame[]>([]);
 const [replayError,setReplayError]=useState("");
 useEffect(()=>{replayFrames.current=[];},[storageKey]);
 useEffect(()=>{if(!restored)return;const frame=captureReplayFrame(world);const frames=replayFrames.current;if(frames.at(-1)?.tick===frame.tick){frames[frames.length-1]=frame;}else{frames.push(frame);if(frames.length>100)frames.shift();}},[world,restored]);
 const launchReplay=async()=>{setReplayError("");setWorld(w=>({...w,running:false}));try{await openGodotReplay(world,replayFrames.current);}catch{setReplayError("Não foi possível abrir o replay nativo. A partida original continua disponível.");}};
 const selectedPlayer=selected?world.clubs[selected.side].starters.find(p=>p.id===selected.id):null;
 const key="cc-match-v3:"+storageKey;
 const latestWorld=useRef(world);latestWorld.current=world;
 useEffect(()=>{const pause=()=>{const paused={...latestWorld.current,running:false};try{localStorage.setItem(key,JSON.stringify(paused));}catch{}setWorld(w=>({...w,running:false}));};const visibility=()=>{if(document.hidden)pause();};const back=(event:Event)=>{event.preventDefault();pause();if(!latestWorld.current.elapsed&&!latestWorld.current.running)onClose();};window.addEventListener("ccw-app-pause",pause);window.addEventListener("ccw-android-back",back);document.addEventListener("visibilitychange",visibility);return()=>{window.removeEventListener("ccw-app-pause",pause);window.removeEventListener("ccw-android-back",back);document.removeEventListener("visibilitychange",visibility);};},[key,onClose]);

 useEffect(()=>{
  try{const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw) as MatchWorld;if(parsed?.clubs&&parsed?.ball&&parsed?.positions){(["home","away"] as MatchSide[]).forEach(side=>{const club=parsed.clubs[side];club.formation=normalizeFormation(club.formation);const slots=formationSlots(club.formation);club.anchors=Object.fromEntries(club.starters.map((p,i)=>[p.id,{...slots[i]!.point}]));});parsed.running=false;setWorld(parsed);setStarted(parsed.elapsed>0);}}}catch{}
  setRestored(true);
 },[key]);
 useEffect(()=>{if(restored&&(!world.running||world.elapsed%18===0)){try{localStorage.setItem(key,JSON.stringify({...world,running:false}));}catch{}}},[world,restored,key]);
 useEffect(()=>{
  if(!world.running||world.finished)return;
  const timer=window.setInterval(()=>setWorld(w=>{return advanceMatchBatch(w,1);}),85);
  return()=>window.clearInterval(timer);
 },[world.running,world.finished]);
 useEffect(()=>{
  if(world.finished&&!finished.current){finished.current=true;
 const total=world.stats.home.possession+world.stats.away.possession||1;
 const homePoss=Math.round(world.stats.home.possession/total*100);
 const report:MatchReport={version:1,mode:"live",shots:world.shotHistory,home:{...world.stats.home,possession:homePoss,formation:world.clubs.home.formation},away:{...world.stats.away,possession:100-homePoss,formation:world.clubs.away.formation}};
 onFinish({home:world.score.home,away:world.score.away,goals:world.goals,report,squad:[...world.clubs[managedSide].starters,...world.clubs[managedSide].bench].map(p=>({id:p.id,energy:Math.round(p.energy),injured:p.injured,injuryDays:p.injuryDays??0})),lineupIds:world.clubs[managedSide].starters.map(p=>p.id),positions:world.clubs[managedSide].anchors,playedMinutes:Object.fromEntries(Object.entries(world.playingTicks??{}).map(([id,ticks])=>[id,Math.round(ticks/18)])),cards:Object.fromEntries([...world.clubs[managedSide].starters,...world.clubs[managedSide].bench].filter(p=>p.yellow||p.red).map(p=>[p.id,{yellow:p.yellow,red:p.red}]))});}
 },[world.finished,onFinish]);
 useEffect(()=>{
  const handler=(e:KeyboardEvent)=>{if(e.code==="Space"){e.preventDefault();setWorld(w=>halfTimePending(w)?w:({...w,running:!w.running&&!w.finished}));}};
  window.addEventListener("keydown",handler);return()=>window.removeEventListener("keydown",handler);
 },[]);
 const play=()=>{if(command)return;setStarted(true);setWorld(w=>halfTimePending(w)?w:({...w,running:!w.running&&!w.finished}));};

 const changeMood=(v:MatchMood)=>setWorld(w=>setMatchTactic(w,managedSide,{mentality:v}));
 const changeFormation=(v:MatchFormation)=>setWorld(w=>setMatchTactic(w,managedSide,{formation:v}));
 const changePress=(v:number)=>setWorld(w=>setMatchTactic(w,managedSide,{pressing:v}));
 const close=()=>{if(world.running||(started&&!world.finished))return;if(world.finished)localStorage.removeItem(key);onClose();};
 const total=world.stats.home.possession+world.stats.away.possession||1;
 const poss=Math.round(world.stats.home.possession/total*100);
 const time=world.minute;
 if(!restored)return null;
 return <div className="ccn-overlay">
  <div className="cc95-broadcast ccn-shell arena-broadcast reboot-broadcast cc-mobile-broadcast cc-fc-broadcast">
   
   <header className="ccn-score ccn-broadcast-score">
    <button className="ccn-close" onClick={close} disabled={world.running||(started&&!world.finished)} aria-label="Fechar"><X size={18}/></button>
    <div className="ccn-score-clock"><span>{world.finished?"FIM DE JOGO":!world.running&&world.minute===45?"INTERVALO":world.minute===0?"PRÉ-JOGO":"AO VIVO"}</span><b>{world.minute===0?"00′":fmt(time)+"′"}</b><small>{world.half===1?"1º TEMPO":"2º TEMPO"}{world.added>0?" · +"+world.added:""}</small></div>
    <div className="ccn-club"><i style={{background:home.color}}/>{home.name}</div>
    <div className="ccn-score-mid"><strong>{world.score.home} <small>:</small> {world.score.away}</strong><span>{world.finished?"APITO FINAL":!world.running&&world.minute===45?"INTERVALO":world.minute===0?"AGUARDANDO INÍCIO":fmt(time)+"′"}</span></div>
    <div className="ccn-club ccn-away">{away.name}<i style={{background:away.color}}/></div>
   </header>
   <div className="arena-live-view nx-live-field"><div className="nx-live-indicators"><span><b>{poss}%</b> POSSE</span><span><b>{world.stats.home.shots}–{world.stats.away.shots}</b> CHUTES</span><span><b>{world.clubs[managedSide].substitutions}</b> TROCAS</span></div><div className="ccn-momentum" role="meter" aria-label="Pressão territorial" aria-valuemin={0} aria-valuemax={100} aria-valuenow={momentumPresentation(world.momentum).home} title={Math.abs(world.momentum)<15?"Equilíbrio territorial":world.momentum>0?home.name+" pressiona":away.name+" pressiona"}><i style={{width:`${50+world.momentum/2}%`,transition:"width 250ms linear"}}/></div>
   <NewPitch world={world} onPlayer={(side,id)=>setSelected({side,id})} onPlay={play} onTactics={()=>openCommand("plan")}/>
   
   {selectedPlayer&&selected&&<div className="ccn-player-card"><b>{selectedPlayer.name}</b><span>{selectedPlayer.role} · {selectedPlayer.rating} GER · {Math.round(selectedPlayer.energy)}% energia · {Math.round(selectedPlayer.fatigue??0)}% fadiga · Nota {selectedPlayer.ratingMatch.toFixed(1)}</span><button onClick={()=>setSelected(null)}>×</button></div>}
   <StadiumCrowd compact finished={world.finished} homeName={home.name} awayName={away.name} home={home.supporters} away={away.supporters} running={world.running&&!world.finished} minute={world.minute} homeGoals={world.score.home} awayGoals={world.score.away} chances={world.stats.home.shots+world.stats.away.shots} momentum={world.momentum}/>
   <div className="ccn-control-row">
    <Button onClick={play} disabled={world.finished} className="ccn-play">{world.running?<Pause/>:<Play/>}{world.running?"PAUSAR":started?"RETOMAR":"COMEÇAR"}</Button>

    {godotReplayAvailable()&&<Button variant="outline" onClick={()=>void launchReplay()} title="Replay nativo Godot">Replay</Button>}
    <div className="ccn-possession"><span>{poss}%</span><i><b style={{width:poss+"%"}}/></i><span>{100-poss}%</span></div>
   </div>{replayError&&<small role="alert">{replayError}</small>}
   </div><aside className="arena-live-side nx-live-command"><header className="nx-live-heading"><span>NEXUS / AO VIVO</span><b>{tab==="lances"?"Linha do tempo":tab==="times"?"Escalações":tab==="tática"?"Plano tático":tab==="elenco"?"Substituições":"Estatísticas"}</b></header><nav className="ccn-tabs">
    {([["lances",MessageSquare,"LANCES"],["times",Users,"TIMES"],["tática",Swords,"TÁTICA"],["elenco",Users,"ELENCO"],["dados",BarChart3,"ESTATÍSTICAS"]] as const).map(([id,Icon,label])=><button key={id} className={tab===id?"active":""} onClick={()=>{if(id==="tática")openCommand("plan");else if(id==="elenco")openCommand("lineup");else setTab(id);}}><Icon size={16}/>{label}</button>)}
   </nav>
   <section className="ccn-panel">
    {tab==="lances"&&<ol className="ccn-feed">{world.events.slice(0,30).map(e=><li key={e.id}><time>{e.minute}′</time><span className="nx-live-event-dot"/><span>{e.text}</span></li>)}</ol>}
    {tab==="times"&&<div className="ccw-lineups">{(["home","away"] as const).map(side=><section key={side}><h4>{world.clubs[side].name} · {world.clubs[side].formation}</h4>{world.clubs[side].starters.map(p=><div className="ccw-lineup-row" key={p.id}><span>{p.role}</span><b>{p.name}</b><small>{p.rating}</small></div>)}</section>)}</div>}
    {tab==="tática"&&<div className="ccn-tactics">
      <div><label>FORMAÇÃO</label><div className="ccn-options">{formations.map(f=><button key={f} className={world.clubs[managedSide].formation===f?"active":""} onClick={()=>changeFormation(f)}>{f}</button>)}</div></div>
      <div><label>POSTURA</label><div className="ccn-options">{moods.map(m=><button key={m} className={world.clubs[managedSide].mentality===m?"active":""} onClick={()=>changeMood(m)}>{m}</button>)}</div></div>
      <div><label>PRESSÃO</label><div className="ccn-options">{["BAIXA","MÉDIA","ALTA"].map((m,i)=><button key={m} className={world.clubs[managedSide].pressing===i?"active":""} onClick={()=>changePress(i)}>{m}</button>)}</div></div>
    </div>}
    {tab==="elenco"&&<div className="ccn-live-tactics">
      <TacticalEditor title={world.clubs[managedSide].name+" · "+world.clubs[managedSide].formation} formation={world.clubs[managedSide].formation} players={world.clubs[managedSide].starters.map(p=>({id:p.id,name:p.name,pos:p.role,role:p.naturalRole,secondaryRoles:p.secondaryRoles,positionUnknown:p.positionUnknown,rating:p.rating,number:p.number,energy:p.energy,injured:p.injured}))} bench={world.clubs[managedSide].bench.filter(p=>!world.clubs[managedSide].replacedIds?.includes(p.id)).map(p=>({id:p.id,name:p.name,pos:p.role,role:p.naturalRole,secondaryRoles:p.secondaryRoles,positionUnknown:p.positionUnknown,rating:p.rating,number:p.number,energy:p.energy,injured:p.injured}))} positions={world.clubs[managedSide].anchors} onSwap={(a,b)=>setWorld(w=>swapMatchSlots(w,managedSide,a,b))} onSubstitute={(outId,inId)=>setWorld(w=>substituteMatch(w,managedSide,outId,inId))}/>
      <div className="ccn-sub-box"><h4>SUBSTITUIÇÕES · {world.clubs[managedSide].substitutions} RESTANTES</h4><p>As alterações feitas aqui entram diretamente na partida.</p></div>
    </div>}
    {tab==="dados"&&<div className="ccn-stats">{(["home","away"] as MatchSide[]).map(side=><div key={side}><h4>{world.clubs[side].name}</h4><p>Finalizações <b>{world.stats[side].shots}</b></p><p>No alvo <b>{world.stats[side].target}</b></p><p>Passes <b>{world.stats[side].completedPasses}/{world.stats[side].passes}</b></p><p>Desarmes <b>{world.stats[side].tackles}</b></p><p>Faltas <b>{world.stats[side].fouls}</b></p><p>Defesas <b>{world.stats[side].saves??0}</b></p><p>Impedimentos <b>{world.stats[side].offsides??0}</b></p><p>Amarelos / vermelhos <b>{world.stats[side].yellows??0} / {world.stats[side].reds??0}</b></p><p>Gols esperados <b>{world.stats[side].xg.toFixed(2)}</b></p></div>)}</div>}
   </section></aside>
   {(halfTimePending(world)||command)&&!world.finished&&<MatchCommand key={command??"interval"} world={world} side={managedSide} initialView={command??"advice"} update={setWorld} onClose={()=>setCommand(null)} onContinue={()=>{setCommand(null);setWorld(w=>({...w,halftimeReviewed:true,running:true}));}}/>}
   {world.finished&&<div className="ccn-result nx-final-result"><Trophy/><small>NEXUS / RESULTADO FINAL</small><b>PARTIDA ENCERRADA</b><strong>{home.short} {world.score.home} x {world.score.away} {away.short}</strong><div className="nx-final-stats"><span>Posse {poss}% – {100-poss}%</span><span>Chutes {world.stats.home.shots} – {world.stats.away.shots}</span></div><Button onClick={close}>VOLTAR À CARREIRA</Button></div>}
  </div>
 </div>;
}
