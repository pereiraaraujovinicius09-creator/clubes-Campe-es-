import "@/components/aether/sharingan-results.css";
import "@/components/aether/sharingan-matchday.css";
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


type Props={
 home:ClubInput;away:ClubInput;roster?:{name:string;pos?:string}[];seed:string;storageKey?:string;
 homeSquad?:SquadInput[];awaySquad?:SquadInput[];homeFormation?:MatchFormation;awayFormation?:MatchFormation;homePositions?:Record<string,{x:number;y:number}>;awayPositions?:Record<string,{x:number;y:number}>;
 tactics?:import("@/lib/game/tactics").TeamTactics;
 managedSide?:MatchSide;venue?:import("@/lib/match-new/model").MatchWorld["venue"];boost?:{energyDrainMult:number;halftimeEnergyBonus:number};
 onFinish:(score:{home:number;away:number;goals:MatchGoal[];squad:{id:string;energy:number;injured:boolean;injuryDays:number}[];lineupIds:string[];positions:Record<string,{x:number;y:number}>;playedMinutes?:Record<string,number>;cards?:import('@/lib/game/career').MatchDiscipline;report?:MatchReport})=>void;onClose:()=>void;
};

const periodText={PRE_MATCH:"PRÉ",FIRST_HALF:"1ºT",HALF_TIME:"INT",SECOND_HALF:"2ºT",FULL_TIME:"FIM"} as const;
export function LiveMatch(props:Props){
 const {home,away,seed,storageKey=seed,managedSide="home",onFinish,onClose}=props;
 const {world,update,dispatch,ready,state,saveKey}=useLiveSession({...props,storageKey,managedSide});
 const [sheet,setSheet]=useState<SheetView|null>(null),[selected,setSelected]=useState<{side:MatchSide;id:string}|null>(null),[replayError,setReplayError]=useState("");
 const wasRunning=useRef(false),finished=useRef(false),feedbackScore=useRef<number|null>(null),frames=useRef<ReplayFrame[]>([]);
 const interval=halfTimePending(world);
 const play=()=>{if(sheet||interval)return;dispatch({type:"TOGGLE"});};
 const open=(view:SheetView)=>{wasRunning.current=world.running;dispatch({type:"SPEED",speed:0});setSheet(view);};
 const closeSheet=()=>{setSheet(null);if(wasRunning.current&&!interval)dispatch({type:"SPEED",speed:1});wasRunning.current=false;};
 const close=()=>{if(!world.finished&&(world.elapsed>0||world.running))return;if(world.finished)try{localStorage.removeItem(saveKey);}catch{}onClose();};
 useEffect(()=>{if(!ready)return;const n=world.score.home+world.score.away;if(feedbackScore.current!==null&&n>feedbackScore.current)emitFeedback("goal",storageKey+":"+n);feedbackScore.current=n;},[ready,world.score.home,world.score.away,storageKey]);
 useEffect(()=>{if(!ready)return;const frame=captureReplayFrame(world);if(frames.current.at(-1)?.tick===frame.tick)frames.current[frames.current.length-1]=frame;else {frames.current.push(frame);if(frames.current.length>100)frames.current.shift();}},[ready,world]);
 useEffect(()=>{if(ready&&world.finished&&!finished.current){finished.current=true;const result=matchResult(world,managedSide);if(frames.current.length>=2)result.report.clip={home:{name:world.clubs.home.name,color:world.clubs.home.color},away:{name:world.clubs.away.name,color:world.clubs.away.color},frames:frames.current.slice(-60)};onFinish(result);}},[ready,world.finished,onFinish,managedSide]);
 useEffect(()=>{const back=(e:Event)=>{e.preventDefault();if(sheet){setSheet(null);wasRunning.current=false;}else if(!world.elapsed&&!world.running&&!interval)onClose();dispatch({type:"SPEED",speed:0});};const key=(e:KeyboardEvent)=>{if(e.code==="Space"&&!sheet&&!interval&&!/INPUT|SELECT|TEXTAREA|BUTTON/.test((e.target as HTMLElement)?.tagName??"")){e.preventDefault();dispatch({type:"TOGGLE"});}};window.addEventListener("ccw-android-back",back);window.addEventListener("keydown",key);return()=>{window.removeEventListener("ccw-android-back",back);window.removeEventListener("keydown",key);};},[sheet,interval,world.elapsed,world.running,onClose,dispatch]);
 const replay=async()=>{dispatch({type:"SPEED",speed:0});setReplayError("");try{await openGodotReplay(world,frames.current);}catch{setReplayError("Replay indisponível. A partida continua salva.");}};
 const athlete=selected?world.clubs[selected.side].starters.find(p=>p.id===selected.id):undefined;
 if(!ready)return <ProgressLoading title="PREPARANDO A PARTIDA" stage="Motor de jogo"/>;
 return <div className="aether-live sg-live" data-sharingan-screen="live-match" data-aether="live" aria-label="Partida ao vivo">
 <header className="al-header">
  <div className="al-header-top"><button aria-label="Fechar partida" onClick={close} disabled={world.running||world.elapsed>0&&!world.finished}><X size={19}/></button><span><small>BLUE ECLIPSE</small><i/> {world.running?"AO VIVO":interval?"INTERVALO":world.finished?"ENCERRADO":"PAUSADO"}</span><b data-period={state.period}>{periodText[state.period]}</b>{godotReplayAvailable()&&<button aria-label="Replay nativo" onClick={()=>void replay()}><Film size={17}/></button>}</div>
  <div className="al-scoreboard"><div className="al-team"><LiveCrest club={home}/><b title={home.name}>{home.short}</b></div><div className="al-score"><strong>{state.homeGoals}<i>:</i>{state.awayGoals}</strong><span>{String(state.minute).padStart(2,"0")}′ {world.half===2&&world.added>0?" · +"+world.added:""}</span></div><div className="al-team"><LiveCrest club={away}/><b title={away.name}>{away.short}</b></div></div>
  <div className="al-play-control"><button type="button" className="al-play" aria-label={world.running?"Pausar partida":world.elapsed?"Retomar partida":"Iniciar partida"} disabled={world.finished||interval||!!sheet} onClick={play}>{world.running?<Pause size={18}/>:<Play size={18}/>}<span>{world.running?"Pausar":world.elapsed?"Retomar":"Iniciar"}</span></button></div>
 </header>
 <main className="al-main">
  <section className="al-field-card"><header><span><i data-running={world.running}/>{world.running?"AO VIVO":interval?"INTERVALO":world.finished?"ENCERRADO":"PAUSADO"}</span><b>{world.clubs[world.ball.side].short} · {state.zone}</b></header>
   <div className="al-pitch"><NewPitch world={world} showControls={false} speed={1} onPlayer={(side,id)=>setSelected({side,id})} onPlay={play} onTactics={()=>open("plan")}/></div>
   {athlete&&<div className="al-player-pop"><PlayerCondition player={athlete}/><button aria-label="Fechar jogador" onClick={()=>setSelected(null)}><X size={18}/></button></div>}

  </section>
  <aside className="al-feed-card sg-live-desk"><div className="sg-live-readout"><small>LEITURA DA PARTIDA</small>   <div className="al-mini-stats"><div><small>POSSE</small><b>{state.homePossession}% · {state.awayPossession}%</b></div><div><small>xG</small><b>{world.stats.home.xg.toFixed(2)} · {world.stats.away.xg.toFixed(2)}</b></div><div><small>CHUTES</small><b>{world.stats.home.shots} · {world.stats.away.shots}</b></div></div><div className="al-pressure" role="meter" aria-label="Pressão territorial" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(50+world.momentum/2)}><i style={{width:(50+world.momentum/2)+"%"}}/></div></div><header><div><Activity size={16}/><h2>Lances importantes</h2></div><button onClick={()=>open("events")}>Histórico</button></header><EventFeed events={state.events.filter(e=>e.highlight).slice(-12).reverse()} clubs={world.clubs}/></aside>
 </main>
 <footer className="al-actions"><span className="sg-live-command"><small>COMANDO TÉCNICO</small><b>{world.clubs[managedSide].short}</b></span><button onClick={()=>open("plan")} disabled={world.finished}><Swords size={21}/><span>Tática</span></button><button onClick={()=>open("subs")} disabled={world.finished}><ArrowLeftRight size={21}/><span>Substituir <b>{world.clubs[managedSide].substitutions}</b></span></button><button onClick={()=>open("stats")}><BarChart3 size={21}/><span>Estatísticas</span></button></footer>
 <StadiumCrowd compact finished={world.finished} homeName={home.name} awayName={away.name} home={home.supporters} away={away.supporters} running={world.running&&!world.finished} minute={world.minute} homeGoals={world.score.home} awayGoals={world.score.away} chances={world.stats.home.shots+world.stats.away.shots} momentum={world.momentum}/>
 {replayError&&<p className="al-replay-error" role="alert">{replayError}</p>}
 {sheet&&!interval&&<MatchSheet key={sheet} initial={sheet} world={world} side={managedSide} dispatch={dispatch} onClose={closeSheet}/>}
 {interval&&<MatchCommand world={world} side={managedSide} initialView="advice" update={update} onClose={()=>{}} onContinue={()=>dispatch({type:"RESUME_HALF"})}/>}
 <div className="al-landscape-notice" role="status"><RotateCw size={34}/><h2>Gire o celular</h2><p>O estádio foi feito para jogar na horizontal.</p><small>A partida fica pausada até você retomar.</small></div>
 {world.finished&&!sheet&&<div className="al-finish sg-final-backdrop"><section className="sg-final-report" data-sharingan-screen="match-result" role="dialog" aria-modal="true" aria-label="Resultado final"><header><Trophy size={22}/><div><small>BLUE ECLIPSE / APITO FINAL</small><h2>Relatório da partida</h2></div></header><div className="sg-final-desk"><aside className="sg-final-score"><small>RESULTADO FINAL</small><div><LiveCrest club={home}/><b>{home.name}</b></div><strong>{state.homeGoals} : {state.awayGoals}</strong><div><LiveCrest club={away}/><b>{away.name}</b></div><small>{state.homeGoals===state.awayGoals?"Empate":(state.homeGoals>state.awayGoals?home.name:away.name)+" venceu no placar do jogo"}</small></aside><article className="sg-final-stats"><h3>Estatísticas do confronto</h3><LiveStats world={world}/></article></div><footer><button onClick={close}>Voltar à carreira</button></footer></section></div>}
 </div>;
}
