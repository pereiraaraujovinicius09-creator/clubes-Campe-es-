import {readGameSettings} from "./game-settings";
export type FeedbackEvent="tap"|"navigate"|"drawer"|"tactic"|"urgent"|"transfer"|"goal";
export type FeedbackPreferences={sound:boolean;haptics:boolean};
export interface AudioBackend{play(event:FeedbackEvent):void;pause?():void;dispose?():void}
const config:Record<FeedbackEvent,{cooldown:number;hz:number;ms:number;haptic:"tick"|"confirm"|"alert"}>={
 tap:{cooldown:100,hz:440,ms:45,haptic:"tick"},navigate:{cooldown:200,hz:520,ms:65,haptic:"tick"},drawer:{cooldown:220,hz:360,ms:90,haptic:"tick"},tactic:{cooldown:400,hz:620,ms:90,haptic:"confirm"},urgent:{cooldown:3000,hz:260,ms:140,haptic:"alert"},transfer:{cooldown:1200,hz:780,ms:160,haptic:"confirm"},goal:{cooldown:700,hz:690,ms:200,haptic:"confirm"}};
export const FMOD_EVENTS:Record<FeedbackEvent,string>={tap:"event:/UI/Tap",navigate:"event:/UI/Navigate",drawer:"event:/UI/Drawer",tactic:"event:/UI/Tactic",urgent:"event:/UI/Urgent",transfer:"event:/UI/Transfer",goal:"event:/Match/Goal"};
type NativePlugin={pulse(args:{kind:"tick"|"confirm"|"alert"}):Promise<unknown>};
function nativeHaptics(kind:"tick"|"confirm"|"alert"){const cap=(window as unknown as {Capacitor?:{Plugins?:{GameFeedback?:NativePlugin}}}).Capacitor;const plugin=cap?.Plugins?.GameFeedback;if(plugin){void plugin.pulse({kind}).catch(()=>{});return;}try{navigator.vibrate?.(kind==="tick"?8:kind==="confirm"?18:[15,35,15]);}catch{}}
class ProceduralAudio implements AudioBackend{
 private ctx?:AudioContext;private voices=0;
 unlock(){if(typeof window==="undefined")return;try{const C=window.AudioContext??(window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;if(!C)return;this.ctx??=new C();void this.ctx.resume().catch(()=>{});}catch{}}
 play(event:FeedbackEvent){const ctx=this.ctx;if(!ctx||ctx.state!=="running"||this.voices>=3)return;const volume=readGameSettings().uiVolume/100;if(volume<=0)return;const c=config[event],now=ctx.currentTime,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type="sine";osc.frequency.setValueAtTime(c.hz,now);osc.frequency.exponentialRampToValueAtTime(c.hz*(event==="transfer"||event==="goal"?1.5:.75),now+c.ms/1000);gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(Math.max(.0011,.035*volume),now+.008);gain.gain.exponentialRampToValueAtTime(.001,now+c.ms/1000);osc.connect(gain).connect(ctx.destination);this.voices++;osc.onended=()=>{this.voices=Math.max(0,this.voices-1);osc.disconnect();gain.disconnect();};osc.start(now);osc.stop(now+c.ms/1000+.01);}
 pause(){if(this.ctx?.state==="running")void this.ctx.suspend().catch(()=>{});}
 dispose(){if(this.ctx){void this.ctx.close().catch(()=>{});this.ctx=undefined;}}
}
export class FeedbackGate{
 private last=new Map<FeedbackEvent,number>();private ids=new Set<string>();
 allow(event:FeedbackEvent,now:number,id?:string){if(id&&this.ids.has(event+":"+id))return false;if(now-(this.last.get(event)??-Infinity)<config[event].cooldown)return false;this.last.set(event,now);if(id){this.ids.add(event+":"+id);if(this.ids.size>256)this.ids.delete(this.ids.values().next().value!);}return true;}
}
const defaultPrefs:FeedbackPreferences={sound:false,haptics:false};
export function readFeedback():FeedbackPreferences{try{const raw=JSON.parse(localStorage.getItem("ccw-feedback-v1")??"null");return {sound:raw?.sound===true,haptics:raw?.haptics===true};}catch{return {...defaultPrefs};}}
const localAudio=new ProceduralAudio(),gate=new FeedbackGate();let backend:AudioBackend=localAudio;
export function configureAudioBackend(next?:AudioBackend){if(backend!==localAudio)backend.dispose?.();else localAudio.pause();backend=next??localAudio;}
export function setFeedback(p:FeedbackPreferences){try{localStorage.setItem("ccw-feedback-v1",JSON.stringify(p));}catch{}if(!p.sound)backend.pause?.();else if(backend===localAudio)localAudio.unlock();if(!p.haptics&&typeof navigator!=="undefined")try{navigator.vibrate?.(0);}catch{}}
export function unlockFeedback(){if(readFeedback().sound&&backend===localAudio)localAudio.unlock();}
export function pauseFeedback(){backend.pause?.();if(typeof navigator!=="undefined")try{navigator.vibrate?.(0);}catch{}}
export function emitFeedback(event:FeedbackEvent,id?:string){if(typeof document==="undefined"||document.hidden)return;const p=readFeedback();if(!p.sound&&!p.haptics)return;if(!gate.allow(event,performance.now(),id))return;if(p.sound){try{backend.play(event);}catch{}}if(p.haptics)nativeHaptics(config[event].haptic);}
