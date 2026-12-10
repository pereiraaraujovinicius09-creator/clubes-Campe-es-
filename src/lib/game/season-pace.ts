import type {MatchReport} from "./match-report";
export const QUICK_MATCH_MS=65_000;
export const CALENDAR_DAY_MS=1_200;
export function matchMinute(elapsed:number,duration=QUICK_MATCH_MS){return Math.max(0,Math.min(90,Math.floor(elapsed/Math.max(1,duration)*90)));}
export function visibleMatchStats(shots:NonNullable<MatchReport["shots"]>,minute:number){
 const visible=shots.filter(s=>s.minute<=minute);
 const side=(key:"home"|"away")=>{const rows=visible.filter(s=>s.side===key);return {goals:rows.filter(s=>s.outcome==="goal").length,shots:rows.length,onTarget:rows.filter(s=>s.outcome!=="miss").length,xg:rows.reduce((n,s)=>n+s.xg,0)};};
 return {home:side("home"),away:side("away"),visible};
}
export const waitForUI=(ms:number)=>new Promise<void>(resolve=>setTimeout(resolve,ms));
