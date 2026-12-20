import {LIVE_STEP_MS} from "@/lib/match-new/playback";
import {saveLive} from "@/lib/match/live-lock";
import {useState,useEffect,useMemo,useCallback,useRef} from "react";
import {makeLiveWorld,restoreLiveWorld,reduceNormalLive,normalLivePace,matchState,type LiveInput,type LiveAction} from "@/lib/match-new/live-session";
import type {MatchWorld} from "@/lib/match-new/model";
export function useLiveSession(input:LiveInput&{storageKey:string}){
 const saveKey="cc-match-v3:"+input.storageKey;
 const [world,update]=useState<MatchWorld>(()=>makeLiveWorld(input)),[ready,setReady]=useState(false);
 const latest=useRef(world);latest.current=world;
 const dispatch=useCallback((action:LiveAction)=>update(w=>{
  if(typeof window.matchMedia==="function"&&window.matchMedia("(orientation: portrait)").matches&&
    (action.type==="TICK"||action.type==="TOGGLE"||action.type==="RESUME_HALF"||action.type==="SPEED"&&action.speed!==0))return reduceNormalLive(w,{type:"SPEED",speed:0});
  return reduceNormalLive(w,action);
 }),[]);
 useEffect(()=>{let raw:string|null=null;try{raw=localStorage.getItem(saveKey);}catch{}update(normalLivePace(restoreLiveWorld(raw,makeLiveWorld(input))));setReady(true);},[saveKey]);
 useEffect(()=>{if(!ready||!world.running||world.finished)return;const t=window.setInterval(()=>dispatch({type:"TICK"}),LIVE_STEP_MS);return()=>clearInterval(t);},[ready,world.running,world.finished,dispatch]);
 useEffect(()=>{if(!ready)return;if(!world.running||world.elapsed%18===0){saveLive(input.storageKey,world);}},[world,ready,saveKey]);
 useEffect(()=>{const pause=()=>{if(!ready)return;saveLive(input.storageKey,latest.current);dispatch({type:"SPEED",speed:0});};const visibility=()=>{if(document.hidden)pause();};window.addEventListener("ccw-app-pause",pause);window.addEventListener("pagehide",pause);document.addEventListener("visibilitychange",visibility);return()=>{window.removeEventListener("ccw-app-pause",pause);window.removeEventListener("pagehide",pause);document.removeEventListener("visibilitychange",visibility);};},[saveKey,dispatch,ready]);
 useEffect(()=>{if(typeof window.matchMedia!=="function")return;const orientation=window.matchMedia("(orientation: portrait)");const pause=()=>{if(orientation.matches)dispatch({type:"SPEED",speed:0});};orientation.addEventListener("change",pause);pause();return()=>orientation.removeEventListener("change",pause);},[dispatch]);
 return {world,update,dispatch,ready,state:useMemo(()=>matchState(world),[world]),saveKey};
}
