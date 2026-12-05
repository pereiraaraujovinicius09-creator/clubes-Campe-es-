import { useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, Pause, Play, SkipForward, Trophy, Users, Swords, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NewPitch } from "@/components/match-new/pitch";
import "@/components/match-new/match.css";
import { advanceMatch, buildClub, buildSquad, createWorld, moveMatchPlayer, setMatchTactic, substituteMatch } from "@/lib/match-new/simulation";
import type { ClubInput, MatchFormation, MatchGoal, MatchMood, MatchSide, MatchWorld, SquadInput } from "@/lib/match-new/model";

type Props={
 home:ClubInput;away:ClubInput;roster?:{name:string;pos?:string}[];seed:string;storageKey?:string;
 homeSquad?:SquadInput[];awaySquad?:SquadInput[];homeFormation?:MatchFormation;awayFormation?:MatchFormation;
 managedSide?:MatchSide;boost?:{energyDrainMult:number;halftimeEnergyBonus:number};
 onFinish:(score:{home:number;away:number;goals:MatchGoal[];squad:{id:string;energy:number;injured:boolean;injuryDays:number}[];lineupIds:string[]})=>void;onClose:()=>void;
};
const formations:MatchFormation[]=["4-3-3","4-4-2","3-5-2","5-3-2"];
const moods:MatchMood[]=["defensiva","equilibrada","ofensiva"];
type Tab="lances"|"tática"|"elenco"|"dados";
const fmt=(n:number)=>String(Math.floor(n)).padStart(2,"0");

