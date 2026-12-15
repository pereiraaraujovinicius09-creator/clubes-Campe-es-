import type {CareerV2} from "./career";
import {cashProjection,clubPlan,PHILOSOPHY_LABEL,type ClubPhilosophy} from "./club-planning";
import {canPreside,profession} from "./professional-career";
import {clubMatches} from "./club-heart";
import {boardAdvice} from "./vice-president";
export type DecisionType="player"|"facility"|"investment"|"commercial";
export type DecisionInput={type:DecisionType;immediate:number;monthlyIncome:number;monthlyExpense:number};
export type DecisionHorizon=30|90|365;
export function decisionScenarios(c:CareerV2,input:DecisionInput,horizon:DecisionHorizon){
 const baseline=cashProjection(c,horizon);
 const clean=(n:number)=>Number.isFinite(n)?Math.max(0,Math.min(1_000_000_000,n)):0;
 const immediate=clean(input.immediate)*(input.type==="investment"?1:-1),income=clean(input.monthlyIncome),expense=clean(input.monthlyExpense);
 const scenarios=[{id:"optimistic",label:"Favorável",incomeFactor:1.10,costFactor:.95},{id:"expected",label:"Central",incomeFactor:1,costFactor:1},{id:"stress",label:"Pressão",incomeFactor:.80,costFactor:1.15}].map(s=>{
 const adjust=(elapsed:number)=>immediate+(income*s.incomeFactor-expense*s.costFactor)*elapsed/30;
 const points=baseline.points.map(p=>({date:p.date,balance:Math.round(p.balance+adjust(Math.max(0,Math.round((Date.parse(p.date)-Date.parse(c.date))/86400000))))}));
 return {...s,balance:Math.round(baseline.balance+adjust(horizon)),minimum:Math.min(...points.map(p=>p.balance)),points,delta:Math.round(adjust(horizon))};
 });
 return {baseline,scenarios,immediate};
}
export function choosePhilosophy(c:CareerV2,philosophy:ClubPhilosophy):CareerV2{
 if(!canPreside(c)||!Object.hasOwn(PHILOSOPHY_LABEL,philosophy))return c;
 return {...c,clubPlan:{...clubPlan(c),philosophy}};
}
export function clubRelationships(c:CareerV2){
 const rows=new Map<string,{id:string;deals:number;loans:number;buys:number;volume:number;last:string}>();
 for(const t of c.transferHistory??[]){
 if(t.kind!=="buy"&&t.kind!=="loan")continue;
 const other=t.from===c.clubId?t.to:t.to===c.clubId?t.from:null;
 if(!other||other===c.clubId||other==="livre")continue;
 const r=rows.get(other)??{id:other,deals:0,loans:0,buys:0,volume:0,last:""};r.deals++;if(t.kind==="loan")r.loans++;else r.buys++;r.volume+=Math.max(0,t.fee);if(t.date>r.last)r.last=t.date;rows.set(other,r);
 }
 return [...rows.values()].map(r=>({...r,level:r.deals>=5?"Histórico frequente":r.deals>=2?"Contato recorrente":"Primeiro contato"})).sort((a,b)=>b.deals-a.deals||b.last.localeCompare(a.last)).slice(0,40);
}
export function crisisBrief(c:CareerV2){
 const notes=boardAdvice(c).filter(n=>n.priority==="urgent"||["Finanças","Jurídico","Patrimônio","Torcida"].includes(n.category));
 const recent=c.clubLife?.recent.slice(-5)??[],poor=recent.length>=4&&recent.filter(x=>x==="D").length>=3;
 return {notes,poor,fans:c.clubLife?.fans,trust:c.clubLife?.trust,active:notes.some(n=>n.priority==="urgent")||poor||((c.clubLife?.trust??65)<35)};
}
export function presidentialLegacy(c:CareerV2){
 const p=profession(c),terms=[...p.history.filter(t=>t.role!=="coach"),...(!p.unemployedSince&&p.role!=="coach"?[{clubId:c.clubId,role:p.role,from:p.since,until:c.date,reason:"Mandato atual"}]:[])];
 const matches=clubMatches(c);
 return terms.map(t=>{const own=t.clubId===c.clubId?matches.filter(m=>m.f.date>=t.from&&m.f.date<=t.until):[];
 const available=t.clubId===c.clubId;return {...t,available,games:own.length,wins:own.filter(m=>m.f.winner?m.f.winner===t.clubId:m.mine>m.other).length,goals:own.reduce((n,m)=>n+m.mine,0)};}).reverse();
}
