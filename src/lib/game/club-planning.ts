import type {CareerV2,Player} from "./career";
import {formationSlots,roleFit,roleGroup,type Role} from "./player-positions";
import {allFixtures} from "./seasons";
import {createFinance,installment,payroll} from "./finance";
import {academyWeeklyCost} from "./academy";
import {askingFee} from "./transfers";

export type Priority="alta"|"media"|"baixa";
export type ScoutMission={id:string;playerId:string;name:string;clubId:string;requested:string;due:string;status:"pending"|"ready"|"unavailable";report?:{date:string;rating:number;potential?:number;age:number;role:string;fee:number;wage:number;contract?:string;morale?:number;leadership?:number}};
export type ClubPhilosophy="balanced"|"academy"|"stars"|"attack"|"sustainable";
export type ClubPlan={philosophy?:ClubPhilosophy;priorities:Partial<Record<Role,Priority>>;missions:ScoutMission[];lastReview?:string};
const days=(a:string,b:string)=>Math.round((Date.parse(b)-Date.parse(a))/86400000);
const plus=(d:string,n:number)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
export function clubPlan(c:CareerV2):ClubPlan{return c.clubPlan??{priorities:{},missions:[]};}
export function depthChart(c:CareerV2){
 const slots=formationSlots(c.formation),roles=[...new Set(slots.map(s=>s.role))];
 return roles.map(role=>{
  const slot=slots.find(s=>s.role===role)!;const starters=slots.filter(s=>s.role===role).length;
  const options=c.squad.filter(p=>!p.positionUnknown&&roleFit(p,slot)<=2).sort((a,b)=>b.rating-a.rating);
  const fit=options.filter(p=>!p.injured);const young=options.filter(p=>p.age<=21).length;
  return {role,starters,options,available:fit.length,young,shortage:Math.max(0,starters+1-options.length),priority:clubPlan(c).priorities[role]};
 });
}
export function setRolePriority(c:CareerV2,role:Role,priority:Priority|"none"):CareerV2{
 if(!formationSlots(c.formation).some(s=>s.role===role))return c;
 const plan=clubPlan(c),priorities={...plan.priorities};
 if(priority==="none")delete priorities[role];else priorities[role]=priority;
 return {...c,clubPlan:{...plan,priorities}};
}
export function contractRadar(c:CareerV2,horizon=180){
 return c.squad.filter(p=>p.contractUntil&&!c.loans?.some(l=>l.playerId===p.id)).map(p=>({player:p,days:days(c.date,p.contractUntil!)})).filter(x=>Number.isFinite(x.days)&&x.days<=horizon).sort((a,b)=>a.days-b.days||b.player.rating-a.player.rating);
}
export function scoutCandidatesFor(c:CareerV2,role:Role,mode:"budget"|"youth"|"quality"){
 const slot=formationSlots(c.formation).find(s=>s.role===role)??{role,group:roleGroup(role),point:{x:50,y:50}};
 const owned=new Set(c.squad.map(p=>p.id));const f=c.finance??createFinance(c),cash=Math.max(0,Math.min(c.balance,f.budget.transfer-f.budget.transferSpent)),wages=Math.max(0,f.budget.wagesMonthly-payroll(c));
 const pool=[...new Map(c.market.filter(p=>p&&p.clubId!==c.clubId&&!owned.has(p.id)&&!p.positionUnknown&&roleFit(p,slot)<=2).map(p=>[p.id,p])).values()].filter(p=>mode!=="youth"||p.age<=23);
 return pool.map(p=>({player:p,fee:p.clubId==="livre"?0:askingFee(c,p),affordable:false})).map(x=>({...x,affordable:x.fee<=cash&&x.player.wage<=wages})).sort((a,b)=>mode==="budget"?Number(b.affordable)-Number(a.affordable)||a.fee-b.fee||b.player.rating-a.player.rating:mode==="youth"?a.player.age-b.player.age||b.player.rating-a.player.rating:b.player.rating-a.player.rating||a.fee-b.fee).slice(0,12);
}
export function requestScout(c:CareerV2,id:string):{career:CareerV2;error?:string}{
 const p=c.market.find(x=>x.id===id&&x.clubId!==c.clubId),plan=clubPlan(c);
 if(!p||c.squad.some(x=>x.id===id))return {career:c,error:"Jogador não está mais disponível no mercado."};
 if(plan.missions.some(m=>m.playerId===id&&m.status==="pending"))return {career:c,error:"Já existe uma observação em andamento."};
 if(plan.missions.filter(m=>m.status==="pending").length>=3)return {career:c,error:"A comissão pode observar até três atletas de uma vez."};
 const last=plan.missions.find(m=>m.playerId===id);
 if(last&&days(last.requested,c.date)<14)return {career:c,error:"Aguarde 14 dias entre observações do mesmo atleta."};
 const quality=Math.max(45,...(c.staff??[]).map(s=>s.attributes.scouting)),duration=quality>=80?3:quality>=65?5:7;
 const mission:ScoutMission={id:"scout-"+c.date+"-"+id,playerId:id,name:p.name,clubId:p.clubId,requested:c.date,due:plus(c.date,duration),status:"pending"};
 const watch=[...(c.marketWatchlist??[])];if(!watch.some(w=>w.playerId===id))watch.push({playerId:id,priority:"alta",added:c.date});
 return {career:{...c,clubPlan:{...plan,missions:[mission,...plan.missions].slice(0,40)},marketWatchlist:watch}};
}
export function tickClubPlan(c:CareerV2){
 if(!c.clubPlan)return;
 const plan=c.clubPlan;
 for(const mission of plan.missions){
  if(mission.status!=="pending"||mission.due>c.date)continue;
  const p=c.market.find(x=>x.id===mission.playerId&&x.clubId!==c.clubId);
  if(!p||c.squad.some(x=>x.id===mission.playerId)){mission.status="unavailable";continue;}
  mission.status="ready";mission.report={date:c.date,rating:p.rating,age:p.age,role:p.role??p.pos,fee:p.clubId==="livre"?0:askingFee(c,p),wage:p.wage,...(p.contractUntil?{contract:p.contractUntil}:{}),...(p.traits?{morale:p.traits.morale,leadership:p.traits.leadership}:{})};
  c.news=[{id:mission.id,date:c.date,kind:"info" as const,title:"Relatório de observação pronto",body:mission.name+" · consulte o planejamento do clube."},...(c.news??[])].slice(0,40);
 }
 if(plan.lastReview&&days(plan.lastReview,c.date)<7)return;
 plan.lastReview=c.date;const critical=contractRadar(c,30).filter(x=>x.days>=0);
 if(critical.length)c.news=[{id:"contracts-"+c.date,date:c.date,kind:"info" as const,title:"Alerta de contratos",body:critical.length+" jogador(es) com vínculo vencendo em até 30 dias. Confira o planejamento."},...(c.news??[])].slice(0,40);
}
export function fixtureLoad(c:CareerV2,horizon=30){
 const until=plus(c.date,horizon),games=allFixtures(c).filter(f=>f.hg==null&&f.date>=c.date&&f.date<=until&&f.home!=="BYE"&&f.away!=="BYE"&&(f.home===c.clubId||f.away===c.clubId));
 return games.map((f,i)=>({fixture:f,opponent:f.home===c.clubId?f.away:f.home,home:f.home===c.clubId,rest:i?days(games[i-1]!.date,f.date):undefined}));
}
// Conservative, read-only scenario of known recurring costs. No future match
// results, prizes, transfers or speculative sponsor renewals are invented.
export function cashProjection(c:CareerV2,horizon:30|60|90|365){
 const f=c.finance??createFinance(c),weeklyWages=Math.round(payroll(c)*12/52),staff=Math.round(f.staff.count*f.staff.monthlySalary*12/52),upkeep=Math.round(c.stadium.capacity*9),academy=c.academy?academyWeeklyCost(c.academy):0;
 const debts=f.debts.map(d=>({...d}));let balance=c.balance,min=balance,income=0,expenses=0;
 const points=[{date:c.date,balance}];
 for(let i=1;i<=horizon;i++){
  const date=plus(c.date,i);if(new Date(date+"T00:00:00Z").getUTCDay()===1){const sponsors=c.sponsors.filter(s=>s.until>=date).reduce((n,s)=>n+s.weekly,0);income+=sponsors;expenses+=weeklyWages+staff+upkeep+academy;balance+=sponsors-weeklyWages-staff-upkeep-academy;}
  if(date.endsWith("-01")){for(const d of debts){const due=Math.min(d.balance*(1+d.monthlyRate),installment(d));if(!Number.isFinite(due)||due<=0)continue;const interest=d.balance*d.monthlyRate;d.balance=Math.max(0,d.balance-Math.max(0,due-interest));d.installmentsPaid++;expenses+=due;balance-=due;}if(balance<0){const interest=Math.round(-balance*.02);expenses+=interest;balance-=interest;}}
  min=Math.min(min,balance);if(i%7===0||i===horizon)points.push({date,balance:Math.round(balance)});
 }
 return {income:Math.round(income),expenses:Math.round(expenses),balance:Math.round(balance),minimum:Math.round(min),points,transferAvailable:Math.max(0,f.budget.transfer-f.budget.transferSpent),wageAvailable:Math.max(0,f.budget.wagesMonthly-payroll(c))};
}

export const PHILOSOPHY_LABEL:Record<ClubPhilosophy,string>={balanced:"Equilíbrio",academy:"Formação de talentos",stars:"Jogadores de destaque",attack:"Futebol ofensivo",sustainable:"Sustentabilidade financeira"};
export function recruitmentPhilosophyScore(c:CareerV2,p:Player,fee:number){
 const mode=clubPlan(c).philosophy??"balanced";
 if(mode==="academy")return p.age<=21?12:p.age<=24?5:-3;
 if(mode==="stars")return Math.max(-5,Math.min(12,(p.rating-75)*.8));
 if(mode==="attack")return p.pos==="ATA"?8:p.pos==="MEI"?4:0;
 if(mode==="sustainable")return -Math.min(15,Math.max(0,(fee+Math.max(0,p.wage)*12)/Math.max(1,c.balance))*15);
 return 0;
}
