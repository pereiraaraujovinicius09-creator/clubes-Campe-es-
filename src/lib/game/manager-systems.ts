import {MAX_PLAYER_OVERALL} from "./player-economy";
import type {CareerV2,Player,Pos} from "./career";
import {seeded} from "./player-traits";
export const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v));
export const fatigue=(p:Pick<Player,"fatigue">)=>clamp(p.fatigue??0,0,100);
export function recoveryLoad(p:Player,load:CareerV2["trainingIntensity"],training:boolean){
 return clamp(fatigue(p)-(p.injured?9:load==="recovery"?16:12)+(training&&!p.injured&&load==="high"?4:0),0,100);
}
export function matchLoad(p:Player,minutes:number){return clamp(fatigue(p)+clamp(minutes,0,90)/90*(24+(100-(p.stamina??75))*.12),0,100);}
export function injuryProbability(p:Player,minutes:number){return clamp((.003+.025*(1-clamp((p.energy??100)/100))**2+.018*(fatigue(p)/100)**2)*clamp(minutes/90),0,.06);}
export function fatiguePerformance(p:Pick<Player,"fatigue">){return 1-fatigue(p)*.0012;}
export type PlayerStatusBadge={label:string;severity:"normal"|"warning"|"urgent"};
export function playerStatus(p:Player):PlayerStatusBadge{if(p.injured)return {label:"Lesionado",severity:"urgent"};if(fatigue(p)>=65||(p.energy??100)<60)return {label:"Risco elevado",severity:"urgent"};if(fatigue(p)>=40||(p.energy??100)<75)return {label:"Rodízio recomendado",severity:"warning"};return {label:"Disponível",severity:"normal"};}
export function hierarchy(p:Player){const influence=(p.traits?.leadership??50)*.55+(p.traits?.experience??50)*.30+clamp(p.age/35)*15;return {influence:Math.round(influence),group:influence>=72?"Líder":influence>=55?"Influente":"Integrante"};}
export type ScoutRange={low:number;high:number;confidence:number;reports:number};
export function scoutRange(p:Player,reports:number,quality=65,potential=false):ScoutRange{
 const value=p.rating;const n=Math.max(0,reports);
 const margin=Math.max(2,Math.round((potential?13:10)*Math.pow(.66,n)*(1.2-clamp(quality/100)*.4)));
 const jitter=Math.round((seeded("scout-band:"+p.id+":"+potential)()-.5)*margin);
 return {low:clamp(value+jitter-margin,1,MAX_PLAYER_OVERALL),high:clamp(value+jitter+margin,1,MAX_PLAYER_OVERALL),confidence:Math.min(94,Math.round(25+n*19+quality*.12)),reports:n};
}
export function scoutingIntel(c:CareerV2,p:Player,potential=false){const reports=(c.clubPlan?.missions??[]).filter(m=>m.playerId===p.id&&m.status==="ready").length;const quality=Math.max(45,...(c.staff??[]).map(s=>s.attributes.scouting));return scoutRange(p,reports,quality,potential);}
export function playerIntel(c:CareerV2,p:Player,potential=false){if(p.clubId===c.clubId)return String(p.rating);const r=scoutingIntel(c,p,potential);return r.low+"–"+r.high;}
const depth:Record<Pos,number>={GOL:2,DEF:7,MEI:7,ATA:5};
export function buyerUtility(squad:Player[],target:Player,cash:number,fee:number,competition=0){
 if(cash<=0||fee>cash*.85||squad.length>=32||target.injured||target.positionUnknown)return -Infinity;
 const peers=squad.filter(p=>p.pos===target.pos),best=peers.sort((a,b)=>b.rating-a.rating)[Math.min(peers.length-1,Math.max(0,Math.floor(depth[target.pos]/2)-1))]?.rating??55;
 const need=clamp((depth[target.pos]-peers.length+2)/4),upgrade=clamp((target.rating-best+6)/20),resale=clamp((32-target.age)/12)*.65+clamp(((target.formAverage??6.5)-5)/4)*.35;
 const affordability=1-clamp(fee/Math.max(1,cash)),wage=1-clamp(target.wage/Math.max(1,cash*.045));
 return 32*need+28*upgrade+15*resale+15*affordability+10*wage-Math.min(12,competition*4);
}
export function sellerPremium(squad:Player[],p:Player,competition=0){const peers=squad.filter(x=>x.id!==p.id&&x.pos===p.pos);const shortage=peers.length<Math.ceil(depth[p.pos]/2);return 1+(shortage?.12:0)+Math.min(.12,competition*.04);}
export type UIAlertCard={id:string;priority:number;title:string;detail:string;tab:"escalacao"|"treino"|"mercado"|"planejamento"|"projeto"|"desempenho"};
export function careerAlerts(c:CareerV2):UIAlertCard[]{
 const result:UIAlertCard[]=[];const tired=c.squad.filter(p=>!p.injured&&playerStatus(p).severity==="urgent");if(tired.length)result.push({id:"load",priority:90,title:"Desgaste acumulado",detail:tired.length+" atletas precisam de rodízio",tab:"escalacao"});
 const missed=c.dressingRoom?.promises.filter(p=>p.status==="active"&&p.remaining===1&&p.minutes<p.target).length??0;if(missed)result.push({id:"promise",priority:85,title:"Promessas de minutagem",detail:missed+" compromissos no último jogo do prazo",tab:"desempenho"});
 const offers=c.offers.filter(o=>o.expires>=c.date);if(offers.length)result.push({id:"offers",priority:Math.min(99,65+offers.filter(o=>o.expires===c.date).length*20),title:"Negociações pendentes",detail:offers.length+" propostas aguardando decisão",tab:"mercado"});
 const deadlines=(c.negotiations??[]).filter(d=>["accepted","counter","pending"].includes(d.status)&&d.expires>=c.date&&d.expires<=new Date(Date.parse(c.date)+86400000).toISOString().slice(0,10));if(deadlines.length)result.push({id:"deadline",priority:98,title:"Reta final de negociação",detail:deadlines.length+" acordos vencem em até 1 dia",tab:"mercado"});
 return result.sort((a,b)=>b.priority-a.priority);
}

// Energy is immediate readiness; fatigue is accumulated match load.
// Recovery is daily and limited to 100; ordinary three-day gaps should
// permit a fit starter to play again without requiring consumables.
export function dailyEnergy(p:Player,load:CareerV2["trainingIntensity"],fitnessBonus=0){
 const stamina=clamp(p.stamina??75,50,99);
 const base=p.injured?4:load==="recovery"?14:load==="high"?8:11;const ageFactor=p.age>=34?.85:p.age>=30?.94:1;
 const recovery=base*ageFactor+(stamina-75)*.08-(fatigue(p)*.025);
 const multiplier=p.injured||!Number.isFinite(fitnessBonus)?1:1+clamp(fitnessBonus,0,25)/100;
 return clamp((p.energy??100)+recovery*multiplier,0,100);
}
export function quickMatchEnergy(p:Player,minutes:number,pressing=1){
 const stamina=clamp(p.stamina??75,50,99),pos=p.pos==="GOL"?.35:p.pos==="DEF"?.92:1;
 const drain=(17+(75-stamina)*.12+clamp(pressing,0,2)*2+Math.max(0,p.age-30)*.35)*pos*clamp(minutes/90);
 return clamp((p.energy??100)-drain,0,100);
}