export function LiveMatch({home,away,seed,storageKey=seed,homeSquad,awaySquad,roster,homeFormation,awayFormation,managedSide="home",boost,onFinish,onClose}:Props){
 const initial=useMemo(()=>{
  const legacyRoster=(roster??[]).map((p,i)=>({id:seed+"-roster-"+i,name:p.name,pos:(p.pos??"ATA") as SquadInput["pos"],rating:home.rating}));
  const h=buildClub(home,buildSquad(seed+"-home",home.rating,homeSquad??legacyRoster),homeFormation??"4-3-3",boost);
  const a=buildClub(away,buildSquad(seed+"-away",away.rating,awaySquad??[]),awayFormation??"4-4-2");
  return createWorld(h,a,seed,managedSide);
 },[home,away,seed,homeSquad,awaySquad,roster,homeFormation,awayFormation,managedSide,boost]);
 const [world,setWorld]=useState<MatchWorld>(initial);
 const [tab,setTab]=useState<Tab>("lances");
 const [speed,setSpeed]=useState(1);
 const [started,setStarted]=useState(false);
 const [selected,setSelected]=useState<{side:MatchSide;id:string}|null>(null);
 const [subOut,setSubOut]=useState<string|null>(null);
 const [tacticalSelected,setTacticalSelected]=useState<string|null>(null);
 const [restored,setRestored]=useState(false);
 const finished=useRef(false);
 const selectedPlayer=selected?world.clubs[selected.side].starters.find(p=>p.id===selected.id):null;
 const key="cc-match-v3:"+storageKey;

 useEffect(()=>{
  try{const raw=localStorage.getItem(key);if(raw){const parsed=JSON.parse(raw) as MatchWorld;if(parsed?.clubs&&parsed?.ball&&parsed?.positions){parsed.running=false;setWorld(parsed);setStarted(parsed.elapsed>0);}}}catch{}
  setRestored(true);
 },[key]);
 useEffect(()=>{if(restored&&(!world.running||world.elapsed%18===0)){try{localStorage.setItem(key,JSON.stringify({...world,running:false}));}catch{}}},[world,restored,key]);
 useEffect(()=>{
  if(!world.running||world.finished)return;
  const timer=window.setInterval(()=>setWorld(w=>{let next=w;for(let i=0;i<2*speed&&!next.finished;i++)next=advanceMatch(next);return next;}),120);
  return()=>window.clearInterval(timer);
 },[world.running,world.finished,speed]);
 useEffect(()=>{
  if(world.finished&&!finished.current){finished.current=true;onFinish({home:world.score.home,away:world.score.away,goals:world.goals,squad:[...world.clubs[managedSide].starters,...world.clubs[managedSide].bench].map(p=>({id:p.id,energy:Math.round(p.energy),injured:p.injured,injuryDays:p.injuryDays??0})),lineupIds:world.clubs[managedSide].starters.map(p=>p.id)});}
 },[world.finished,onFinish]);
 useEffect(()=>{
  const handler=(e:KeyboardEvent)=>{if(e.code==="Space"){e.preventDefault();setWorld(w=>({...w,running:!w.running&&!w.finished}));}if(e.key>="1"&&e.key<="3")setSpeed(Number(e.key));};
  window.addEventListener("keydown",handler);return()=>window.removeEventListener("keydown",handler);
 },[]);
 const play=()=>{setStarted(true);setWorld(w=>({...w,running:!w.running&&!w.finished}));};

 const changeMood=(v:MatchMood)=>setWorld(w=>setMatchTactic(w,managedSide,{mentality:v}));
 const changeFormation=(v:MatchFormation)=>setWorld(w=>setMatchTactic(w,managedSide,{formation:v}));
 const changePress=(v:number)=>setWorld(w=>setMatchTactic(w,managedSide,{pressing:v}));
 const close=()=>{if(world.running||(started&&!world.finished))return;if(world.finished)localStorage.removeItem(key);onClose();};
 const total=world.stats.home.possession+world.stats.away.possession||1;
 const poss=Math.round(world.stats.home.possession/total*100);
 const time=world.minute>90?90:world.minute;
 if(!restored)return null;
 return <div className="ccn-overlay">
  <div className="ccn-shell">
   <div className="ccn-brand"><b>CLUBE CAMPEÃO <span>· MATCH CENTER</span></b><span>{world.finished?"APITO FINAL":"TRANSMISSÃO AO VIVO"}</span></div>
   <header className="ccn-score ccn-broadcast-score">
    <button className="ccn-close" onClick={close} disabled={world.running||(started&&!world.finished)} aria-label="Fechar"><X size={18}/></button>
    <div className="ccn-score-clock"><span>{world.finished?"FIM DE JOGO":!world.running&&world.minute===45?"INTERVALO":world.minute===0?"PRÉ-JOGO":"AO VIVO"}</span><b>{world.minute===0?"00′":fmt(time)+"′"}</b><small>{world.half===1?"1º TEMPO":"2º TEMPO"}{world.added>0?" · +"+world.added:""}</small></div>
    <div className="ccn-club"><i style={{background:home.color}}/>{home.name}</div>
    <div className="ccn-score-mid"><strong>{world.score.home} <small>:</small> {world.score.away}</strong><span>{world.finished?"APITO FINAL":!world.running&&world.minute===45?"INTERVALO":world.minute===0?"AGUARDANDO INÍCIO":fmt(time)+"′"}</span></div>
    <div className="ccn-club ccn-away">{away.name}<i style={{background:away.color}}/></div>
   </header>
   <div className="ccn-momentum"><i style={{width:`${50+world.momentum/2}%`}}/></div>
   <NewPitch world={world} onPlayer={(side,id)=>setSelected({side,id})}/>
   {selectedPlayer&&selected&&<div className="ccn-player-card"><b>{selectedPlayer.name}</b><span>{selectedPlayer.role} · {selectedPlayer.rating} GER · {Math.round(selectedPlayer.energy)}% energia · Nota {selectedPlayer.ratingMatch.toFixed(1)}</span><button onClick={()=>setSelected(null)}>×</button></div>}
   <div className="ccn-control-row">
    <Button onClick={play} disabled={world.finished} className="ccn-play">{world.running?<Pause/>:<Play/>}{world.running?"PAUSAR":world.minute===45?"RETOMAR":"COMEÇAR"}</Button>
    <Button variant="outline" onClick={()=>setSpeed(s=>s===1?2:s===2?3:1)}><SkipForward/> {speed}x</Button>
    <div className="ccn-possession"><span>{poss}%</span><i><b style={{width:poss+"%"}}/></i><span>{100-poss}%</span></div>
   </div>
   <nav className="ccn-tabs">
    {([["lances",MessageSquare,"LANCES"],["tática",Swords,"TÁTICA"],["elenco",Users,"ELENCO"],["dados",BarChart3,"ESTATÍSTICAS"]] as const).map(([id,Icon,label])=><button key={id} className={tab===id?"active":""} onClick={()=>setTab(id)}><Icon size={16}/>{label}</button>)}
   </nav>
   <section className="ccn-panel">
    {tab==="lances"&&<ol className="ccn-feed">{world.events.map(e=><li key={e.id}><time>{e.minute}′</time><span>{e.text}</span></li>)}</ol>}
    {tab==="tática"&&<div className="ccn-tactics">
      <div><label>FORMAÇÃO</label><div className="ccn-options">{formations.map(f=><button key={f} className={world.clubs[managedSide].formation===f?"active":""} onClick={()=>changeFormation(f)}>{f}</button>)}</div></div>
      <div><label>POSTURA</label><div className="ccn-options">{moods.map(m=><button key={m} className={world.clubs[managedSide].mentality===m?"active":""} onClick={()=>changeMood(m)}>{m}</button>)}</div></div>
      <div><label>PRESSÃO</label><div className="ccn-options">{["BAIXA","MÉDIA","ALTA"].map((m,i)=><button key={m} className={world.clubs[managedSide].pressing===i?"active":""} onClick={()=>changePress(i)}>{m}</button>)}</div></div>
    </div>}
    {tab==="elenco"&&<><div className="ccn-tactical-editor"><div className="ccn-editor-head"><b>QUADRO TÁTICO · {world.clubs[managedSide].formation}</b><span>Arraste os atletas ou toque em um jogador e depois no campo para reposicionar.</span></div><div className="ccn-editor-pitch" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData("cc-player");if(!id)return;const rect=e.currentTarget.getBoundingClientRect();const x=((e.clientX-rect.left)/rect.width)*100;const y=((e.clientY-rect.top)/rect.height)*100;const active=world.clubs[managedSide].starters.find(p=>p.id===id);const reserve=world.clubs[managedSide].bench.find(p=>p.id===id);if(active)setWorld(w=>moveMatchPlayer(w,managedSide,id,x,y));else if(reserve&&subOut)setWorld(w=>substituteMatch(w,managedSide,subOut,id));setSubOut(null);setTacticalSelected(null);}}>{world.clubs[managedSide].starters.map(p=>{const pos=world.positions[managedSide][p.id];const x=pos?(managedSide==="home"?pos.x:100-pos.x):50;const y=pos?.y??50;return <button key={p.id} draggable className={"ccn-editor-athlete"+(tacticalSelected===p.id?" selected":"")} style={{left:x+"%",top:y+"%"}} onDragStart={e=>e.dataTransfer.setData("cc-player",p.id)} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData("cc-player");if(world.clubs[managedSide].bench.some(a=>a.id===id)){setWorld(w=>substituteMatch(w,managedSide,p.id,id));setSubOut(null);setTacticalSelected(null);}}} onClick={()=>{if(subOut){setWorld(w=>substituteMatch(w,managedSide,p.id,subOut));setSubOut(null);setTacticalSelected(null);}else if(tacticalSelected&&tacticalSelected!==p.id){const pos=world.positions[managedSide][p.id];if(pos)setWorld(w=>moveMatchPlayer(w,managedSide,tacticalSelected,managedSide==="home"?pos.x:100-pos.x,pos.y));setTacticalSelected(null);}else setTacticalSelected(p.id);}}><b>{p.number}</b><small>{p.name.split(" ").slice(-1)[0]}</small></button>})}</div><div className="ccn-editor-bench"><b>BANCO · toque em um reserva e depois no titular que vai sair</b><div>{world.clubs[managedSide].bench.map(p=><button key={p.id} draggable onDragStart={e=>e.dataTransfer.setData("cc-player",p.id)} className={subOut===p.id?"selected":""} onClick={()=>setSubOut(subOut===p.id?null:p.id)}><strong>{p.number}</strong>{p.name}<small>{p.role} · {p.rating}</small></button>)}</div></div></div><div className="ccn-squads">{(["home","away"] as MatchSide[]).map(side=><div key={side}><h4>{world.clubs[side].name}</h4>{world.clubs[side].starters.map(p=><div className="ccn-player-row" key={p.id}><span>{p.number}</span><b>{p.name}</b><small>{p.role}</small><i><em style={{width:p.energy+"%"}}/></i><strong>{p.rating}</strong></div>)}</div>)}</div>
      <div className="ccn-sub-box"><h4>SUBSTITUIÇÕES · {world.clubs[managedSide].substitutions} RESTANTES</h4>
       <p>Você também pode fazer a troca pelo quadro tático acima. Escolha quem sai e depois o reserva que entra.</p>
       <div className="ccn-sub-list">{world.clubs[managedSide].starters.filter(p=>!p.red).map(p=><button key={p.id} className={subOut===p.id?"active":""} disabled={world.finished||world.clubs[managedSide].substitutions===0} onClick={()=>setSubOut(subOut===p.id?null:p.id)}>{p.name} · {p.role}</button>)}</div>
       {subOut&&<div className="ccn-sub-list ccn-bench">{world.clubs[managedSide].bench.map(p=><button key={p.id} onClick={()=>{setWorld(w=>substituteMatch(w,managedSide,subOut,p.id));setSubOut(null);}}>{p.name} · {p.rating}</button>)}</div>}
      </div></>}
    {tab==="dados"&&<div className="ccn-stats">{(["home","away"] as MatchSide[]).map(side=><div key={side}><h4>{world.clubs[side].name}</h4><p>Finalizações <b>{world.stats[side].shots}</b></p><p>No alvo <b>{world.stats[side].target}</b></p><p>Passes <b>{world.stats[side].completedPasses}/{world.stats[side].passes}</b></p><p>Desarmes <b>{world.stats[side].tackles}</b></p><p>Faltas <b>{world.stats[side].fouls}</b></p><p>Gols esperados <b>{world.stats[side].xg.toFixed(2)}</b></p></div>)}</div>}
   </section>
   {world.finished&&<div className="ccn-result"><Trophy/><b>PARTIDA ENCERRADA</b><strong>{home.short} {world.score.home} x {world.score.away} {away.short}</strong><Button onClick={close}>VOLTAR À CARREIRA</Button></div>}
  </div>
 </div>;
}
