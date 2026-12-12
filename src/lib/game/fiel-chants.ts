// User-authorized stadium recordings are bundled with the game; no player imports.
export type ChantUse="off"|"normal"|"opening"|"pressure"|"support"|"victory"|"goal"|"palmeiras"|"sao-paulo"|"santos"|"sp-rivals"|"celebration";
export type ChantTrack={id:string;audio:string;use:ChantUse};
export type ChantPack={format:"nexus-fiel-v1";tracks:ChantTrack[]};
const defaults:Record<string,ChantUse>={"fiel-01":"pressure","fiel-02":"opening","fiel-03":"normal","fiel-04":"celebration","fiel-05":"opening","fiel-06":"victory","fiel-07":"support","fiel-08":"support","fiel-09":"off","fiel-10":"sao-paulo","fiel-11":"sp-rivals"};
const allowed=new Set<ChantUse>(["off","normal","opening","pressure","support","victory","goal","palmeiras","sao-paulo","santos","sp-rivals","celebration"]);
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
// Match club identities, not cities or similarly named international clubs.
export function rivalUse(name:string):ChantUse|null{
 const s=normalize(name).replace(/[^a-z0-9]+/g," ").trim();
 if(["palmeiras","se palmeiras","s e palmeiras","sociedade esportiva palmeiras","palmeiras sp"].includes(s))return "palmeiras";
 if(["sao paulo","sao paulo fc","sao paulo futebol clube","spfc","sao paulo sp"].includes(s))return "sao-paulo";
 if(["santos","santos fc","santos futebol clube","santos sp"].includes(s))return "santos";
 return null;
}
export function chooseChant(tracks:ChantTrack[],opponent:string,minute:number,goals:number,against:number,momentum:number,previous?:string,goal=false,finished=false,recent:readonly string[]=[]):ChantTrack|undefined{
 const rival=rivalUse(opponent);
 const rivalry:ChantUse[]=rival?[rival,"sp-rivals"]:[];
 // Only a validated goal recording can replace a chant on a Fiel goal. No synthetic crowd fallback.
 const priorities:ChantUse[]=finished?(goals>against?["victory"]:[]):goal?["goal"]:minute<4?["opening",...rivalry,"normal","support"]:goals<against?["support","pressure","normal","opening"]:momentum>20?["pressure",...rivalry,"celebration","normal","support","opening"]:goals>against?["celebration",...rivalry,"normal","support","pressure","opening"]:[...rivalry,"normal","support","opening","pressure","celebration"];
 const eligible=tracks.filter(t=>priorities.includes(t.use));
 if(!eligible.length)return undefined;
 const fresh=eligible.filter(t=>t.id!==previous&&!recent.includes(t.id));
 // Exhaust every eligible recording before allowing another cycle.
 const pool=fresh.length?fresh:eligible.filter(t=>t.id!==previous);
 if(!pool.length)return eligible[0];
 for(const use of priorities){
  const candidates=pool.filter(t=>t.use===use);
  if(candidates.length)return candidates[Math.floor(Math.random()*candidates.length)];
 }
 return undefined;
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
