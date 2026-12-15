import type {CareerV2,Fixture} from "./career";
import type {ReplayFrame} from "../match-new/godot-replay";
export type HistoricalClip={frames:ReplayFrame[];home:{name:string;color:string};away:{name:string;color:string}};
export type StoredClip=HistoricalClip&{key:string};
export const CLIP_LIMIT=8,FRAME_LIMIT=60;
export function historicKey(year:string,f:Fixture){return JSON.stringify([year,f.id??null,f.date,f.competitionId??f.division??f.competition??"",f.round,f.home,f.away]);}
export function boundedClip(clip:HistoricalClip):HistoricalClip{
 return {home:{...clip.home},away:{...clip.away},frames:clip.frames.slice(-FRAME_LIMIT).map(f=>({...f,score:[...f.score],ball:[...f.ball],players:f.players.slice(0,22).map(p=>({...p}))}))};
}
export function archiveClip(c:CareerV2,f:Fixture,clip:HistoricalClip):void{
 if(clip.frames.length<2||f.home==="BYE"||f.away==="BYE")return;
 const key=historicKey(c.season,f);
 c.historicalClips=[{key,...boundedClip(clip)},...(c.historicalClips??[]).filter(p=>p.key!==key)].slice(0,CLIP_LIMIT);
}
