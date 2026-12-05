import type { Player, Pos } from "./career";
import { CLUBS } from "./clubs";

export const DATAPACK_STORAGE_KEY = "ccw-datapack-v1";
export type DataPackImport = { version: 1; importedAt: string; name: string; squads: Record<string, Player[]> };

const normalizePos = (value: unknown): Pos => {
  const p = String(value ?? "").trim().toLowerCase();
  if (/gol|gk|goal|keeper/.test(p)) return "GOL";
  if (/zag|def|back/.test(p)) return "DEF";
  if (/ata|for|strik|wing/.test(p)) return "ATA";
  return "MEI";
};
const numberValue = (value: unknown, fallback: number) => {
  const n = Number(String(value ?? "").replace(",", ".").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : fallback;
};
const keyOf = (value: unknown) => String(value ?? "").trim();
const canonicalClubId = (value: unknown) => {\n  const raw = keyOf(value);\n  const normalized = raw.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]/g, "");\n  return CLUBS.find(club => club.id.toLowerCase() === raw.toLowerCase() || [club.name, club.short].some(name => name.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").replace(/[^a-z0-9]/g, "") === normalized))?.id ?? raw;\n};

function rowsFromCsv(text: string): Record<string, unknown>[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim());
  if (lines.length < 2) throw new Error("O CSV precisa ter cabeçalho e pelo menos um jogador.");
  const delimiter = (lines[0]!.match(/;/g) ?? []).length > (lines[0]!.match(/,/g) ?? []).length ? ";" : ",";
  const parseLine = (line: string) => {
    const cells: string[] = []; let value = ""; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (ch === '"') { if (quoted && line[i + 1] === '"') { value += '"'; i++; } else quoted = !quoted; }
      else if (ch === delimiter && !quoted) { cells.push(value.trim()); value = ""; }
      else value += ch;
    }
    cells.push(value.trim()); return cells;
  };
  const headers = parseLine(lines[0]!).map(h => h.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[ _-]/g, ""));
  return lines.slice(1).map(line => Object.fromEntries(parseLine(line).map((v, i) => [headers[i] ?? String(i), v])));
}

function normalizeRows(rows: Record<string, unknown>[]) {
  const squads: Record<string, Player[]> = {};
  for (const row of rows) {
    const clubId = canonicalClubId(row.clubId ?? row.club_id ?? row.clubeId ?? row.clube_id ?? row.club ?? row.clube);
    const name = keyOf(row.name ?? row.nome ?? row.player ?? row.jogador);
    if (!clubId || !name) continue;
    const id = keyOf(row.id ?? row.playerId ?? row.player_id) || `${clubId}-dp-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
    const age = Math.max(15, Math.min(60, numberValue(row.age ?? row.idade, 24)));
    const rating = Math.max(1, Math.min(99, numberValue(row.rating ?? row.ovr ?? row.ger ?? row.overall, 60)));
    const player: Player = {
      id, name, clubId, pos: normalizePos(row.pos ?? row.position ?? row.posicao),
      age, rating,
      value: Math.max(0, numberValue(row.value ?? row.valor, Math.round(rating * 100000))),
      wage: Math.max(0, numberValue(row.wage ?? row.salary ?? row.salario, Math.round(rating * 1000))),
      real: true,
    };
    (squads[clubId] ??= []).push(player);
  }
  return squads;
}

export function parseDataPack(text: string, fileName: string): DataPackImport {
  const extension = fileName.toLowerCase().split(".").pop();
  let squads: Record<string, Player[]>;
  if (extension === "csv") {
    squads = normalizeRows(rowsFromCsv(text));
  } else if (extension === "json") {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object") throw new Error("O JSON não contém um DataPack válido.");
    const root = parsed as Record<string, unknown>;
    const source = root.squads ?? root.clubs ?? root.elencos ?? root.clubes ?? root.players ?? root.jogadores;
    if (Array.isArray(source)) {\n      const rows: Record<string, unknown>[] = [];\n      for (const entry of source) {\n        if (!entry || typeof entry !== "object") continue;\n        const club = entry as Record<string, unknown>;\n        const players = club.players ?? club.squad ?? club.jogadores ?? club.elenco;\n        if (Array.isArray(players)) {\n          const clubId = club.clubId ?? club.club_id ?? club.id ?? club.slug ?? club.name ?? club.nome;\n          for (const player of players) if (player && typeof player === "object") rows.push({ ...(player as Record<string, unknown>), clubId: (player as Record<string, unknown>).clubId ?? clubId });\n        } else rows.push(club);\n      }\n      squads = normalizeRows(rows);\n    }
    else if (source && typeof source === "object") {
      const rows: Record<string, unknown>[] = [];
      for (const [clubId, value] of Object.entries(source as Record<string, unknown>)) {
        const players = Array.isArray(value) ? value : value && typeof value === "object"
          ? ((value as Record<string, unknown>).players ?? (value as Record<string, unknown>).squad ?? (value as Record<string, unknown>).jogadores) : [];
        if (Array.isArray(players)) for (const player of players) {
          if (player && typeof player === "object") rows.push({ ...(player as Record<string, unknown>), clubId: (player as Record<string, unknown>).clubId ?? clubId });
        }
      }
      squads = normalizeRows(rows);
    } else throw new Error("Não encontrei elencos. Use 'squads' ou 'clubs' com os jogadores.");
  } else throw new Error("Formato não suportado. Envie um arquivo .json ou .csv.");
  const total = Object.values(squads).reduce((sum, players) => sum + players.length, 0);
  if (!total) throw new Error("Nenhum jogador válido encontrado. Confira se cada jogador tem nome e clube (clubId).");
  return { version: 1, importedAt: new Date().toISOString(), name: fileName, squads };
}

export function saveDataPack(pack: DataPackImport) {
  localStorage.setItem(DATAPACK_STORAGE_KEY, JSON.stringify(pack));
}
export function loadDataPack(): DataPackImport | null {
  try {
    const raw = localStorage.getItem(DATAPACK_STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as DataPackImport;
    return value?.version === 1 && value.squads && typeof value.squads === "object" ? value : null;
  } catch { return null; }
}
export function dataPackSquad(clubId: string): Player[] {
  return loadDataPack()?.squads?.[clubId] ?? [];
}
