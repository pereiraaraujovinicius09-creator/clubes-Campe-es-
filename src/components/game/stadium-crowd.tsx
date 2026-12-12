import {readGameSettings} from "@/lib/presentation/game-settings";
import {useEffect,useRef,useState} from "react";
import {Volume2,VolumeX,Users} from "lucide-react";
import {chooseChant,chantUrl,isFiel,loadChantPack,parseChantPack,saveChantPack,type ChantPack,type ChantUse} from "@/lib/game/fiel-chants";
import {StadiumAudio} from "@/lib/game/stadium-audio";
import {crowdIntensity,type SupportersProfile} from "@/lib/game/supporters";
const fallback=(name:string):SupportersProfile=>({name:"Torcida do "+name,kind:"generic",intensity:.65,special:false});
export function StadiumCrowd({homeName,home,awayName,away,running,minute,homeGoals,awayGoals,chances=0,momentum=0,compact=false}:{homeName:string;home?:SupportersProfile;awayName:string;away?:SupportersProfile;running:boolean;minute:number;homeGoals:number;awayGoals:number;chances?:number;momentum?:number;compact?:boolean}){
 const profile=home??fallback(homeName),visitors=away??fallback(awayName);
 const [enabled,setEnabled]=useState(false),[volume,setVolume]=useState(()=>Math.min(70,readGameSettings().crowdVolume)),[error,setError]=useState("");
 const audio=useRef<StadiumAudio|null>(null),alive=useRef(true),previous=useRef({homeGoals,awayGoals,chances});
 const fiel=isFiel(homeName)||isFiel(awayName),fielHome=isFiel(homeName),opponent=fielHome?awayName:homeName;
 const [pack,setPack]=useState<ChantPack|null>(null),[packStatus,setPackStatus]=useState(""),[editing,setEditing]=useState(false);
 const recording=useRef<HTMLAudioElement|null>(null),url=useRef<string|null>(null),lastTrack=useRef<string|undefined>(undefined),lastGoals=useRef(0);
 const situation=useRef({running,minute,homeGoals,awayGoals,momentum,enabled,volume,opponent,fielHome});situation.current={running,minute,homeGoals,awayGoals,momentum,enabled,volume,opponent,fielHome};
 useEffect(()=>{if(fiel)void loadChantPack().then(setPack).catch(()=>{});},[fiel]);
 const stopRecording=()=>{recording.current?.pause();if(recording.current){recording.current.onended=null;recording.current.onerror=null;recording.current.src="";}recording.current=null;if(url.current)URL.revokeObjectURL(url.current);url.current=null;};
 useEffect(()=>{return stopRecording;},[]);
 const playChant=(goal=false)=>{
  const v=situation.current;if(!pack||!v.enabled||!v.running||document.hidden||!readGameSettings().crowd)return;
  const track=chooseChant(pack.tracks,v.opponent,v.minute,v.fielHome?v.homeGoals:v.awayGoals,v.fielHome?v.awayGoals:v.homeGoals,v.fielHome?v.momentum:-v.momentum,lastTrack.current,goal);
  if(!track)return;stopRecording();lastTrack.current=track.id;
  url.current=chantUrl(track);const a=new Audio(url.current);recording.current=a;a.volume=v.volume/100*(v.fielHome?.76:.42);a.onended=()=>{stopRecording();playChant();};a.onerror=stopRecording;void a.play().catch(stopRecording);
 };
 useEffect(()=>{if(!fiel||!pack||!running||!enabled||document.hidden){stopRecording();return;}if(!recording.current)playChant();return stopRecording;},[pack,fiel,running,enabled,opponent]);
 useEffect(()=>{const total=fielHome?homeGoals:awayGoals;if(total>lastGoals.current&&fiel&&pack&&running&&enabled)playChant(true);lastGoals.current=total;},[homeGoals,awayGoals,fielHome,fiel,pack,running,enabled]);
 useEffect(()=>{if(recording.current)recording.current.volume=volume/100*(fielHome?.76:.42);},[volume,fielHome]);
 useEffect(()=>{const refresh=()=>{if(document.hidden)stopRecording();else if(!recording.current)playChant();};document.addEventListener("visibilitychange",refresh);return()=>document.removeEventListener("visibilitychange",refresh);},[pack,fiel,enabled,running]);
 const importPack=async(file:File)=>{try{if(file.size>16_000_000)throw Error("Pacote muito grande.");const p=parseChantPack(await file.text());await saveChantPack(p);setPack(p);setPackStatus("Torcida real instalada neste aparelho.");}catch(e){setPackStatus(e instanceof Error?e.message:"Não foi possível importar.");}};
 const setUse=async(id:string,use:ChantUse)=>{if(!pack)return;const next={...pack,tracks:pack.tracks.map(t=>t.id===id?{...t,use}:t)};try{await saveChantPack(next);setPack(next);}catch{setPackStatus("Falha ao salvar faixa.");}};
 const strength=crowdIntensity(profile,homeGoals,awayGoals,minute,momentum);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;audio.current?.dispose();audio.current=null;};},[]);
 const toggle=async()=>{if(enabled){audio.current?.setActive(false);setEnabled(false);return;}
  try{setError("");audio.current??=new StadiumAudio(profile.special);await audio.current.enable();if(!alive.current)return;audio.current.setVolume(volume/100);audio.current.setIntensity(strength);audio.current.setActive(running&&!document.hidden);setEnabled(true);}
  catch{setError("Som indisponível. A partida continua normalmente.");audio.current?.dispose();audio.current=null;setEnabled(false);}
 };
 useEffect(()=>{if(!readGameSettings().crowd)return;const activate=()=>{if(audio.current)return;void toggle();};document.addEventListener("pointerup",activate);return()=>document.removeEventListener("pointerup",activate);},[]);
 useEffect(()=>{const refresh=()=>audio.current?.setActive(enabled&&running&&!document.hidden);refresh();document.addEventListener("visibilitychange",refresh);return()=>document.removeEventListener("visibilitychange",refresh);},[enabled,running]);
 useEffect(()=>{audio.current?.setVolume(volume/100);},[volume]);
 useEffect(()=>{audio.current?.setIntensity(strength);},[strength]);
 useEffect(()=>{const old=previous.current;previous.current={homeGoals,awayGoals,chances};if(homeGoals>old.homeGoals)audio.current?.react("home-goal");else if(awayGoals>old.awayGoals)audio.current?.react("away-goal");else if(chances>old.chances)audio.current?.react("chance");},[homeGoals,awayGoals,chances]);
 return <div className={"cc-stadium-crowd"+(compact?" cc-crowd-compact":"")} data-fiel={profile.special||undefined}><div className="cc-stadium-crowd-info"><Users size={17}/><div><b>{profile.name}</b><small>{profile.special?"FIEL · CALDEIRÃO DA NEO QUÍMICA ARENA":"ARQUIBANCADA MANDANTE"} · {Math.round(strength*100)}% de intensidade simulada</small><small>Visitante: {visitors.name}{profile.kind==="generic"?" · grupo principal não confirmado":""}</small></div></div>{!compact&&<div className="cc-stadium-crowd-controls"><button type="button" aria-pressed={enabled} onClick={()=>void toggle()} aria-label={enabled?"Silenciar torcida":"Ativar som da torcida"}>{enabled?<Volume2 size={17}/>:<VolumeX size={17}/>} {enabled?"Som ligado":"Ativar som"}</button>{enabled&&<label>Volume <input type="range" aria-label="Volume da torcida" min={0} max={70} value={volume} onChange={e=>setVolume(Number(e.target.value))}/></label>}</div>}{fiel&&<div className="cc-fiel-pack"><small>{pack?"FIEL · áudio real importado":"FIEL · pacote de áudio real opcional"}</small>{!pack&&<label>Importar torcida <input type="file" accept=".crowdpack,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void importPack(file);}}/></label>}{pack&&<details onToggle={e=>setEditing(e.currentTarget.open)}><summary>Gerenciar cantos</summary>{editing&&pack.tracks.map(t=><label key={t.id}>{t.id}<select value={t.use} onChange={e=>void setUse(t.id,e.target.value as ChantUse)}>{(["off","normal","opening","pressure","support","victory","goal","palmeiras","sao-paulo","santos"] as ChantUse[]).map((u,i)=><option key={u} value={u}>{["Desativado","Normal","Entrada","Pressão","Apoio","Vitória","Gol","Palmeiras","São Paulo","Santos"][i]}</option>)}</select></label>)}</details>}{packStatus&&<small role="status">{packStatus}</small>}</div>}{error&&<small role="status">{error}</small>}</div>;
}
