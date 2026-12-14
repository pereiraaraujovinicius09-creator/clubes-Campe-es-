import {reviewWorldAcademy} from "./world-academy";
import {settleWorldCommerce,worldCommerce} from "./world-commercial";
import {maintainAiFacility} from "./facility-management";
import {registerOverdue,settleAiClaims} from "./financial-compliance";
import type {Club} from './clubs';
import type {CareerV2,NewsItem} from './career';
import {addDays,seeded,money} from './career';
export type AiSponsor={name:string;weekly:number;start:string;until:string};
export type AiOwnership={model:'association'|'investment';name:string;since:string;lastReviewYear:string;capital:number};
export type AiCommercial={lastDate:string;sponsor:AiSponsor;operatingWeekly:number;payrollWeekly?:number};
export type WorldLife={development?:Record<string,import('./player-development').WorldDevelopment>;academies?:Record<string,import("./world-academy").WorldAcademy>;retiredStaff?:Record<string,string>;reputation?:import("./league-reputation").ReputationState;commerce?:Record<string,import("./world-commercial").WorldCommerce>;conditions?:Record<string,import("./world-condition").WorldCondition>;retired?:Record<string,import('./world-retirement').Retirement>;ownership?:Record<string,AiOwnership>;coachCareers?:Record<string,import('./world-coaches').CoachCareer>;coaches?:Record<string,import('./world-coaches').AiCoach>;lastDate?:string;commercialCursor:number;sportCursor:number;localCursor:number;clubs:Record<string,AiCommercial>;events:NewsItem[]};
export function worldState(c:CareerV2):WorldLife{return c.worldLife??=( {commercialCursor:0,sportCursor:0,localCursor:0,clubs:{},events:[]} );}
export function worldEvent(c:CareerV2,event:NewsItem){const s=worldState(c);if(!s.events.some(x=>x.id===event.id))s.events=[event,...s.events].slice(0,100);}
const sample=(ids:string[],start:number,n:number)=>Array.from({length:Math.min(ids.length,n)},(_,i)=>ids[(start+i)%ids.length]!);
export function worldTickClubs(s:WorldLife,ids:string[],local:string[]){
 const commercial=sample(ids,s.commercialCursor,ids.length>100?24:12),global=sample(ids,s.sportCursor,ids.length>100?6:3),near=sample(local,s.localCursor,2);
 s.commercialCursor=(s.commercialCursor+commercial.length)%Math.max(1,ids.length);s.sportCursor=(s.sportCursor+global.length)%Math.max(1,ids.length);s.localCursor=(s.localCursor+near.length)%Math.max(1,local.length);
 return {commercial:[...new Set([...commercial,...near])],sporting:[...new Set([...global,...near])]};
}
// Generic simulated registration calendar, not an official window for every federation.
export const worldTransferWindow=(date:string)=>[1,2,7,8].includes(Number(date.slice(5,7)));
const brands=['Aurora Telecom','Horizonte Energia','Vértice Transportes','Estelar Tecnologia','Atlântico Seguros','Norte Azul Esportes','Ponte Digital','Órbita Alimentos'];
const days=(a:string,b:string)=>Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/86400000));
function contract(c:CareerV2,club:Club):AiSponsor{
 const r=seeded('commercial:'+club.id+':'+c.date);
 const weekly=Math.max(3000,Math.round((Math.max(0,club.budget)*.0035+Math.max(0,club.capacity)*2)*(0.8+r()*.5)/1000)*1000);
 return {name:brands[Math.floor(r()*brands.length)]!,weekly,start:c.date,until:addDays(c.date,365+Math.floor(r()*2)*365)};
}
export function settleAiClub(c:CareerV2,club:Club){
 if(club.id===c.clubId)return;
 const s=worldState(c),old=s.clubs[club.id],cash=c.aiBalances??=( {});worldCommerce(c,club.id);
 reviewWorldAcademy(c,club);
 // AI sponsors are fictional, with actual recurring income in the career.
 if(old){
  const elapsed=days(old.lastDate,c.date);if(!elapsed)return;
  const paidDays=Math.min(elapsed,days(old.lastDate,old.sponsor.until));
  const income=Math.round(old.sponsor.weekly*paidDays/7)+settleWorldCommerce(c,club),expense=Math.round(old.operatingWeekly*elapsed/7);
  const payrollDue=Math.min(expense,Math.round((old.payrollWeekly??0)*elapsed/7));
  const available=(cash[club.id]??club.budget)+income;
  const wagePaid=Math.min(payrollDue,Math.max(0,available));
  cash[club.id]=available-wagePaid-(expense-payrollDue);
  if(wagePaid<payrollDue)registerOverdue(c,club.id,"Elenco profissional",payrollDue-wagePaid,"wages",old.lastDate);
  settleAiClaims(c,club.id);
  maintainAiFacility(c,club.id,club.capacity);
 }
 const payroll=c.otherSquads?.[club.id]?.reduce((n,p)=>n+Math.max(0,p.wage),0);
 const payrollWeekly=Math.round(payroll==null?Math.max(0,club.budget)*.003:payroll*12/52),operatingWeekly=Math.round(payrollWeekly+Math.max(0,club.capacity)*(c.profession?.archives[club.id]?9:.8));
 if(old&&old.sponsor.until>c.date){s.clubs[club.id]={...old,lastDate:c.date,operatingWeekly,payrollWeekly};return;}
 const sponsor=contract(c,club);s.clubs[club.id]={lastDate:c.date,sponsor,operatingWeekly,payrollWeekly};
 worldEvent(c,{id:'world-sponsor-'+club.id+'-'+c.date,date:c.date,kind:'info',title:club.name+(old?' fecha novo patrocínio':' anuncia patrocinador máster'),body:sponsor.name+' (marca fictícia) · '+money(sponsor.weekly)+' por semana · até '+sponsor.until+'. Receita e despesas são simuladas no caixa do clube.'});
}

const investors=['Grupo Horizonte','Atlântico Capital','Aurora Esportes','Vértice Participações','Estelar Futebol'];
export function reviewOwnership(c:CareerV2,club:Club,roll=seeded('ownership:'+club.id+':'+c.season)()){
 if(club.id===c.clubId)return;
 const state=worldState(c),owners=state.ownership??={},old=owners[club.id];
 if(old?.lastReviewYear===c.season)return;
 const current:AiOwnership=old??{model:'association',name:'Conselho do clube',since:(c.seasonState?.history[0]?.year??c.season)+'-01-01',lastReviewYear:'',capital:0};
 owners[club.id]={...current,lastReviewYear:c.season};
 const cash=c.aiBalances?.[club.id]??club.budget,distress=cash<Math.max(1_000_000,club.budget*.2);
 // Rare fictional scenario, independent of real-world legal ownership.
 if(roll>=(distress?.12:.025)||current.since===c.date)return;
 const r=seeded('investor:'+club.id+':'+c.season),name=investors[Math.floor(r()*investors.length)]!;
 const amount=Math.max(500_000,Math.min(80_000_000,Math.round(Math.max(0,club.budget)*(.25+r()*.35)/1000)*1000));
 const balance=c.aiBalances??={};balance[club.id]=(balance[club.id]??club.budget)+amount;
 owners[club.id]={model:'investment',name,since:c.date,lastReviewYear:c.season,capital:current.capital+amount};
 worldEvent(c,{id:'world-owner-'+club.id+'-'+c.season,date:c.date,kind:'info',title:club.name+' anuncia nova gestão investidora',body:name+' assume a gestão simulada do futebol e injeta '+money(amount)+' no caixa. Cenário fictício da carreira, não notícia real.'});
}
