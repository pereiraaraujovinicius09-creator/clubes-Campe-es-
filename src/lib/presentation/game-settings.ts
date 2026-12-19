export type FpsLimit=30|60|90|120;
export type GraphicsQuality="low"|"medium"|"high";
export type GameSettings={fps:FpsLimit;quality:GraphicsQuality;effects:boolean;cinematics?:boolean;showFps:boolean;crowd:boolean;crowdVolume:number;uiVolume:number};
export const DEFAULT_SETTINGS:GameSettings={fps:60,quality:"medium",effects:true,cinematics:true,showFps:false,crowd:false,crowdVolume:45,uiVolume:65};
const KEY="ccw-game-settings-v1";
const volume=(v:unknown,fallback:number)=>typeof v==="number"&&Number.isFinite(v)?Math.max(0,Math.min(100,Math.round(v))):fallback;
export function normalizeSettings(raw:unknown):GameSettings{
 const v=(raw&&typeof raw==="object"?raw:{}) as Partial<GameSettings>;
 return {fps:([30,60,90,120] as number[]).includes(v.fps??0)?v.fps!:60,quality:v.quality==="low"||v.quality==="medium"||v.quality==="high"?v.quality:"medium",effects:typeof v.effects==="boolean"?v.effects:true,cinematics:v.cinematics!==false,showFps:v.showFps===true,crowd:v.crowd===true,crowdVolume:volume(v.crowdVolume,45),uiVolume:volume(v.uiVolume,65)};
}
export function readGameSettings(){try{return normalizeSettings(JSON.parse(localStorage.getItem(KEY)??"null"));}catch{return {...DEFAULT_SETTINGS};}}
type NativeDisplay={setDisplay(args:{fps:number}):Promise<unknown>};
export function applyGameSettings(s:GameSettings){
 if(typeof window==="undefined")return;
 document.documentElement.dataset["ccwEffects"]=s.effects?"on":"off";
 document.documentElement.dataset["ccwQuality"]=s.quality;
 const cap=(window as unknown as {Capacitor?:{Plugins?:{GameFeedback?:NativeDisplay}}}).Capacitor;
 void cap?.Plugins?.GameFeedback?.setDisplay?.({fps:s.fps}).catch(()=>{});
}
export function saveGameSettings(value:GameSettings){const s=normalizeSettings(value);try{localStorage.setItem(KEY,JSON.stringify(s));}catch{}applyGameSettings(s);return s;}
export function renderScale(quality:GraphicsQuality,dpr:number){return Math.max(.75,Math.min(dpr||1,quality==="low"?1:quality==="medium"?1.5:2));}
export class FrameCounter{
 private start:number|null=null;private count=0;
 reset(){this.start=null;this.count=0;}
 sample(now:number):number|null{if(this.start===null){this.start=now;return null;}this.count++;const elapsed=now-this.start;if(elapsed<1000)return null;const fps=Math.round(this.count*1000/elapsed);this.start=now;this.count=0;return fps;}
}
