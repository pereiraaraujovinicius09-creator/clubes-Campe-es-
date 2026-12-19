import type {CareerV2,Player,Pos} from './career';
import {agePlayer,seeded,generateSquad,addDays,playerValue,playerWage} from './career';
import {careerClub} from './seasons';
import {worldState,worldEvent} from './world-life';
export type Retirement={secondCareer?:"coach"|"assistant"|"scout"|"director"|"agent"|"none";id:string;name:string;clubId:string;date:string;age:number};
const identity=(p:Pick<Player,'id'|'apiId'>)=>p.apiId?'api:'+p.apiId:p.id.includes('-api-')?'api:'+p.id.split('-api-')[1]:p.id;
export const isRetired=(c:CareerV2,p:Pick<Player,'id'|'apiId'>)=>!!c.worldLife?.retired?.[identity(p)];
export function ageUnstoredPlayer(c:CareerV2,p:Player):Player{
 const base=Number(c.seasonState?.history[0]?.year??c.season),years=Math.max(0,Math.min(50,Number(c.season)-base));
 let aged=p;for(let i=0;i<years;i++)aged=agePlayer(aged);return aged;
}
export function retirementAge(p:Player){
 const r=seeded('retire:'+identity(p))(),base=p.pos==='GOL'?37:34;
 return base+Math.floor(r*5)+(p.rating>=82?1:0);
}
const minimum:Record<Pos,number>={GOL:2,DEF:4,MEI:3,ATA:2};
export function retireRoster(c:CareerV2,id:string,roster:Player[]):Player[]{
 let next=roster;const own=id===c.clubId;
 for(const p of roster){
  if(p.ageUnknown||!Number.isFinite(p.age)||p.age<retirementAge(p)||c.loans?.some(l=>l.playerId===p.id))continue;
  if(c.negotiations?.some(d=>d.playerId===p.id&&d.expires>=c.date&&['pending','counter','accepted'].includes(d.status)))continue;
  if(own&&(next.length<=16||next.filter(x=>x.pos===p.pos).length<=minimum[p.pos]))continue;
  const state=worldState(c),retired=state.retired??={};const key=identity(p);
  if(retired[key]){next=next.filter(x=>identity(x)!==key);continue;}
  const jobs=["coach","assistant","scout","director","agent","none"] as const,job=jobs[Math.floor(seeded("second-career:"+key)()*jobs.length)]!;
  retired[key]={id:p.id,name:p.name,clubId:id,date:c.date,age:p.age,secondCareer:job};
  if(job==="coach"){const careers=state.coachCareers??={},identity="retired-coach:"+key;careers[identity]={identity,name:p.name,style:"balanced",formation:"4-4-2",availableSince:addDays(c.date,365),stints:[],matches:0,points:0};}
  next=next.filter(x=>identity(x)!==key);
  c.market=c.market.filter(x=>identity(x)!==key);
  c.offers=c.offers.filter(x=>x.playerId!==p.id);
  if(c.marketWatchlist)c.marketWatchlist=c.marketWatchlist.filter(x=>x.playerId!==p.id);
  if(c.marketSaleList)c.marketSaleList=c.marketSaleList.filter(x=>x.playerId!==p.id);
  if(own){if(c.lineupIds)c.lineupIds=c.lineupIds.filter(x=>x!==p.id);if(c.lineupPositions)delete c.lineupPositions[p.id];}
  else{
   // Replace a retired AI player with a distinct, fictional youth prospect at the same position.
   const junior=generateSquad(id,Math.max(50,careerClub(c,id).rating-8),'retirement-'+p.id+'-'+c.season).find(x=>x.pos===p.pos);
   if(junior){const rating=Math.min(76,junior.rating),age=18+Math.floor(seeded('junior:'+p.id)()*3);next=[...next,{...junior,age,rating,value:playerValue(rating,age),wage:playerWage(rating),academy:true,contractUntil:addDays(c.date,730)}];}
  }
  const event={id:'world-retirement-'+key,date:c.date,kind:'info' as const,title:p.name+' anuncia aposentadoria',body:careerClub(c,id).name+' · '+p.age+' anos. '+(own?'O atleta encerrou sua carreira no clube.':'O clube promoveu uma reposição de base fictícia.')+' Evento simulado da carreira.'};
  worldEvent(c,event);if(own)c.news.unshift(event);
 }
 return next;
}
