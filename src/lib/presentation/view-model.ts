import type {CareerV2,Player} from "../game/career";
import {careerAlerts,fatigue,playerStatus,scoutingIntel} from "../game/manager-systems";
export type SceneMood="calm"|"match"|"pressure"|"deadline"|"victory";
export type MeterModel={value:number;label:string;severity:"normal"|"warning"|"urgent"};
const clamp=(n:number)=>Math.max(0,Math.min(100,Number.isFinite(n)?n:0));
export function presentationModel(c:CareerV2,matchDay=false){
 const alerts=careerAlerts(c);
 const urgent=alerts.some(a=>a.id==="deadline"||a.id==="offers"&&a.priority>=85);
 const trust=c.clubLife?.trust??65;
 const morale=c.squad.length?c.squad.reduce((n,p)=>n+(p.traits?.morale??70),0)/c.squad.length:70;
 const mood:SceneMood=urgent?"deadline":trust<40||morale<45?"pressure":matchDay?"match":c.clubLife?.recent?.slice(-3).join("")==="VVV"?"victory":"calm";
 return {mood,alerts,trust:clamp(trust),morale:clamp(morale),energy:clamp(c.squad.reduce((n,p)=>n+(p.energy??100),0)/Math.max(1,c.squad.length)),urgent};
}
export function playerPresentation(p:Player){const status=playerStatus(p);return {name:p.name,energy:clamp(p.energy??100),fatigue:fatigue(p),morale:clamp(p.traits?.morale??70),status};}
export function deadlinePresentation(c:CareerV2){
 const rows=[...c.offers.filter(o=>o.expires>=c.date),...(c.negotiations??[]).filter(d=>["accepted","pending","counter"].includes(d.status)&&d.expires>=c.date)];
 const nearest=rows.map(x=>Math.round((Date.parse(x.expires)-Date.parse(c.date))/86400000)).sort((a,b)=>a-b)[0];
 return {count:rows.length,days:nearest??null,urgent:nearest!=null&&nearest<=1};
}
export function momentumPresentation(value:number){const balance=clamp(50+(Number.isFinite(value)?value:0)/2);return {home:Math.round(balance),away:100-Math.round(balance),state:balance>57.5?"home":balance<42.5?"away":"balanced"} as const;}
export function scoutPresentation(c:CareerV2,p:Player){return scoutingIntel(c,p);}
