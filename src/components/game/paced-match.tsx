import {useEffect,useMemo,useRef,useState} from "react";
import {Pause,Play,ArrowLeft} from "lucide-react";
import {Button} from "@/components/ui/button";
import type {MatchReport} from "@/lib/game/match-report";
import type {Goal} from "@/lib/game/seasons";
import {QUICK_MATCH_MS,matchMinute,visibleMatchStats} from "@/lib/game/season-pace";
import {StadiumCrowd} from "./stadium-crowd";
import type {SupportersProfile} from "@/lib/game/supporters";
import type {Club} from "@/lib/game/clubs";
import {Crest} from "./onboarding";
import "./quick-match.css";

type ScoreProps = {home: Club; away: Club; hg: number; ag: number};
export function QuickScore({home,away,hg,ag}: ScoreProps) {
 return <div className="be-quick-score">
  <div><b>{home.name}</b><Crest club={home} size={38}/></div>
  <strong>{hg} <i>×</i> {ag}</strong>
  <div><Crest club={away} size={38}/><b>{away.name}</b></div>
 </div>;
}

type Props={home:Club;away:Club;homeSupporters?:SupportersProfile;awaySupporters?:SupportersProfile;report:MatchReport;goals:Goal[];onComplete:()=>void;onCancel:()=>void};
export function PacedMatch({home,away,homeSupporters,awaySupporters,report,goals,onComplete,onCancel}:Props){
 const [elapsed,setElapsed]=useState(0),[paused,setPaused]=useState(false);
 const done=useRef(false),complete=useRef(onComplete);complete.current=onComplete;
 const shots=useMemo(()=>[...(report.shots??[])].sort((a,b)=>a.minute-b.minute),[report]);
 const minute=matchMinute(elapsed),stats=visibleMatchStats(shots,minute);
 useEffect(()=>{
  if(paused||elapsed>=QUICK_MATCH_MS)return;
  let previous=performance.now();
  const timer=window.setInterval(()=>{
    const now=performance.now(),delta=Math.min(250,Math.max(0,now-previous));previous=now;
    if(!document.hidden)setElapsed(t=>Math.min(QUICK_MATCH_MS,t+delta));
  },100);
  return()=>window.clearInterval(timer);
 },[paused,elapsed>=QUICK_MATCH_MS]);
 useEffect(()=>{if(elapsed>=QUICK_MATCH_MS&&!done.current){done.current=true;complete.current();}},[elapsed]);
 const events=stats.visible.map((shot,i)=>({...shot,key:i})).slice(-7).reverse();
 return <div className="cc-quick-result-overlay"><section className="cc-quick-result cc-paced-match be-quick" role="dialog" aria-label="Simulação da partida" aria-modal="true">
  <header><span>{paused?"Partida pausada":"Simulação ao vivo"}</span>
   <b>{minute}′ <small>{minute<45?"1º tempo":"2º tempo"}</small></b>
  </header>
  <QuickScore home={home} away={away} hg={stats.home.goals} ag={stats.away.goals}/>
  <StadiumCrowd homeName={home.name} awayName={away.name} {...(homeSupporters?{home:homeSupporters}:{})} {...(awaySupporters?{away:awaySupporters}:{})} running={!paused&&minute<90} minute={minute} homeGoals={stats.home.goals} awayGoals={stats.away.goals} chances={stats.visible.length}/>
  <div className="cc-paced-track" role="progressbar" aria-label="Tempo da partida" aria-valuemin={0} aria-valuemax={90} aria-valuenow={minute}><i style={{width:minute/90*100+"%"}}/></div>
  <div className="be-quick-body">
  <div className="cc-result-stats"><div><b>{stats.home.shots}</b><span>Finalizações</span><b>{stats.away.shots}</b></div><div><b>{stats.home.onTarget}</b><span>No alvo</span><b>{stats.away.onTarget}</b></div><div><b>{stats.home.xg.toFixed(2)}</b><span>xG</span><b>{stats.away.xg.toFixed(2)}</b></div></div>
  <div className="cc-paced-feed"><b>LANCES DA PARTIDA</b>{events.length?events.map(e=><p key={e.key}><time>{e.minute}′</time><span>{e.side==="home"?home.name:away.name} · {e.outcome==="goal"?"GOL!":e.outcome==="saved"?"Defesa do goleiro":"Finalização para fora"}</span></p>):<p>A bola está rolando. Aguardando as primeiras chances.</p>}{goals.filter(g=>g.minute<=minute).slice(-3).map((g,i)=><p key={"goal-"+i}><time>{g.minute}′</time><span>⚽ {g.player}</span></p>)}</div>
  </div>
  <footer><small>O jogo salva o resultado no apito final.</small>
  <div className="cc-paced-actions"><Button variant="outline" onClick={onCancel}><ArrowLeft size={16}/> Voltar</Button><Button onClick={()=>setPaused(p=>!p)}>{paused?<Play size={16}/>:<Pause size={16}/>} {paused?"Retomar":"Pausar"}</Button></div>
  </footer>
 </section></div>;
}
