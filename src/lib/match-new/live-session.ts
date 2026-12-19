import { validLiveWorld } from "../match/live-lock";
import type {MatchWorld,MatchSide,MatchLog,MatchFormation,ClubInput,SquadInput} from "./model";
import type {TeamTactics} from "../game/tactics";
import type {MatchReport} from "../game/match-report";
import {formationSlots,normalizeFormation} from "../game/player-positions";
import {advanceMatchBatch,buildClub,buildSquad,createWorld,setMatchTactic,substituteMatch,swapMatchSlots} from "./simulation";

export type MatchSpeed=0|1|2|4;
export type MatchPeriod="PRE_MATCH"|"FIRST_HALF"|"HALF_TIME"|"SECOND_HALF"|"FULL_TIME";
export type LiveInput={home:ClubInput;away:ClubInput;seed:string;roster?:{name:string;pos?:string}[];homeSquad?:SquadInput[];awaySquad?:SquadInput[];homeFormation?:MatchFormation;awayFormation?:MatchFormation;homePositions?:Record<string,{x:number;y:number}>;awayPositions?:Record<string,{x:number;y:number}>;managedSide:MatchSide;venue?:MatchWorld["venue"];boost?:{energyDrainMult:number;halftimeEnergyBonus:number};tactics?:TeamTactics};
export const halfTimePending=(w:MatchWorld)=>w.half===2&&w.elapsed===810&&!w.halftimeReviewed&&!w.finished;
const eventTypes={goal:"GOAL",shot:"CHANCE",save:"CHANCE",miss:"CHANCE",yellow:"YELLOW_CARD",red:"RED_CARD",sub:"SUB",injury:"INJURY",halftime:"HALF_TIME",fulltime:"FULL_TIME",tactic:"TACTIC",corner:"CORNER",penalty:"PENALTY"} as const;
type EventKind=keyof typeof eventTypes;
export type LiveEvent={id:number;minute:number;type:typeof eventTypes[EventKind];side?:MatchSide;teamId?:string;playerId?:string;assistPlayerId?:string;description:string;highlight:boolean};
function asEvent(w:MatchWorld,e:MatchLog):LiveEvent|null{if(!(e.kind in eventTypes))return null;return {id:e.id,minute:e.minute,type:eventTypes[e.kind as EventKind],...(e.side?{side:e.side,teamId:w.clubs[e.side].id??e.side}:{}),...(e.playerId?{playerId:e.playerId}:{}),...(e.assistPlayerId?{assistPlayerId:e.assistPlayerId}:{}),description:e.text,highlight:e.highlight??true};}
export type MatchState={minute:number;period:MatchPeriod;stoppageTime:number;speed:MatchSpeed;isPaused:boolean;isFinished:boolean;homeGoals:number;awayGoals:number;homePossession:number;awayPossession:number;clubs:MatchWorld["clubs"];stats:MatchWorld["stats"];events:LiveEvent[];zone:string};
export function matchState(w:MatchWorld):MatchState{
 const total=w.stats.home.possession+w.stats.away.possession,homePossession=total?Math.round(w.stats.home.possession/total*100):50;
 const period:MatchPeriod=w.finished?"FULL_TIME":halfTimePending(w)?"HALF_TIME":w.elapsed===0&&!w.running?"PRE_MATCH":w.half===1?"FIRST_HALF":"SECOND_HALF";
 const x=w.ball.side==="home"?w.ball.x:100-w.ball.x;
 return {minute:w.minute,period,stoppageTime:w.added,speed:w.running&&!w.finished?w.playbackSpeed??1:0,isPaused:!w.running,isFinished:w.finished,homeGoals:w.score.home,awayGoals:w.score.away,homePossession,awayPossession:100-homePossession,clubs:w.clubs,stats:w.stats,events:(w.highlights??[...w.events].reverse()).flatMap(e=>{const n=asEvent(w,e);return n?[n]:[];}),zone:w.ball.mode==="loose"?"Bola dividida":w.ball.mode==="shot"?"Finalização":x<33?"Defesa":x<67?"Meio-campo":"Ataque"};
}
export function makeLiveWorld(input:LiveInput):MatchWorld{
 const {home,away,seed,managedSide,boost,tactics}=input;
 const roster=(input.roster??[]).map((p,i)=>({id:seed+"-roster-"+i,name:p.name,pos:(p.pos??"ATA") as SquadInput["pos"],rating:home.rating}));
 const h=buildClub(home,buildSquad(seed+"-home",home.rating,input.homeSquad??roster),input.homeFormation??"4-3-3",managedSide==="home"?boost:undefined);
 const a=buildClub(away,buildSquad(seed+"-away",away.rating,input.awaySquad??[]),input.awayFormation??"4-4-2",managedSide==="away"?boost:undefined);
 const w=createWorld(h,a,seed,managedSide);w.playbackSpeed=1;if(input.venue)w.venue=input.venue;
 if(tactics){const c=w.clubs[managedSide];c.tactics=structuredClone(tactics);c.mentality=tactics.mentality;c.pressing=tactics.pressing==="alta"?2:tactics.pressing==="baixa"?0:1;}
 for(const side of ["home","away"] as const){const c=w.clubs[side];Object.assign(c.anchors,side==="home"?input.homePositions:input.awayPositions);for(const p of c.starters){const point=c.anchors[p.id];if(point){const x=side==="home"?point.x:100-point.x;w.positions[side][p.id]={x,y:point.y,tx:x,ty:point.y,facing:side==="home"?1:-1};}}}
 return w;
}
export function restoreLiveWorld(raw:string|null,fallback:MatchWorld):MatchWorld{
 try{if(!raw)return fallback;const w:unknown=JSON.parse(raw);
  if (!validLiveWorld(w) || w.managed !== fallback.managed) return fallback;
  for (const side of ["home", "away"] as const) {
    const current = fallback.clubs[side].id;
    const saved = w.clubs[side].id;
    if (current && saved && current !== saved) return fallback;
  }
  for(const side of ["home","away"] as const){const c=w.clubs[side];c.formation=normalizeFormation(c.formation);const slots=formationSlots(c.formation);c.anchors??={};for(const [i,p] of c.starters.entries())if(!c.anchors[p.id])c.anchors[p.id]={...slots[i]!.point};const id=fallback.clubs[side].id;if(id)c.id??=id;}
  if(fallback.venue)w.venue??=fallback.venue;w.playbackSpeed=w.playbackSpeed===2||w.playbackSpeed===4?w.playbackSpeed:1;w.running=false;return w;
 }catch{return fallback;}
}
export type LiveAction={type:"SPEED";speed:MatchSpeed}|{type:"TOGGLE"}|{type:"TICK"}|{type:"RESUME_HALF"}|{type:"TACTICS";side:MatchSide;tactics:TeamTactics}|{type:"SUB";side:MatchSide;outId:string;inId:string}|{type:"SWAP";side:MatchSide;a:string;b:string};
export function reduceLive(w:MatchWorld,action:LiveAction):MatchWorld{
 if(w.finished)return w;
 switch(action.type){
  case "SPEED":if(action.speed===0)return w.running?{...w,running:false}:w;if(halfTimePending(w))return w;return {...w,running:true,playbackSpeed:action.speed};
  case "TOGGLE":return reduceLive(w,{type:"SPEED",speed:w.running?0:w.playbackSpeed??1});
  case "RESUME_HALF":return halfTimePending(w)?{...w,halftimeReviewed:true,running:true}:w;
  case "TICK":if(!w.running||halfTimePending(w))return w;{const next=advanceMatchBatch(w,w.playbackSpeed??1);const injury=next.events.some(e=>e.id>=w.nextEvent&&e.kind==="injury"&&e.side===w.managed);return injury?{...next,running:false}:next;}
  case "TACTICS":{const t=action.tactics;return setMatchTactic(w,action.side,{...(w.clubs[action.side].formation===t.formation?{}:{formation:t.formation}),mentality:t.mentality,pressing:t.pressing==="alta"?2:t.pressing==="baixa"?0:1,tactics:structuredClone(t)});}
  case "SUB":return substituteMatch(w,action.side,action.outId,action.inId);
  case "SWAP":return swapMatchSlots(w,action.side,action.a,action.b);
 }
}
export function matchResult(w:MatchWorld,side:MatchSide){
 const view=matchState(w),c=w.clubs[side],players=[...c.starters,...c.bench];
 const report:MatchReport={version:1,mode:"live",shots:w.shotHistory??[],home:{...w.stats.home,possession:view.homePossession,formation:w.clubs.home.formation},away:{...w.stats.away,possession:view.awayPossession,formation:w.clubs.away.formation}};
 return {home:w.score.home,away:w.score.away,goals:w.goals,report,squad:players.map(p=>({id:p.id,energy:Math.round(p.energy),injured:p.injured,injuryDays:p.injuryDays??0})),lineupIds:c.starters.map(p=>p.id),positions:c.anchors,playedMinutes:Object.fromEntries(Object.entries(w.playingTicks??{}).map(([id,ticks])=>[id,Math.round(ticks/18)])),cards:Object.fromEntries(players.filter(p=>p.yellow||p.red).map(p=>[p.id,{yellow:p.yellow,red:p.red}]))};
}

/** The watched match uses one fixed tick per original 85 ms interval.
 * Accelerated simulations may still use reduceLive internally, but never this
 * entry point. Old snapshots keep every football field and lose only the speed. */
export const normalLivePace=(w:MatchWorld):MatchWorld=>w.playbackSpeed===1?w:{...w,playbackSpeed:1};
export function reduceNormalLive(w:MatchWorld,action:LiveAction):MatchWorld{
 const normal=normalLivePace(w);
 return reduceLive(normal,action.type==="SPEED"?{type:"SPEED",speed:action.speed===0?0:1}:action);
}
