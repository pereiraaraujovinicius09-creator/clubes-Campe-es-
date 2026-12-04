// Gerenciamento de múltiplos slots de carreira.
// Cada slot é uma carreira completa (CareerV2) salva de forma independente.
// Nunca sobrescreve dados de outro slot. Persiste em localStorage; o slot ativo
// é lembrado para o jogo abrir direto na carreira certa.
import type { CareerV2 } from "./career";
import { clubById } from "./clubs";

const SLOT_PREFIX = "ccw-slot-";
const ACTIVE_KEY = "ccw-active-slot";

export type CareerSlot = {
  id: string;
  name: string;
  manager: string;
  clubId: string;
  clubName: string;
  season: string;
  division: string;
  updatedAt: string;
  balance: number;
};

function slotKey(id: string) {
  return `${SLOT_PREFIX}${id}`;
}

function newSlotId() {
  const id = typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `slot-${id}`;
}

function isCareerSnapshot(value: unknown): value is CareerV2 {
  if (!value || typeof value !== "object") return false;
  const career = value as Partial<CareerV2>;
  return career.version === 2
    && typeof career.manager === "string"
    && typeof career.clubId === "string"
    && typeof career.season === "string"
    && typeof career.date === "string"
    && typeof career.balance === "number"
    && Array.isArray(career.squad)
    && Array.isArray(career.fixtures);
}

function divisionFromCareer(career: CareerV2): string {
  const divisions = career.seasonState?.divisions;
  if (divisions) {
    for (const [division, ids] of Object.entries(divisions)) {
      if (Array.isArray(ids) && ids.includes(career.clubId)) return division;
    }
  }
  return "A";
}

export function listSlots(): CareerSlot[] {
  const slots: CareerSlot[] = [];
  try {
    // Snapshot das chaves evita pular entradas quando o storage muda durante a leitura.
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
    for (const key of keys) {
      if (!key?.startsWith(SLOT_PREFIX)) continue;
      try {
        const raw = localStorage.getItem(key);
        if (!raw) continue;
        const career: unknown = JSON.parse(raw);
        if (!isCareerSnapshot(career)) continue;
        let clubName = career.clubId;
        try {
          clubName = clubById(career.clubId).name;
        } catch {
          // Mantém o ID como fallback para clubes removidos ou personalizados.
        }
        slots.push({
          id: key.slice(SLOT_PREFIX.length),
          name: career.manager,
          manager: career.manager,
          clubId: career.clubId,
          clubName,
          season: career.season,
          division: divisionFromCareer(career),
          updatedAt: career.date,
          balance: career.balance,
        });
      } catch {
        // Um slot corrompido não deve impedir a listagem dos demais.
      }
    }
  } catch {
    // localStorage pode estar indisponível em navegação privada ou SSR.
  }
  return slots.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getSlot(id: string): CareerV2 | null {
  try {
    const raw = localStorage.getItem(slotKey(id));
    if (!raw) return null;
    const career: unknown = JSON.parse(raw);
    return isCareerSnapshot(career) ? career : null;
  } catch {
    return null;
  }
}

export function saveSlot(id: string, career: CareerV2): void {
  try {
    localStorage.setItem(slotKey(id), JSON.stringify(career));
  } catch {
    // Sem armazenamento disponível; não interrompe a partida.
  }
}

export function createSlot(manager: string, clubId: string, career: CareerV2): string {
  const id = newSlotId();
  // Não altera o objeto mantido pelo fluxo de criação de carreira.
  const snapshot: CareerV2 = { ...career, manager: manager.trim(), clubId };
  saveSlot(id, snapshot);
  setActiveSlot(id);
  return id;
}

export function deleteSlot(id: string): void {
  try {
    localStorage.removeItem(slotKey(id));
  } catch {
    // Sem armazenamento disponível.
  }
  if (getActiveSlot() === id) setActiveSlot(null);
}

export function renameSlot(id: string, name: string): void {
  const normalizedName = name.trim();
  if (!normalizedName) return;
  const career = getSlot(id);
  if (!career) return;
  saveSlot(id, { ...career, manager: normalizedName });
}

export function getActiveSlot(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY);
  } catch {
    return null;
  }
}

export function setActiveSlot(id: string | null): void {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {
    // Sem armazenamento disponível.
  }
}

export function migrateLegacySave(): string | null {
  // Migra o save antigo único apenas quando ainda não existe nenhum slot.
  try {
    const legacy = localStorage.getItem("ccw-career-v2");
    if (!legacy) return null;
    const parsed: unknown = JSON.parse(legacy);
    if (!isCareerSnapshot(parsed) || listSlots().length > 0) return null;
    const id = newSlotId();
    saveSlot(id, parsed);
    setActiveSlot(id);
    return id;
  } catch {
    return null;
  }
}
