import {useState,useEffect,useRef} from "react";
import {Pause,Play,BarChart3,ArrowLeftRight,Swords,X,Trophy,Film,Activity,RotateCw} from "lucide-react";
import {NewPitch} from "./pitch";
import {StadiumCrowd} from "@/components/game/stadium-crowd";
import {MatchCommand} from "@/components/game/match-command";
import {ProgressLoading} from "@/components/ui/progress-loading";
import {emitFeedback} from "@/lib/presentation/feedback";
import {captureReplayFrame,openGodotReplay,godotReplayAvailable,type ReplayFrame} from "@/lib/match-new/godot-replay";
import type {MatchReport} from "@/lib/game/match-report";
import type {ClubInput,MatchFormation,MatchGoal,MatchSide,SquadInput} from "@/lib/match-new/model";
import {halfTimePending,matchResult} from "@/lib/match-new/live-session";
import {useLiveSession} from "./use-live-session";
import {MatchSheet,LiveStats,EventFeed,PlayerCondition,LiveCrest,type SheetView} from "./live-panels";
import "./match.css";
import "./aether-live.css";
import "./matchday-broadcast.css";

type Props={
 home:ClubInput;away:ClubInput;roster?:{name:string;pos?:string}[];seed:string;storageKey?:string;
 homeSquad?:SquadInput[];awaySquad?:SquadInput[];homeFormation?:MatchFormation;awayFormation?:MatchFormation;homePositions?:Record<string,{x:number;y:number}>;awayPositions?:Record<string,{x:number;y:number}>;
 tactics?:import("@/lib/game/tactics").TeamTactics;
 accelerated?:boolean;managedSide?:MatchSide;venue?:import("@/lib/match-new/model").MatchWorld["venue"];boost?:{energyDrainMult:number;halftimeEnergyBonus:number};
 onFinish:(score:{home:number;away:number;goals:MatchGoal[];squad:{id:string;energy:number;injured:boolean;injuryDays:number}[];lineupIds:string[];positions:Record<string,{x:number;y:number}>;playedMinutes?:Record<string,number>;cards?:import('@/lib/game/career').MatchDiscipline;report?:MatchReport})=>void;onClose:()=>void;
};

