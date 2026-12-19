// Cada conta possui seu próprio espaço de carreiras neste aparelho.
// Saves antigos sem proprietário são preservados; só a conta owner pode importá-los.
import type { CareerV2 } from "./career";
import { clubById,registerClubIdentities } from "./clubs";
import {dataPackClubCatalog} from "./datapack";

const SLOT_PREFIX = "ccw-slot:";
const ACTIVE_PREFIX = "ccw-active-slot:";
const LEGACY_SLOT_PREFIX = "ccw-slot-";

export type CareerSlot = {
  id: string; name: string; manager: string; clubId: string; clubName: string;
  season: string; division: string; updatedAt: string; balance: number;
};
function accountScope(userId: string | null): string { return userId ? encodeURIComponent(userId) : "guest"; }
function slotPrefix(userId: string | null) { return SLOT_PREFIX + accountScope(userId) + ":"; }
function slotKey(id: string, userId: string | null) { return slotPrefix(userId) + id; }
function activeKey(userId: string | null) { return ACTIVE_PREFIX + accountScope(userId); }
export function newSlotId() {
  const id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID() : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  return "slot-" + id;
}
export function isCareerSnapshot(value: unknown): value is CareerV2 {
  if (!value || typeof value !== "object") return false;
  const career = value as Partial<CareerV2>;
  return career.version === 2 && typeof career.manager === "string" && typeof career.clubId === "string"
    && typeof career.season === "string" && typeof career.date === "string" && typeof career.balance === "number"
    && Array.isArray(career.squad) && Array.isArray(career.fixtures);
}
function divisionFromCareer(career: CareerV2): string {
  const divisions = career.seasonState?.divisions;
  if (divisions) for (const [division, ids] of Object.entries(divisions)) {
    if (Array.isArray(ids) && ids.includes(career.clubId)) return division;
  }
  return "A";
}
export function listSlots(userId: string | null = null): CareerSlot[] {
  const slots: CareerSlot[] = [];
  try {
    const prefix = slotPrefix(userId);
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) {
      if (!key?.startsWith(prefix)) continue;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const career: unknown = JSON.parse(raw);
        if (career && typeof career==="object" && "indexedSlot" in career && career.indexedSlot===true && "summary" in career) {
          const summary=career.summary as CareerSlot;
          if(summary?.id===key.slice(prefix.length))slots.push(summary);
          continue;
        }
        if (!isCareerSnapshot(career)) continue;
        let clubName = career.clubId;
        try { registerClubIdentities(career.seasonState?.clubs??[]);clubName = dataPackClubCatalog().find(x=>x.id===career.clubId&&!/^\d+$/.test(x.name))?.name??career.seasonState?.clubs.find(x=>x.id===career.clubId&&!/^\d+$/.test(x.name))?.name??clubById(career.clubId).name; } catch { /* clube removido */ }
        slots.push({ id: key.slice(prefix.length), name: career.manager, manager: career.manager,
          clubId: career.clubId, clubName, season: career.season, division: divisionFromCareer(career),
          updatedAt: career.date, balance: career.balance });
      } catch { /* ignora slot inválido */ }
    }
  } catch { /* localStorage indisponível */ }
  return slots.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export function getSlot(id: string, userId: string | null = null): CareerV2 | null {
  try {
    const raw = localStorage.getItem(slotKey(id, userId));
    if (!raw) return null;
    const career: unknown = JSON.parse(raw);
    return isCareerSnapshot(career) ? career : null;
  } catch { return null; }
}
export function saveSlot(id: string, career: CareerV2, userId: string | null = null): void {
  localStorage.setItem(slotKey(id, userId), JSON.stringify(career));
}
export function createSlot(manager: string, clubId: string, career: CareerV2, userId: string | null = null): string {
  const id = newSlotId();
  saveSlot(id, { ...career, manager: manager.trim(), clubId }, userId);
  setActiveSlot(id, userId);
  if(getActiveSlot(userId)!==id)throw Error("Não foi possível selecionar a carreira salva.");
  return id;
}
export function deleteSlot(id: string, userId: string | null = null): void {
  localStorage.removeItem(slotKey(id, userId));
  if (getActiveSlot(userId) === id) setActiveSlot(null, userId);
}
export function renameSlot(id: string, name: string, userId: string | null = null): void {
  const normalizedName = name.trim();
  if (!normalizedName) return;
  const career = getSlot(id, userId);
  if (career) saveSlot(id, { ...career, manager: normalizedName }, userId);
}
export function getActiveSlot(userId: string | null = null): string | null {
  try { return localStorage.getItem(activeKey(userId)); } catch { return null; }
}
export function setActiveSlot(id: string | null, userId: string | null = null): void {
  try {
    if (id) localStorage.setItem(activeKey(userId), id);
    else localStorage.removeItem(activeKey(userId));
  } catch { /* storage indisponível */ }
}
/** Importa slots sem namespace somente para o proprietário autenticado. Não apaga a origem. */
export function migrateLegacySlots(userId: string, isOwner: boolean): number {
  if (!isOwner || !userId) return 0;
  let copied = 0;
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i));
    for (const key of keys) {
      if (!key?.startsWith(LEGACY_SLOT_PREFIX) || key.startsWith(SLOT_PREFIX)) continue;
      const id = key.slice(LEGACY_SLOT_PREFIX.length);
      if (getSlot(id, userId)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed: unknown = JSON.parse(raw);
      if (!isCareerSnapshot(parsed)) continue;
      saveSlot(id, parsed, userId);
      copied++;
    }
  } catch { /* preserva os dados antigos */ }
  return copied;
}
/** Migra o save legado único para a conta indicada, sem sobrescrever slots. */
export function migrateLegacySave(userId: string | null = null, allowAccountImport = false): string | null {
  try {
    if (userId && !allowAccountImport) return null;
    if (listSlots(userId).length > 0) return null;
    const legacy = localStorage.getItem("ccw-career-v2");
    if (!legacy) return null;
    const parsed: unknown = JSON.parse(legacy);
    if (!isCareerSnapshot(parsed)) return null;
    const id = newSlotId();
    saveSlot(id, parsed, userId);
    setActiveSlot(id, userId);
    return id;
  } catch { return null; }
}

