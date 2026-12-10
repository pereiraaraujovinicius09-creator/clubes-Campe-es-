// Armazenamento de carreira por slot de carreira.
// Espelha a interface usada pelo Game (load/save/status/subscribe/retry) mas
// opera no localStorage de slots (career-slots.ts), preservando o save único
// anterior e o salvamento na nuvem via supabase quando houver usuário.
import type { CareerV2 } from "./career";
import {initializeDataPackStorage} from "./datapack";
import {
  loadCareer as loadCloudCareer,
  saveCareer as saveCloudCareer,
  getSaveStatus as cloudSaveStatus,
  subscribeSave as cloudSubscribeSave,
  retryCareerSave as cloudRetryCareerSave,
  type SaveStatus,
  type Loaded,
} from "./storage";
import {
  getSlot, saveSlot, deleteSlot, listSlots, createSlot, renameSlot,
  setActiveSlot, getActiveSlot, migrateLegacySave, type CareerSlot,
} from "./career-slots";

const GUEST_LEGACY_KEY = "ccw-career-v2";
const scope=(slotId:string|null,userId:string|null)=>JSON.stringify([userId,slotId]);
const localStatus=new Map<string,SaveStatus>(),localListeners=new Map<string,Set<()=>void>>();
function setLocalStatus(slotId:string|null,userId:string|null,status:SaveStatus){const key=scope(slotId,userId);localStatus.set(key,status);localListeners.get(key)?.forEach(fn=>fn());}

/** Carrega a carreira de um slot. Guest sem slot ativo lê o save legado único. */
export async function loadSlotCareer(slotId: string | null, userId: string | null): Promise<Loaded> {
  await initializeDataPackStorage();
  if (!slotId) {
    // Sem slot: se há save legado único, migra para um novo slot.
    const migrated = migrateLegacySave(userId);
    if (migrated) {
      setActiveSlot(migrated, userId);
      return loadSlotCareer(migrated, userId);
    }
    return Promise.resolve({ career: null, rowId: null });
  }
  const career = getSlot(slotId, userId);
  if (!career) return Promise.resolve({ career: null, rowId: null });
  return Promise.resolve({ career, rowId: slotId });
}

/** Salva a carreira no slot e, se houver usuário, também na nuvem. */
export function saveSlotCareer(slotId: string | null, userId: string | null, c: CareerV2): Promise<string | null> {
  if (!slotId) return Promise.resolve(null);
  try { saveSlot(slotId, c, userId); } catch (error) { setLocalStatus(slotId,userId,"error");return Promise.reject(error); }
  setLocalStatus(slotId,userId,"saved");
  if (userId) {
    return saveCloudCareer(userId, slotId, c).then(() => slotId).catch(() => {setLocalStatus(slotId,userId,"pending");return slotId;});
  }
  return Promise.resolve(slotId);
}

export function getSlotSaveStatus(slotId: string | null, userId: string | null): SaveStatus {
  const local=localStatus.get(scope(slotId,userId));
  if(local==="error")return "error";
  if (userId) {const cloud=cloudSaveStatus(userId);return cloud==="idle"?(local??"pending"):cloud;}
  return slotId ? local??"saved" : "idle";
}

export function subscribeSlotSave(slotId: string | null, userId: string | null, callback: () => void) {
  const key=scope(slotId,userId),listeners=localListeners.get(key)??new Set<()=>void>();localListeners.set(key,listeners);listeners.add(callback);const off=userId?cloudSubscribeSave(userId,callback):()=>{};
  return ()=>{listeners.delete(callback);off();};
}

export function retrySlotSave(slotId: string | null, userId: string | null, c: CareerV2 | null) {
  if (!slotId || !c) return Promise.resolve();
  return saveSlotCareer(slotId,userId,c);
}

export { deleteSlot, renameSlot, createSlot, getSlot, listSlots, setActiveSlot, getActiveSlot, migrateLegacySave, type CareerSlot, GUEST_LEGACY_KEY };
export type { CareerSlot, SaveStatus };
