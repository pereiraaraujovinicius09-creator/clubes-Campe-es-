import {readGameSettings} from "@/lib/presentation/game-settings";
import {useEffect,useRef,useState} from "react";
import {Volume2,VolumeX,Users} from "lucide-react";
import {StadiumAudio} from "@/lib/game/stadium-audio";
import {crowdIntensity,type SupportersProfile} from "@/lib/game/supporters";
const fallback=(name:string):SupportersProfile=>({name:"Torcida do "+name,kind:"generic",intensity:.65,special:false});
export function StadiumCrowd({homeName,home,awayName,away,running,minute,homeGoals,awayGoals,chances=0,momentum=0,compact=false}:{homeName:string;home?:SupportersProfile;awayName:string;away?:SupportersProfile;running:boolean;minute:number;homeGoals:number;awayGoals:number;chances?:number;momentum?:number;compact?:boolean}){
 const profile=home??fallback(homeName),visitors=away??fallback(awayName);
 const [enabled,setEnabled]=useState(false),[volume,setVolume]=useState(()=>Math.min(70,readGameSettings().crowdVolume)),[error,setError]=useState("");
 const audio=useRef<StadiumAudio|null>(null),alive=useRef(true),previous=useRef({homeGoals,awayGoals,chances});
 const strength=crowdIntensity(profile,homeGoals,awayGoals,minute,momentum);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;audio.current?.dispose();audio.current=null;};},[]);
 const toggle=async()=>{if(enabled){audio.current?.setActive(false);setEnabled(false);return;}
  try{setError("");audio.current??=new StadiumAudio(profile.special);await audio.current.enable();if(!alive.current)return;audio.current.setVolume(volume/100);audio.current.setIntensity(strength);audio.current.setActive(running&&!document.hidden);setEnabled(true);}
  catch{setError("Som indisponível. A partida continua normalmente.");audio.current?.dispose();audio.current=null;setEnabled(false);}
 };
 useEffect(()=>{if(!readGameSettings().crowd)return;let attempted=false;const activate=()=>{if(attempted||audio.current)return;attempted=true;void toggle();};document.addEventListener("pointerup",activate,{once:true});return()=>document.removeEventListener("pointerup",activate);},[]);
 useEffect(()=>{const refresh=()=>audio.current?.setActive(enabled&&running&&!document.hidden);refresh();document.addEventListener("visibilitychange",refresh);return()=>document.removeEventListener("visibilitychange",refresh);},[enabled,running]);
 useEffect(()=>{audio.current?.setVolume(volume/100);},[volume]);
 useEffect(()=>{audio.current?.setIntensity(strength);},[strength]);
 useEffect(()=>{const old=previous.current;previous.current={homeGoals,awayGoals,chances};if(homeGoals>old.homeGoals)audio.current?.react("home-goal");else if(awayGoals>old.awayGoals)audio.current?.react("away-goal");else if(chances>old.chances)audio.current?.react("chance");},[homeGoals,awayGoals,chances]);
 return <div className={"cc-stadium-crowd"+(compact?" cc-crowd-compact":"")} data-fiel={profile.special||undefined}><div className="cc-stadium-crowd-info"><Users size={17}/><div><b>{profile.name}</b><small>{profile.special?"FIEL · CALDEIRÃO DA NEO QUÍMICA ARENA":"ARQUIBANCADA MANDANTE"} · {Math.round(strength*100)}% de intensidade simulada</small><small>Visitante: {visitors.name}{profile.kind==="generic"?" · grupo principal não confirmado":""}</small></div></div><div className="cc-stadium-crowd-controls"><button type="button" aria-pressed={enabled} onClick={()=>void toggle()} aria-label={enabled?"Silenciar torcida":"Ativar som da torcida"}>{enabled?<Volume2 size={17}/>:<VolumeX size={17}/>} {enabled?"Som ligado":"Ativar som"}</button>{enabled&&<label>Volume <input type="range" aria-label="Volume da torcida" min={0} max={70} value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label>}</div>{error&&<small role="status">{error}</small>}</div>;
}
