// User-authorized stadium recordings are bundled with the game; no player imports.
export type ChantUse="off"|"normal"|"opening"|"pressure"|"support"|"victory"|"goal"|"palmeiras"|"sao-paulo"|"santos";
export type ChantTrack={id:string;audio:string;use:ChantUse};
export type ChantPack={format:"nexus-fiel-v1";tracks:ChantTrack[]};
const defaults:Record<string,ChantUse>={"fiel-01":"pressure","fiel-02":"opening","fiel-06":"victory","fiel-08":"sao-paulo","fiel-09":"support","fiel-10":"sao-paulo"};
const allowed=new Set<ChantUse>(["off","normal","opening","pressure","support","victory","goal","palmeiras","sao-paulo","santos"]);
export function parseChantPack(raw:string):ChantPack{
 if(raw.length>16_000_000)throw Error("Pacote excede 16 MB.");
 const data=JSON.parse(raw);
 if(data?.format!=="nexus-fiel-v1"||!Array.isArray(data.tracks)||!data.tracks.length||data.tracks.length>24)throw Error("Pacote inválido.");
 const seen=new Set<string>();
 const tracks=data.tracks.map((t:Partial<ChantTrack>)=>{
  if(typeof t.id!=="string"||!/^fiel-\d{2}$/.test(t.id)||seen.has(t.id)||typeof t.audio!=="string"||t.audio.length>2_000_000||!/^[-A-Za-z0-9+/]+={0,2}$/.test(t.audio))throw Error("Faixa inválida.");
  seen.add(t.id);
  return {id:t.id,audio:t.audio,use:t.use&&allowed.has(t.use)?t.use:defaults[t.id]??"off"};
 });
 return {format:"nexus-fiel-v1",tracks};
}
const normalize=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export const isFiel=(name:string)=>/\bcorinthians\b/.test(normalize(name));
export function rivalUse(name:string):ChantUse|null{
 const s=normalize(name);
 if(/\bpalmeiras\b/.test(s))return "palmeiras";
 if(/\bsao[ -]paulo\b/.test(s))return "sao-paulo";
 if(/\bsantos\b/.test(s))return "santos";
 return null;
}
export function chooseChant(tracks:ChantTrack[],opponent:string,minute:number,goals:number,against:number,momentum:number,previous?:string,goal=false,finished=false):ChantTrack|undefined{
 const rival=rivalUse(opponent);
 const priorities:ChantUse[]=finished?(goals>against?["victory"]:[]):goal?["goal",...(rival&&goals>=against?[rival]:[]),"normal","support","opening"]:minute<4?["opening","normal","support"]:goals<against?["support","pressure","normal","opening"]:rival&&goals>=against? [rival,"pressure","normal","support","opening"]:momentum>20?["pressure","normal","support","opening"]:["normal","support","opening","pressure"];
 for(const use of priorities){
  const candidates=tracks.filter(t=>t.use===use&&t.id!==previous);
  if(candidates.length)return candidates[Math.floor(Math.random()*candidates.length)];
 }
 return tracks.find(t=>priorities.includes(t.use));
}
let bundle:Promise<ChantPack>|null=null;
export function loadBundledChantPack():Promise<ChantPack>{
 if(!bundle)bundle=fetch(import.meta.env.BASE_URL+"audio/fiel.crowdpack.json").then(async response=>{
  if(!response.ok)throw Error("Áudio da Fiel indisponível.");
  return parseChantPack(await response.text());
 }).catch(error=>{bundle=null;throw error;});
 return bundle;
}
export function chantUrl(track:ChantTrack){const bytes=Uint8Array.from(atob(track.audio),c=>c.charCodeAt(0));return URL.createObjectURL(new Blob([bytes],{type:"audio/mpeg"}));}
