import type {CareerV2,Player} from './career';
import {seeded,addDays} from './career';
import {careerClub} from './seasons';
import {worldState,worldEvent} from './world-life';
import {DEFAULT_TACTICS,type TeamTactics} from './tactics';
export type ClubStrategy='ambitious'|'balanced'|'economical'|'developer';
export const STRATEGY_LABEL:Record<ClubStrategy,string>={ambitious:'Ambicioso',balanced:'Equilibrado',economical:'Controle financeiro',developer:'Formador'};
export type CoachStyle='press'|'possession'|'counter'|'balanced';
export const COACH_STYLE:Record<CoachStyle,string>={press:'Pressão alta',possession:'Posse e controle',counter:'Contra-ataque',balanced:'Equilíbrio'};
export type AiCoach={identity?:string;name:string;style:CoachStyle;formation:CareerV2['formation'];since:string;generation:number;recent:number[];matches:number;pressure:number};
export type CoachStint={clubId:string;since:string;until:string;matches:number;points:number};
export type CoachCareer={tenurePoints?:number;identity:string;name:string;style:CoachStyle;formation:CareerV2['formation'];availableSince?:string|undefined;activeClub?:string|undefined;stints:CoachStint[];matches:number;points:number};
const first=['Daniel','André','Felipe','Rafael','Caio','Alex','Bruno','Marcos','Vítor','Mateus','Adrián','Nicolas','Gabriel','Diego','Hugo','Paulo'];
const last=['Valente','Duarte','Rocha','Montenegro','Ferraz','Ribeiro','Moraes','Lopes','Santos','Mendes','Varela','Farias','Almeida','Campos','Pereira','Navarro'];
const styles:CoachStyle[]=['press','possession','counter','balanced'];
const formations:Record<CoachStyle,CareerV2['formation'][]>={press:['4-3-3','3-4-3'],possession:['4-2-3-1','3-5-2'],counter:['5-3-2','4-4-1-1'],balanced:['4-4-2','4-3-3']};
export function clubStrategy(c:CareerV2,id:string):ClubStrategy{
 const club=careerClub(c,id),cash=c.aiBalances?.[id]??club.budget;
 if(cash<club.budget*.20||cash<2_000_000)return 'economical';
 if((club.rating>=77||c.worldLife?.ownership?.[id]?.model==='investment')&&cash>=club.budget*.60)return 'ambitious';
 return seeded('director:'+id)()<.40?'developer':'balanced';
}
export function transferPreference(strategy:ClubStrategy,p:Player,cash:number,fee:number){
 if(strategy==='developer')return (p.age<=23?10: p.age>=30?-9:0)+Math.min(7,Math.max(0,(p.potential??p.rating)-p.rating)*.55);
 if(strategy==='economical')return 6-fee/Math.max(1,cash)*22-(p.age>=33?4:0);
 if(strategy==='ambitious')return Math.max(-6,Math.min(10,(p.rating-72)*.8));
 return 0;
}
function coachFor(c:CareerV2,id:string,generation:number,since:string,previous?:CoachStyle):AiCoach{
 const r=seeded('coach:'+id+':'+generation),choices=styles.filter(x=>x!==previous),style=choices[Math.floor(r()*choices.length)]!;
 const options=formations[style],formation=options[Math.floor(r()*options.length)]!;
 return {identity:'coach:'+id+':'+generation,name:first[Math.floor(r()*first.length)]+' '+last[Math.floor(r()*last.length)],style,formation,since,generation,recent:[],matches:0,pressure:0};
}
export function worldCoach(c:CareerV2,id:string):AiCoach{const old=c.worldLife?.coaches?.[id];return old?{...old,identity:old.identity??'coach:'+id+':'+old.generation}:coachFor(c,id,0,(c.seasonState?.history[0]?.year??c.season)+'-01-01');}
export function coachFormation(c:CareerV2,id:string):CareerV2['formation']{return id===c.clubId?c.formation:worldCoach(c,id).formation;}
export function coachTactics(c:CareerV2,id:string):TeamTactics{
 const coach=worldCoach(c,id),base={...DEFAULT_TACTICS,formation:coach.formation};
 if(coach.style==='press')return {...base,mentality:'ofensiva',pressing:'alta',defensiveLine:'alta',width:'ampla'};
 if(coach.style==='possession')return {...base,possession:true,buildUp:'curto'};
 if(coach.style==='counter')return {...base,mentality:'defensiva',counterAttack:true,defensiveLine:'baixa',buildUp:'longo'};
 return base;
}
export function recordAiResult(c:CareerV2,id:string,gf:number,ga:number,date:string){
 if(id===c.clubId||id==='BYE'||id==='livre')return;
 const state=worldState(c),coaches=state.coaches??=( {}),old=worldCoach(c,id);
 const careers=state.coachCareers??={},identity=old.identity!,record=careers[identity]??{identity,name:old.name,style:old.style,formation:old.formation,activeClub:id,stints:[],matches:old.matches,points:old.recent.reduce((a,b)=>a+b,0)};
 const pts=gf>ga?3:gf===ga?1:0,recent=[...old.recent,pts].slice(-6),sum=recent.reduce((n,x)=>n+x,0),club=careerClub(c,id),target=club.rating>=76?1.65:club.rating>=70?1.25:1;
 const pressure=Math.max(0,Math.min(100,Math.round(old.pressure+(pts===3?-14:pts===0?17:4)+(recent.length>=4&&sum/recent.length<target?4:-2))));
 let next:AiCoach={...old,recent,matches:old.matches+1,pressure};
 const currentPoints=(record as CoachCareer & {tenurePoints?:number}).tenurePoints??old.recent.reduce((a,b)=>a+b,0);
 careers[identity]={...record,activeClub:id,availableSince:undefined,matches:record.matches+1,points:record.points+pts,tenurePoints:currentPoints+pts};
 const severe=recent.length===6&&recent.slice(-5).every(x=>x===0),eligible=next.matches>=6&&date>=addDays(old.since,21)&&pressure>=80;
 if(eligible&&(severe||seeded('sack:'+id+':'+date+':'+next.matches)()<.20)){
  const leaving=careers[identity]!;careers[identity]={...leaving,activeClub:undefined,availableSince:date,tenurePoints:0,stints:[...leaving.stints,{clubId:id,since:old.since,until:date,matches:next.matches,points:currentPoints+pts}]};
  const available=Object.values(careers).filter(x=>!x.activeClub&&x.availableSince&&date>=addDays(x.availableSince,30)&&x.style!==old.style&&x.stints.at(-1)?.clubId!==id).sort((a,b)=>b.points/Math.max(1,b.matches)-a.points/Math.max(1,a.matches)||a.identity.localeCompare(b.identity));
  const hired=available[0];
  next=hired?{identity:hired.identity,name:hired.name,style:hired.style,formation:hired.formation,since:date,generation:old.generation+1,recent:[],matches:0,pressure:0}:coachFor(c,id,old.generation+1,date,old.style);
  if(hired)careers[hired.identity]={...hired,activeClub:id,availableSince:undefined,tenurePoints:0};
  worldEvent(c,{id:'world-coach-'+id+'-'+next.generation,date,kind:'info',title:club.name+' troca o comando técnico',body:old.name+' deixa o cargo após '+sum+' pontos nos últimos '+recent.length+' jogos. '+next.name+' assume com perfil de '+COACH_STYLE[next.style].toLowerCase()+' e formação '+next.formation+'. '+(hired?'Já trabalhou em '+hired.stints.length+' clube(s). ':'')+'Técnicos fictícios da carreira.'});
 }else if(next.matches>=4&&recent.slice(-3).length===3&&recent.slice(-3).every(x=>x===0)){
  // Tactical adjustment without instantly sacking the manager.
  const variants=formations[old.style];next.formation=variants.find(x=>x!==old.formation)??old.formation;
 }
 const nextIdentity=next.identity!;if(careers[nextIdentity])careers[nextIdentity]={...careers[nextIdentity]!,formation:next.formation};
 coaches[id]=next;
}
