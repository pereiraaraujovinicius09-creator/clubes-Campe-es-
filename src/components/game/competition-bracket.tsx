import "@/components/aether/sharingan-results.css";
import {useRef,useState,useMemo} from "react";
import {Trophy,ChevronLeft,ChevronRight} from "lucide-react";
import type {CareerV2,Fixture} from "@/lib/game/career";
import {careerClub} from "@/lib/game/seasons";
import {Crest} from "./onboarding";
import "./match-command.css";
export type BracketTie={id:string;phase:string;home:string;away:string;legs:Fixture[];winner?:string;hg?:number;ag?:number};
export function bracketStages(fixtures:Fixture[]){
 const groups=new Map<string,BracketTie>();
 for(const f of [...fixtures].sort((a,b)=>a.date.localeCompare(b.date)||a.round-b.round)){
  const id=f.id?.replace(/-(ida|volta)$/,"")??[f.round,f.home,f.away,f.date].join("|");
  let t=groups.get(id);
  if(!t){t={id,phase:f.formatPhase??"Fase "+(f.id?.endsWith("-volta")?f.round-1:f.round),home:f.home,away:f.away,legs:[]};groups.set(id,t);}
  t.legs.push(f);
 }
 const stages=new Map<string,BracketTie[]>();
 for(const t of groups.values()){
  const final=t.legs.find(f=>f.id?.endsWith("-volta"))??t.legs.find(f=>!f.id?.endsWith("-ida"));
  const done=!!final&&t.legs.every(f=>f.hg!=null&&f.ag!=null);
  if(done){t.hg=t.legs.reduce((n,f)=>n+(f.home===t.home?f.hg!:f.ag!),0);t.ag=t.legs.reduce((n,f)=>n+(f.home===t.home?f.ag!:f.hg!),0);t.winner=final?.winner??(t.hg>t.ag?t.home:t.ag>t.hg?t.away:undefined);}
  const a=stages.get(t.phase)??[];a.push(t);stages.set(t.phase,a);
 }
 return [...stages].map(([name,ties])=>({name,ties}));
}
export function CompetitionBracket({career,fixtures,title,fullscreen=false}:{career:CareerV2;fixtures:Fixture[];title:string;fullscreen?:boolean}){
 const stages=useMemo(()=>bracketStages(fixtures),[fixtures]),[index,setIndex]=useState(0),scroller=useRef<HTMLDivElement>(null);
 const count=Math.max(1,...stages.map(s=>s.ties.length)),height=Math.max(220,count*104),col=244,gap=48,step=col+gap;
 const y=(n:number,i:number)=>height*(i+.5)/n;
 const next=(i:number)=>{const n=Math.max(0,Math.min(stages.length-1,i));setIndex(n);scroller.current?.scrollTo({left:n*step,behavior:"smooth"});};
 return <section className={"cc-bracket sg-bracket"+(fullscreen?" cc-bracket-full":"")} data-sharingan-screen="bracket">{!fullscreen&&<header className="cc-command-heading"><Trophy size={24}/><div><small>SHARINGAN / CAMINHO DA GLÓRIA</small><h3>{title}</h3></div><span>{career.season}</span></header>}{!stages.length&&<p className="cc-comp-empty">Aguardando a definição dos confrontos.</p>}<div className="sg-bracket-status"><div><small>FASE EM EXIBIÇÃO</small><b>{stages[index]?.name??"Aguardando confrontos"}</b></div><div><small>CONFRONTOS DEFINIDOS</small><b>{stages.reduce((n,s)=>n+s.ties.length,0)}</b></div><div><small>FASES</small><b>{stages.length}</b></div></div><div className="cc-bracket-scroll" ref={scroller} onScroll={e=>setIndex(Math.min(Math.max(0,stages.length-1),Math.floor((e.currentTarget.scrollLeft+step/2)/step)))} tabIndex={0} aria-label="Chaveamento da competição">
 <div className="cc-bracket-board" style={{width:Math.max(1,stages.length)*step-gap,minWidth:fullscreen?"100%":undefined}}>
 <div className="cc-bracket-labels">{stages.map(s=><b key={s.name} style={{width:col,marginRight:gap}}>{s.name}</b>)}</div>
 <div className="cc-bracket-tree" style={{height}}>
 <svg aria-hidden="true" width="100%" height={height} className="cc-bracket-links">{stages.slice(0,-1).flatMap((s,j)=>s.ties.flatMap((t,i)=>{if(!t.winner)return [];const upcoming=stages[j+1]!,target=upcoming.ties.findIndex(x=>x.home===t.winner||x.away===t.winner);if(target<0)return [];const a=y(s.ties.length,i),b=y(upcoming.ties.length,target),x=j*step+col;return [<path key={t.id} d={`M${x} ${a} H${x+gap/2} V${b} H${x+gap}`} fill="none" stroke="#f05265" strokeWidth="1.5"/>];}))}</svg>
 {stages.flatMap((s,j)=>s.ties.map((t,i)=><article key={s.name+t.id} className="cc-bracket-tie" style={{left:j*step,top:y(s.ties.length,i)-42,width:col}} data-own={t.home===career.clubId||t.away===career.clubId}>
 {[t.home,t.away].map((id,k)=><div key={k} data-winner={t.winner===id}>{id==="BYE"?<span>Folga</span>:<><Crest club={careerClub(career,id)} size={23}/><b>{careerClub(career,id).name}</b></>}<strong>{(k===0?t.hg:t.ag)??"–"}</strong></div>)}
 <small>{t.legs.length===2?"Ida e volta · agregado":t.legs[0]?.date.split("-").reverse().join("/")}{t.legs.at(-1)?.penalties?" · Pênaltis "+t.legs.at(-1)!.penalties!.join("–"):""}</small></article>))}
 </div></div></div>
 <footer className="cc-command-actions"><button disabled={index===0} onClick={()=>next(index-1)}><ChevronLeft size={16}/> Anterior</button><div className="cc-bracket-phase-picker"><label>Fase<select aria-label="Ir para fase" value={index} onChange={e=>next(Number(e.target.value))}>{stages.map((s,i)=><option key={s.name} value={i}>{s.name}</option>)}</select></label><small>Arraste para explorar · confrontos confirmados</small></div><button className="cc-command-primary" disabled={!stages.length||index>=stages.length-1} onClick={()=>next(index+1)}>Próxima fase <ChevronRight size={16}/></button></footer></section>;
}
