import {readGameSettings} from "@/lib/presentation/game-settings";
import {useEffect,useRef,useState} from "react";
import {Volume2,VolumeX,Users} from "lucide-react";
import {chooseChant,chantUrl,isFiel,loadBundledChantPack,type ChantPack} from "@/lib/game/fiel-chants";
import {StadiumAudio} from "@/lib/game/stadium-audio";
import {crowdIntensity,type SupportersProfile} from "@/lib/game/supporters";
const fallback=(name:string):SupportersProfile=>({name:"Torcida do "+name,kind:"generic",intensity:.65,special:false});
export function StadiumCrowd({homeName,home,awayName,away,running,minute,homeGoals,awayGoals,chances=0,momentum=0,compact=false,finished=false}:{homeName:string;home?:SupportersProfile;awayName:string;away?:SupportersProfile;running:boolean;minute:number;homeGoals:number;awayGoals:number;chances?:number;momentum?:number;compact?:boolean;finished?:boolean}){
 const profile=home??fallback(homeName),visitors=away??fallback(awayName);
 const [enabled,setEnabled]=useState(false),[volume,setVolume]=useState(()=>Math.min(70,readGameSettings().crowdVolume)),[error,setError]=useState("");
 const audio=useRef<StadiumAudio|null>(null),alive=useRef(true),previous=useRef({homeGoals,awayGoals,chances});
 const fiel=isFiel(homeName)||isFiel(awayName),fielHome=isFiel(homeName),opponent=fielHome?awayName:homeName;
 const [pack,setPack]=useState<ChantPack|null>(null);
 const recording=useRef<HTMLAudioElement|null>(null),url=useRef<string|null>(null),lastTrack=useRef<string|undefined>(undefined),recentTracks=useRef<string[]>([]),lastGoals=useRef(fielHome?homeGoals:awayGoals);
 const situation=useRef({running,minute,homeGoals,awayGoals,momentum,enabled,volume,opponent,fielHome,finished,fiel});situation.current={running,minute,homeGoals,awayGoals,momentum,enabled,volume,opponent,fielHome,finished,fiel};
 useEffect(()=>{let active=true;if(fiel)void loadBundledChantPack().then(p=>{if(active)setPack(p);}).catch(()=>{if(active)setPack(null);});else setPack(null);return()=>{active=false;};},[fiel]);
 const stopRecording=()=>{recording.current?.pause();if(recording.current){recording.current.onended=null;recording.current.onerror=null;recording.current.src="";}recording.current=null;if(url.current)URL.revokeObjectURL(url.current);url.current=null;};
 useEffect(()=>{return stopRecording;},[]);
 const playChant=(goal=false)=>{
  const v=situation.current;if(!pack||!v.fiel||!v.enabled||(!v.running&&!v.finished)||document.hidden||!readGameSettings().crowd)return;
  const track=chooseChant(pack.tracks,v.opponent,v.minute,v.fielHome?v.homeGoals:v.awayGoals,v.fielHome?v.awayGoals:v.homeGoals,v.fielHome?v.momentum:-v.momentum,lastTrack.current,goal,v.finished,recentTracks.current);
  if(!track)return;stopRecording();lastTrack.current=track.id;
  recentTracks.current=[...recentTracks.current.filter(id=>id!==track.id),track.id].slice(-Math.max(1,pack.tracks.filter(t=>t.use!=="off").length-1));
  url.current=chantUrl(track);const a=new Audio(url.current);recording.current=a;a.volume=v.volume/100*(v.fielHome?.76:.42);a.onended=()=>{stopRecording();if(!situation.current.finished)playChant();};a.onerror=()=>{if(recording.current===a)stopRecording();};void a.play().catch(()=>{if(recording.current===a)stopRecording();});
 };
 useEffect(()=>{if(!fiel||!pack||(!running&&!finished)||!enabled||document.hidden){stopRecording();return;}if(!recording.current)playChant();return stopRecording;},[pack,fiel,running,enabled,opponent,finished]);
 useEffect(()=>{const total=fielHome?homeGoals:awayGoals;if(total>lastGoals.current&&fiel&&pack&&running&&enabled)playChant(true);lastGoals.current=total;},[homeGoals,awayGoals,fielHome,fiel,pack,running,enabled]);
 useEffect(()=>{if(recording.current)recording.current.volume=volume/100*(fielHome?.76:.42);},[volume,fielHome]);
 useEffect(()=>{const refresh=()=>{if(document.hidden)stopRecording();else if(!recording.current)playChant();};document.addEventListener("visibilitychange",refresh);return()=>document.removeEventListener("visibilitychange",refresh);},[pack,fiel,enabled,running,finished]);
 const strength=crowdIntensity(profile,homeGoals,awayGoals,minute,momentum);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;audio.current?.dispose();audio.current=null;};},[]);
 const toggle=async()=>{if(enabled){audio.current?.setActive(false);setEnabled(false);return;}
  try{setError("");audio.current??=new StadiumAudio(profile.special);await audio.current.enable();if(!alive.current)return;audio.current.setVolume(volume/100);audio.current.setIntensity(strength);audio.current.setActive(running&&!document.hidden);setEnabled(true);}
  catch{setError("Som indisponível. A partida continua normalmente.");audio.current?.dispose();audio.current=null;setEnabled(false);}
 };
 useEffect(()=>{if(!readGameSettings().crowd)return;const activate=()=>{if(!readGameSettings().crowd)return;if(!audio.current)void toggle();else if(!recording.current)playChant();};document.addEventListener("pointerup",activate);return()=>document.removeEventListener("pointerup",activate);},[pack,enabled]);
 useEffect(()=>{const refresh=()=>audio.current?.setActive(enabled&&running&&!document.hidden);refresh();document.addEventListener("visibilitychange",refresh);return()=>document.removeEventListener("visibilitychange",refresh);},[enabled,running]);
 useEffect(()=>{audio.current?.setVolume(volume/100);},[volume]);
 useEffect(()=>{audio.current?.setIntensity(strength);},[strength]);
 useEffect(()=>{const old=previous.current;previous.current={homeGoals,awayGoals,chances};if(homeGoals>old.homeGoals)audio.current?.react("home-goal");else if(awayGoals>old.awayGoals)audio.current?.react("away-goal");else if(chances>old.chances)audio.current?.react("chance");},[homeGoals,awayGoals,chances]);
 return <div className={"cc-stadium-crowd"+(compact?" cc-crowd-compact":"")} data-fiel={profile.special||undefined}><div className="cc-stadium-crowd-info"><Users size={17}/><div><b>{profile.name}</b><small>{profile.special?(pack?"FIEL · ÁUDIO REAL":"FIEL · CALDEIRÃO DA NEO QUÍMICA ARENA"):"ARQUIBANCADA MANDANTE"} · {Math.round(strength*100)}% de intensidade simulada</small><small>Visitante: {visitors.name}{profile.kind==="generic"?" · grupo principal não confirmado":""}</small></div></div>{!compact&&<div className="cc-stadium-crowd-controls"><button type="button" aria-pressed={enabled} onClick={()=>void toggle()} aria-label={enabled?"Silenciar torcida":"Ativar som da torcida"}>{enabled?<Volume2 size={17}/>:<VolumeX size={17}/>} {enabled?"Som ligado":"Ativar som"}</button>{enabled&&<label>Volume <input type="range" aria-label="Volume da torcida" min={0} max={70} value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label>}</div>}{error&&<small role="status">{error}</small>}</div>;
}
