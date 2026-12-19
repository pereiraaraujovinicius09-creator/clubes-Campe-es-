import {readGameSettings} from "@/lib/presentation/game-settings";
import type { MatchWorld, MatchSide } from "./model";
export type ReplayFrame={tick:number;minute:number;score:[number,number];ball:[number,number,number];players:{id:string;side:MatchSide;n:number;x:number;y:number}[]};
const bridge=()=>typeof window!=="undefined"?(window as Window & {ccwGodotReplay?:(payload:string)=>Promise<void>}).ccwGodotReplay:undefined;
const finite=(n:number, fallback=50)=>Number.isFinite(n)?n:fallback;
const coord=(n:number)=>Math.round(Math.max(0,Math.min(100,finite(n)))*10)/10;
export function captureReplayFrame(w:MatchWorld):ReplayFrame{
 return {tick:w.elapsed,minute:w.minute,score:[w.score.home,w.score.away],ball:[coord(w.ball.x),coord(w.ball.y),Math.max(0,finite(w.ball.z,0))],players:(["home","away"] as const).flatMap(side=>w.clubs[side].starters.filter(p=>!p.red).map(p=>({id:side+":"+p.id,side,n:p.number,x:coord(w.positions[side][p.id]?.x??50),y:coord(w.positions[side][p.id]?.y??50)})))};
}
export function godotReplayAvailable(){return Boolean(bridge());}
export async function openGodotReplay(w:MatchWorld,history:ReplayFrame[]){
 const run=bridge();if(!run)throw new Error("Native renderer not available");
 const frames=history.length?history.slice(-100):[captureReplayFrame(w)];
 await run(JSON.stringify({version:1,fps:readGameSettings().fps,home:{name:w.clubs.home.name,color:w.clubs.home.color},away:{name:w.clubs.away.name,color:w.clubs.away.color},frames}));
}

export async function openArchivedReplay(clip:import("../game/historic-replay").HistoricalClip){const run=bridge();if(!run)throw new Error("Native renderer not available");await run(JSON.stringify({version:1,fps:readGameSettings().fps,home:clip.home,away:clip.away,frames:clip.frames}));}