/** Reset all locally stored career saves for the new DataPack world. Bux/account keys are intentionally untouched. */
export function resetAllCareerSlotsForWorldImport(): number {
  let removed = 0;
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((key): key is string => !!key);
    for (const key of keys) {
      if (key.startsWith(SLOT_PREFIX) || key.startsWith(ACTIVE_PREFIX) || key.startsWith(LEGACY_SLOT_PREFIX) || key === "ccw-career-v2") {
        localStorage.removeItem(key);
        removed++;
      }
    }
  } catch { /* never touch unrelated account data */ }
  return removed;
}

// Large careers can exceed the WebView's localStorage quota. Only replace the
// old snapshot with a compact index after the IndexedDB transaction commits.
function openCareerDB():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const r=indexedDB.open("ccw-career-durable-v1",1);
    r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains("slots"))r.result.createObjectStore("slots");};
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
  });
}
async function slotDB<T>(mode:IDBTransactionMode,operation:(store:IDBObjectStore)=>IDBRequest<T>):Promise<T>{
  const db=await openCareerDB();
  try{return await new Promise<T>((resolve,reject)=>{
    const tx=db.transaction("slots",mode),req=operation(tx.objectStore("slots"));
    tx.oncomplete=()=>resolve(req.result);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??Error("Career storage aborted"));
  });}finally{db.close();}
}
export async function getSlotDurable(id:string,userId:string|null):Promise<CareerV2|null>{
  const local=getSlot(id,userId);
  if(local)return local;
  try{const c=await slotDB("readonly",s=>s.get(slotKey(id,userId)));return isCareerSnapshot(c)?c:null;}catch{return null;}
}
export async function saveSlotDurable(id:string,c:CareerV2,userId:string|null):Promise<void>{
  const key=slotKey(id,userId);
  try{saveSlot(id,c,userId);return;}catch(error){if(typeof indexedDB==="undefined")throw error;}
  await slotDB("readwrite",s=>s.put(c,key));
  let clubName=c.clubId;try{clubName=c.seasonState?.clubs.find(x=>x.id===c.clubId)?.name??clubById(c.clubId).name;}catch{}
  const summary:CareerSlot={id,name:c.manager,manager:c.manager,clubId:c.clubId,clubName,season:c.season,division:divisionFromCareer(c),updatedAt:c.date,balance:c.balance};
  // Reclaim only this career's redundant local copy, never another slot.
  const marker=JSON.stringify({indexedSlot:true,summary});
  try{localStorage.setItem(key,marker);}catch{localStorage.removeItem(key);localStorage.setItem(key,marker);}
}
export async function createSlotDurable(manager:string,clubId:string,c:CareerV2,userId:string|null):Promise<string>{
  const id=newSlotId();await saveSlotDurable(id,{...c,manager:manager.trim(),clubId},userId);setActiveSlot(id,userId);return id;
}
export async function deleteSlotDurable(id:string,userId:string|null):Promise<void>{
  if(typeof indexedDB!=="undefined")await slotDB("readwrite",s=>s.delete(slotKey(id,userId)));
  deleteSlot(id,userId);
}
