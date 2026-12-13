import {useState,useEffect,useMemo,useCallback,useRef} from "react";
import {makeLiveWorld,restoreLiveWorld,reduceLive,matchState,type LiveInput,type LiveAction} from "@/lib/match-new/live-session";
import type {MatchWorld} from "@/lib/match-new/model";
export function useLiveSession(input:LiveInput&{storageKey:string}){
 const saveKey="cc-match-v3:"+input.storageKey;
 const [world,update]=useState<MatchWorld>(()=>makeLiveWorld(input)),[ready,setReady]=useState(false);
 const latest=useRef(world);latest.current=world;
 const dispatch=useCallback((action:LiveAction)=>update(w=>reduceLive(w,action)),[]);
 useEffect(()=>{let raw:string|null=null;try{raw=localStorage.getItem(saveKey);}catch{}update(restoreLiveWorld(raw,makeLiveWorld(input)));setReady(true);},[saveKey]);
 useEffect(()=>{if(!ready||!world.running||world.finished)return;const t=window.setInterval(()=>dispatch({type:"TICK"}),85);return()=>clearInterval(t);},[ready,world.running,world.finished,dispatch]);
 useEffect(()=>{if(!ready)return;if(!world.running||world.elapsed%18<(world.playbackSpeed??1)){try{localStorage.setItem(saveKey,JSON.stringify({...world,running:false}));}catch{}}},[world,ready,saveKey]);
 useEffect(()=>{const pause=()=>{const paused={...latest.current,running:false};try{localStorage.setItem(saveKey,JSON.stringify(paused));}catch{}dispatch({type:"SPEED",speed:0});};const visibility=()=>{if(document.hidden)pause();};window.addEventListener("ccw-app-pause",pause);window.addEventListener("pagehide",pause);document.addEventListener("visibilitychange",visibility);return()=>{window.removeEventListener("ccw-app-pause",pause);window.removeEventListener("pagehide",pause);document.removeEventListener("visibilitychange",visibility);};},[saveKey,dispatch]);
 return {world,update,dispatch,ready,state:useMemo(()=>matchState(world),[world]),saveKey};
}
