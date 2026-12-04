// Gerenciamento de múltiplos slots de carreira.
// Cada slot é uma carreira completa (CareerV2) salva de forma independente.
// Nunca sobrescreve dados de outro slot. Persiste em localStorage; o slot ativo
// é lembrado para o jogo abrir direto na carreira certa.
import type { CareerV2 } from "./career";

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

function slotKey(id: string) { return `${SLOT_PREFIX}${id}`; }
function newSlotId() { return `slot-${crypto.randomUUID()}`; }

export function listSlots(): CareerSlot[] {
  const slots: CareerSlot[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key || !key.startsWith(SLOT_PREFIX)) continue;
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const c = JSON.parse(raw) as CareerV2;
      if (!c || c.version !== 2) continue;
      slots.push({
        id: key.slice(SLOT_PREFIX.length),
        name: c.manager,
        manager: c.manager,
        clubId: c.clubId,
        clubName: "", // preenchido abaixo
        season: c.season,
        division: "", // preenchido abaixo
        updatedAt: c.date,
        balance: c.balance,
      });
    } catch { /* ignora slot corrompido */ }
  }
  // Enriquece com dados do clube.
  for (const s of slots) {
    try { s.clubName = clubById(s.clubId).name; } catch { s.clubName = s.clubId; }
    try { s.division = divisionOfSlot(s.id); } catch { s.division = "A"; }
  }
  slots.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return slots;
}

/** Divisão (aproximada) do slot para exibição — lê do primeiro índice de divisão disponível. */
function divisionOfSlot(slotId: string): string {
  try {
    const c = localStorage.getItem(slotKey(slotId));
    if (!c) return "A";
    const career = JSON.parse(c) as CareerV2;
    const divisions = career.seasonState?.divisions;
    if (divisions) {
      for (const [div, ids] of Object.entries(divisions)) {
        if (ids.includes(career.clubId)) return div;
      }
    }
    return "A";
  } catch { return "A"; }
}

export function getSlot(id: string): CareerV2 | null {
  try {
    const raw = localStorage.getItem(slotKey(id));
    if (!raw) return null;
    const c = JSON.parse(raw) as CareerV2;
    return c && c.version === 2 ? c : null;
  } catch { return null; }
}

export function saveSlot(id: string, career: CareerV2): void {
  try { localStorage.setItem(slotKey(id), JSON.stringify(career)); } catch { /* sem armazenamento */ }
}

export function createSlot(manager: string, clubId: string, career: CareerV2): string {
  const id = newSlotId();
  career.manager = manager;
  career.clubId = clubId;
  saveSlot(id, career);
  setActiveSlot(id);
  return id;
}

export function deleteSlot(id: string): void {
  try { localStorage.removeItem(slotKey(id)); } catch {}
  if (getActiveSlot() === id) { try { localStorage.removeItem(ACTIVE_KEY); } catch {} }
}

export function renameSlot(id: string, name: string): void {
  const c = getSlot(id);
  if (!c) return;
  const next = { ...c, manager: name };
  saveSlot(id, next);
}

export function getActiveSlot(): string | null {
  try { return localStorage.getItem(ACTIVE_KEY); } catch { return null; }
}

export function setActiveSlot(id: string | null): void {
  try {
    if (id) localStorage.setItem(ACTIVE_KEY, id);
    else localStorage.removeItem(ACTIVE_KEY);
  } catch {}
}

export function migrateLegacySave(): string | null {
  // Se existe o save antigo único (ccw-career-v2) e nenhum slot, cria um slot a partir dele.
  try {
    const legacy = localStorage.getItem("ccw-career-v2");
    if (!legacy) return null;
    const c = JSON.parse(legacy) as CareerV2;
    if (!c || c.version !== 2) return null;
    const existing = listSlots();
    if (existing.length > 0) return null;
    const id = newSlotId();
    saveSlot(id, c);
    setActiveSlot(id);
    return id;
  } catch { return null; }
}

// clubById e divisionOf são importados lazy para evitar ciclo; definimos localmente.
function clubById(id: string) {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const mod = require("./clubs");
  return mod.clubById(id);
}
