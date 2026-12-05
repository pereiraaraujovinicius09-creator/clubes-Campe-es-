// Armazenamento de carreira por slot de carreira.
// Espelha a interface usada pelo Game (load/save/status/subscribe/retry) mas
// opera no localStorage de slots (career-slots.ts), preservando o save único
// anterior e o salvamento na nuvem via supabase quando houver usuário.
import type { CareerV2 } from "./career";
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

/** Carrega a carreira de um slot. Guest sem slot ativo lê o save legado único. */
export function loadSlotCareer(slotId: string | null, userId: string | null): Promise<Loaded> {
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
  try { saveSlot(slotId, c, userId); } catch { /* sem armazenamento */ }
  if (userId) {
    return saveCloudCareer(userId, slotId, c).then(() => slotId).catch(() => slotId);
  }
  return Promise.resolve(slotId);
}

export function getSlotSaveStatus(slotId: string | null, userId: string | null): SaveStatus {
  if (userId) return cloudSaveStatus(userId);
  return slotId ? "saved" : "idle";
}

export function subscribeSlotSave(slotId: string | null, userId: string | null, callback: () => void) {
  if (userId) return cloudSubscribeSave(userId, callback);
  return () => {};
}

export function retrySlotSave(slotId: string | null, userId: string | null, c: CareerV2 | null) {
  if (!slotId || !c) return Promise.resolve();
  if (userId) return cloudRetryCareerSave(userId).then(() => slotId).catch(() => slotId);
  try { saveSlot(slotId, c, userId); } catch {}
  return Promise.resolve(slotId);
}

export { deleteSlot, renameSlot, createSlot, getSlot, listSlots, setActiveSlot, getActiveSlot, migrateLegacySave, type CareerSlot, GUEST_LEGACY_KEY };
export type { CareerSlot, SaveStatus };