const periodText={PRE_MATCH:"PRÉ",FIRST_HALF:"1ºT",HALF_TIME:"INT",SECOND_HALF:"2ºT",FULL_TIME:"FIM"} as const;
export function LiveMatch(props:Props){
 const {home,away,seed,storageKey=seed,managedSide="home",onFinish,onClose}=props;
 const {world,update,dispatch,ready,state,saveKey}=useLiveSession({...props,storageKey,managedSide});
 const [radar,setRadar]=useState(false);const [sheet,setSheet]=useState<SheetView|null>(null),[selected,setSelected]=useState<{side:MatchSide;id:string}|null>(null),[replayError,setReplayError]=useState("");
 const resumeSpeed=useRef<1|2|4>(1);const wasRunning=useRef(false),finished=useRef(false),feedbackScore=useRef<number|null>(null),frames=useRef<ReplayFrame[]>([]);
 const interval=halfTimePending(world);
 const play=()=>{if(sheet||interval)return;dispatch({type:"TOGGLE"});};
 const open=(view:SheetView)=>{wasRunning.current=world.running;resumeSpeed.current=world.playbackSpeed===4?4:world.playbackSpeed===2?2:1;dispatch({type:"SPEED",speed:0});setSheet(view);};
 const closeSheet=()=>{setSheet(null);if(wasRunning.current&&!interval)dispatch({type:"SPEED",speed:props.accelerated?resumeSpeed.current:1});wasRunning.current=false;};
 const close=()=>{if(!world.finished&&(world.elapsed>0||world.running))return;if(world.finished)try{localStorage.removeItem(saveKey);}catch{}onClose();};
 useEffect(()=>{if(!ready)return;const n=world.score.home+world.score.away;if(feedbackScore.current!==null&&n>feedbackScore.current)emitFeedback("goal",storageKey+":"+n);feedbackScore.current=n;},[ready,world.score.home,world.score.away,storageKey]);
 useEffect(()=>{if(!ready||!godotReplayAvailable())return;const frame=captureReplayFrame(world);if(frames.current.at(-1)?.tick===frame.tick)frames.current[frames.current.length-1]=frame;else {frames.current.push(frame);if(frames.current.length>100)frames.current.shift();}},[ready,world]);
 useEffect(()=>{if(ready&&world.finished&&!finished.current){finished.current=true;onFinish(matchResult(world,managedSide));}},[ready,world.finished,onFinish,managedSide]);
 useEffect(()=>{const back=(e:Event)=>{e.preventDefault();if(sheet){setSheet(null);wasRunning.current=false;}else if(!world.elapsed&&!world.running&&!interval)onClose();dispatch({type:"SPEED",speed:0});};const key=(e:KeyboardEvent)=>{if(e.code==="Space"&&!sheet&&!interval&&!/INPUT|SELECT|TEXTAREA|BUTTON/.test((e.target as HTMLElement)?.tagName??"")){e.preventDefault();dispatch({type:"TOGGLE"});}};window.addEventListener("ccw-android-back",back);window.addEventListener("keydown",key);return()=>{window.removeEventListener("ccw-android-back",back);window.removeEventListener("keydown",key);};},[sheet,interval,world.elapsed,world.running,onClose,dispatch]);
 const replay=async()=>{dispatch({type:"SPEED",speed:0});setReplayError("");try{await openGodotReplay(world,frames.current);}catch{setReplayError("Replay indisponível. A partida continua salva.");}};
 const athlete=selected?world.clubs[selected.side].starters.find(p=>p.id===selected.id):undefined;
 if(!ready)return <ProgressLoading title="PREPARANDO A PARTIDA" stage="Motor de jogo"/>;
 return <div className="aether-live md26-broadcast" data-aether="live" aria-label="Partida ao vivo">
 <header className="al-header">
  <div className="al-header-top"><button aria-label="Fechar partida" onClick={close} disabled={world.running||world.elapsed>0&&!world.finished}><X size={19}/></button><span>CLUB CHAMPIONS <i/> AO VIVO</span><b data-period={state.period}>{periodText[state.period]}</b>{godotReplayAvailable()&&<button aria-label="Replay nativo" onClick={()=>void replay()}><Film size={17}/></button>}</div>
  <div className="al-scoreboard"><div className="al-team"><LiveCrest club={home}/><b title={home.name}>{home.short}</b></div><div className="al-score"><strong>{state.homeGoals}<i>:</i>{state.awayGoals}</strong><span>{String(state.minute).padStart(2,"0")}′ {world.half===2&&world.added>0?" · +"+world.added:""}</span></div><div className="al-team"><LiveCrest club={away}/><b title={away.name}>{away.short}</b></div></div>
  <div className="al-play-control">{props.accelerated&&<div className="elite-speed-controls">{([1,2,4] as const).map(speed=><button key={speed} disabled={world.finished||interval||!!sheet} aria-pressed={world.running&&world.playbackSpeed===speed} onClick={()=>dispatch({type:"SPEED",speed})}>{speed}x</button>)}</div>}<button type="button" className="al-play" aria-label={world.running?"Pausar partida":world.elapsed?"Retomar partida":"Iniciar partida"} disabled={world.finished||interval||!!sheet} onClick={play}>{world.running?<Pause size={18}/>:<Play size={18}/>}<span>{world.running?"Pausar":world.elapsed?"Retomar":"Iniciar"}</span></button></div>
 </header>
 <main className="al-main">
  <section className="al-field-card"><header><span><i data-running={world.running}/>{world.running?"AO VIVO":interval?"INTERVALO":world.finished?"ENCERRADO":"PAUSADO"}</span><b>{world.clubs[world.ball.side].short} · {state.zone}</b>{props.accelerated&&<button className="elite-radar-switch" aria-pressed={radar} onClick={()=>setRadar(v=>!v)}>{radar?"Câmera":"Radar"}</button>}</header>
   <div className="al-pitch">{radar?<svg className="elite-radar" viewBox="0 0 105 68" aria-label="Radar tático"><rect x="1" y="1" width="103" height="66" fill="#203a2d" stroke="#fff" strokeWidth=".4"/><path d="M52.5 1V67M1 15H18V53H1M104 15H87V53H104" fill="none" stroke="#fff" strokeWidth=".4"/><circle cx="52.5" cy="34" r="9" fill="none" stroke="#fff" strokeWidth=".4"/>{(["home","away"] as const).flatMap(s=>world.clubs[s].starters.filter(p=>!p.red).map(p=>{const pos=world.positions[s][p.id];return pos?<circle key={s+p.id} cx={pos.x*1.05} cy={pos.y*.68} r="1.6" fill={s==="home"?"#fff":"#a100ff"} stroke="#111" strokeWidth=".3"/>:null;}))}<circle cx={world.ball.x*1.05} cy={world.ball.y*.68} r=".9" fill="#fff" stroke="#111" strokeWidth=".2"/></svg>:<NewPitch world={world} showControls={false} speed={props.accelerated?(world.playbackSpeed??1):1} onPlayer={(side,id)=>setSelected({side,id})} onPlay={play} onTactics={()=>open("plan")}/> }</div>
   {athlete&&<div className="al-player-pop"><PlayerCondition player={athlete}/><button aria-label="Fechar jogador" onClick={()=>setSelected(null)}><X size={18}/></button></div>}
   <div className="al-mini-stats"><div><small>POSSE</small><b>{state.homePossession}% · {state.awayPossession}%</b></div><div><small>xG</small><b>{world.stats.home.xg.toFixed(2)} · {world.stats.away.xg.toFixed(2)}</b></div><div><small>CHUTES</small><b>{world.stats.home.shots} · {world.stats.away.shots}</b></div></div><div className="al-pressure" role="meter" aria-label="Pressão territorial" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(50+world.momentum/2)}><i style={{width:(50+world.momentum/2)+"%"}}/></div>
  </section>
  <section className="al-feed-card"><header><div><Activity size={16}/><h2>Lances importantes</h2></div><button onClick={()=>open("events")}>Histórico</button></header><EventFeed events={state.events.filter(e=>e.highlight).slice(-12).reverse()} clubs={world.clubs}/></section>
 </main>
 <footer className="al-actions"><button onClick={()=>open("plan")} disabled={world.finished}><Swords size={21}/><span>Tática</span></button><button onClick={()=>open("subs")} disabled={world.finished}><ArrowLeftRight size={21}/><span>Substituir <b>{world.clubs[managedSide].substitutions}</b></span></button><button onClick={()=>open("stats")}><BarChart3 size={21}/><span>Estatísticas</span></button></footer>
 <StadiumCrowd compact finished={world.finished} homeName={home.name} awayName={away.name} home={home.supporters} away={away.supporters} running={world.running&&!world.finished} minute={world.minute} homeGoals={world.score.home} awayGoals={world.score.away} chances={world.stats.home.shots+world.stats.away.shots} momentum={world.momentum}/>
 {replayError&&<p className="al-replay-error" role="alert">{replayError}</p>}
 {sheet&&!interval&&<MatchSheet key={sheet} initial={sheet} world={world} side={managedSide} dispatch={dispatch} onClose={closeSheet}/>}
 {interval&&<MatchCommand world={world} side={managedSide} initialView="advice" update={update} onClose={()=>{}} onContinue={()=>dispatch({type:"RESUME_HALF"})}/>}
 <div className="al-landscape-notice" role="status"><RotateCw size={34}/><h2>Gire o celular</h2><p>O estádio foi feito para jogar na horizontal.</p><small>A partida fica pausada até você retomar.</small></div>
 {world.finished&&!sheet&&<div className="al-finish"><section><Trophy size={36}/><small>AETHER / APITO FINAL</small><h2>{home.short} {state.homeGoals} : {state.awayGoals} {away.short}</h2><LiveStats world={world}/><button onClick={close}>Voltar à carreira</button></section></div>}
 </div>;
}
