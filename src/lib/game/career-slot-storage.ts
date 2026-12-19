// Slot-scoped autosave: one durable local snapshot plus an independent cloud queue.
import type { CareerV2 } from "./career";
import {initializeDataPackStorage} from "./datapack";
import {supabase} from "@/integrations/supabase/client";
import type {Json} from "@/integrations/supabase/types";
import {careerClub} from "./seasons";
import type {SaveStatus,Loaded} from "./storage";
import {getSlotDurable,saveSlotDurable,migrateLegacySave,setActiveSlot,isCareerSnapshot,newSlotId} from "./career-slots";
export {deleteSlot,renameSlot,createSlot,getSlot,listSlots,setActiveSlot,getActiveSlot,migrateLegacySave,type CareerSlot} from "./career-slots";
export type {SaveStatus} from "./storage";
export const GUEST_LEGACY_KEY="ccw-career-v2";
type Pending={career:CareerV2;updatedAt:string};
type Writer={status:SaveStatus;listeners:Set<()=>void>;pending:Pending|null;running:Promise<void>|null;local:Promise<void>;timer:ReturnType<typeof setTimeout>|null;attempts:number};
const writers=new Map<string,Writer>();
const scope=(slot:string|null,user:string|null)=>JSON.stringify([user,slot]);
function state(slot:string|null,user:string|null):Writer{
 const k=scope(slot,user);let w=writers.get(k);if(!w){w={status:"idle",listeners:new Set(),pending:null,running:null,local:Promise.resolve(),timer:null,attempts:0};writers.set(k,w);}return w;
}
function status(w:Writer,value:SaveStatus){w.status=value;w.listeners.forEach(fn=>fn());}
const dirtyKey=(slot:string,user:string)=>"ccw-slot-dirty:"+encodeURIComponent(user)+":"+slot;
function setDirty(slot:string,user:string,value:string|null){try{if(value)localStorage.setItem(dirtyKey(slot,user),value);else localStorage.removeItem(dirtyKey(slot,user));}catch{/* local career is still durable */}}
function dirty(slot:string,user:string){try{return localStorage.getItem(dirtyKey(slot,user));}catch{return null;}}
// Map existing slot-UUID identifiers to database UUIDs without replacing the local slot.
// Old non-UUID slot names get a stable account-scoped UUID.
export async function cloudCareerId(slot:string,user:string):Promise<string>{
 const id=slot.replace(/^slot-/,"");
 if(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id))return id.toLowerCase();
 const bytes=new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(scope(slot,user))));
 bytes[6]=(bytes[6]!&15)|80;bytes[8]=(bytes[8]!&63)|128;
 const h=Array.from(bytes.slice(0,16),b=>b.toString(16).padStart(2,"0")).join("");
 return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join("-");
}
function flush(slot:string,user:string,w:Writer):Promise<void>{
 if(w.running)return w.running;
 w.running=(async()=>{
  status(w,"saving");
  while(w.pending){
   const item=w.pending,c=item.career;
   const id=await cloudCareerId(slot,user);
   const {data,error}=await supabase.from("careers").upsert({
    id,user_id:user,club_id:c.clubId,club_name:careerClub(c,c.clubId).name,
    season:c.season,current_date:c.date.slice(0,10)+"T12:00:00Z",balance:Math.round(c.balance),
    transfer_budget:Math.round(Math.max(c.balance,0)),data:c as unknown as Json,updated_at:item.updatedAt
   },{onConflict:"id"}).select("id").single();
   if(error||!data){console.warn("[career sync]",error?.code,error?.message);throw Error(error?.message??"Cloud save unavailable");}
   if(w.pending===item){w.pending=null;setDirty(slot,user,null);}
  }
  w.attempts=0;status(w,"saved");
 })().catch(()=>{
  status(w,"pending");
  const delay=Math.min(30000,1000*2**Math.min(w.attempts++,5));
  w.timer=setTimeout(()=>{w.timer=null;void flush(slot,user,w);},delay);
 }).finally(()=>{w.running=null;});
 return w.running;
}
export async function loadSlotCareer(slot:string|null,user:string|null):Promise<Loaded>{
 await initializeDataPackStorage();
 if(!slot){const id=migrateLegacySave(user);if(id){setActiveSlot(id,user);return loadSlotCareer(id,user);}return {career:null,rowId:null};}
 const local=await getSlotDurable(slot,user);
 if(!user)return {career:local,rowId:slot};
 const w=state(slot,user);
 if(local){
   // A simple read must never upload a stale snapshot over a save from another device.
   const stamp=dirty(slot,user);
   if(stamp&&!w.pending){w.pending={career:local,updatedAt:stamp};void flush(slot,user,w);}
   return {career:local,rowId:slot};
 }
 try{
   const id=await cloudCareerId(slot,user);
   const {data,error}=await supabase.from("careers").select("data").eq("user_id",user).eq("id",id).maybeSingle();
   if(error)throw error;
   const c=data?.data as unknown as CareerV2|null;
   if(isCareerSnapshot(c)){await saveSlotDurable(slot,c,user);status(w,"saved");return {career:c,rowId:slot};}
 }catch(e){throw Error("Não foi possível recuperar a carreira da nuvem: "+(e instanceof Error?e.message:String(e)));}
 return {career:null,rowId:null};
}
export async function saveSlotCareer(slot:string|null,user:string|null,c:CareerV2):Promise<string|null>{
 if(!slot)throw Error("Nenhum slot ativo");
 const w=state(slot,user),snapshot=structuredClone(c),updatedAt=new Date().toISOString();
 status(w,"saving");
 const task=w.local.catch(()=>{}).then(async()=>{
   await saveSlotDurable(slot,snapshot,user);
   if(user){setDirty(slot,user,updatedAt);w.pending={career:snapshot,updatedAt};}
 });
 w.local=task;
 try{await task;}catch(error){status(w,"error");throw error;}
 if(!user){status(w,"saved");return slot;}
 if(w.timer){clearTimeout(w.timer);w.timer=null;}
 // Local commit is enough to leave safely; cloud may be offline or slow.
 void flush(slot,user,w);
 return slot;
}
export function getSlotSaveStatus(slot:string|null,user:string|null):SaveStatus{return slot?state(slot,user).status:"idle";}
export function subscribeSlotSave(slot:string|null,user:string|null,cb:()=>void){const w=state(slot,user);w.listeners.add(cb);return()=>{w.listeners.delete(cb);};}
export function retrySlotSave(slot:string|null,user:string|null,c:CareerV2|null){return slot&&c?saveSlotCareer(slot,user,c):Promise.resolve(null);}

