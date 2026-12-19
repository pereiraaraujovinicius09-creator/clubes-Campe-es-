import {applyGameSettings,readGameSettings} from "@/lib/presentation/game-settings";
import {useEffect,useRef,useState,type ReactNode} from "react";
import {motion,useReducedMotion} from "motion/react";
import {Volume2,VolumeX,Vibrate,ChevronRight} from "lucide-react";
import {emitFeedback,pauseFeedback,readFeedback,setFeedback,unlockFeedback} from "@/lib/presentation/feedback";
import "./game-presentation.css";
export function DynamicTask({title,detail,priority=50,onClick}:{title:string;detail:string;priority?:number;onClick:()=>void}){
 const reduced=useReducedMotion()||!readGameSettings().effects;
 return <motion.button type="button" className="ccx-task" data-urgency={priority>=90?"high":priority>=75?"medium":"normal"} initial={false} animate={{opacity:1}} {...(!reduced?{whileTap:{scale:.985}}:{})} transition={{duration:.12}} onClick={onClick}><span><b>{title}</b><small>{detail}</small></span><ChevronRight size={16}/></motion.button>;
}
export function AnimatedMeter({value,label,severity="normal"}:{value:number;label:string;severity?:"normal"|"warning"|"urgent"}){
 const reduced=useReducedMotion()||!readGameSettings().effects,n=Math.max(0,Math.min(100,Number.isFinite(value)?value:0));
 return <span className="ccx-meter" role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(n)} data-severity={severity}><motion.i initial={false} animate={{scaleX:n/100}} transition={{duration:reduced?0:.25,ease:"easeOut"}}/></span>;
}
export function FeedbackControls(){const [prefs,setPrefs]=useState({sound:false,haptics:false});useEffect(()=>setPrefs(readFeedback()),[]);
 const change=(key:"sound"|"haptics")=>{const next={...prefs,[key]:!prefs[key]};setPrefs(next);setFeedback(next);emitFeedback("tap");};
 return <><button type="button" title="Som da interface" aria-label="Som da interface" aria-pressed={prefs.sound} onClick={()=>change("sound")} data-feedback="off">{prefs.sound?<Volume2 size={15}/>:<VolumeX size={15}/>}</button><button type="button" title="Vibração da interface" aria-label="Vibração da interface" aria-pressed={prefs.haptics} onClick={()=>change("haptics")} data-feedback="off"><Vibrate size={15}/></button></>;
}
export function PresentationBoundary({page,children}:{page:string;children:ReactNode}){
 const previous=useRef(page);
 useEffect(()=>applyGameSettings(readGameSettings()),[]);
 useEffect(()=>{const visibility=()=>{if(document.hidden)pauseFeedback();};window.addEventListener("pagehide",pauseFeedback);document.addEventListener("visibilitychange",visibility);return()=>{window.removeEventListener("pagehide",pauseFeedback);document.removeEventListener("visibilitychange",visibility);pauseFeedback();};},[]);
 useEffect(()=>{if(previous.current!==page){previous.current=page;emitFeedback("navigate");}},[page]);
 return <div className="ccx-boundary" onPointerDownCapture={()=>unlockFeedback()} onClickCapture={e=>{const node=e.target instanceof Element?e.target.closest("button"):null;if(!node||node.disabled||node.dataset["feedback"]==="off"||node.closest(".cc86-main-nav"))return;emitFeedback(node.dataset["feedback"]==="tactic"?"tactic":"tap");}}>{children}</div>;
}