/** Read only the account's save headers. Fetch the full career only on explicit restore. */
export async function listRemoteCareers(user: string) {
  if (!user) throw Error("Entre na conta para consultar a nuvem.");
  const {data, error} = await supabase.from("careers")
    .select("id,user_id,club_name,season,current_date,updated_at,manager:data->>manager")
    .eq("user_id", user)
    .order("updated_at", {ascending:false});
  if (error) throw Error("Não foi possível consultar a nuvem. Seus dados locais estão preservados.");
  return (data ?? []).filter(row => row.user_id === user && row.id).map(row => ({
    id: row.id, user: row.user_id, club: row.club_name, season: row.season,
    date: row.current_date.slice(0,10), updatedAt: row.updated_at,
    manager: typeof row.manager === "string" ? row.manager : "Treinador",
  }));
}
export type RemoteCareer = Awaited<ReturnType<typeof listRemoteCareers>>[number];

export async function restoreRemoteCareer(user: string, entry: RemoteCareer) {
  if (!user || user !== entry.user) throw Error("Esta carreira pertence a outra conta.");
  const {data,error} = await supabase.from("careers").select("id,user_id,updated_at,data")
    .eq("user_id",user).eq("id",entry.id).maybeSingle();
  if (error || !data || data.user_id !== user || data.id !== entry.id)
    throw Error("Não foi possível abrir essa carreira. Confira a conexão e tente de novo.");
  if (data.updated_at !== entry.updatedAt)
    throw Error("A carreira mudou em outro aparelho. Atualize a lista antes de restaurar.");
  if (!isCareerSnapshot(data.data)) throw Error("Os dados desta carreira estão incompletos.");
  const original = "slot-" + entry.id;
  const copy = !!(await getSlotDurable(original,user)) || !!dirty(original,user);
  const id = copy ? newSlotId() : original;
  await saveSlotDurable(id, data.data, user);
  return {id, copy};
}
