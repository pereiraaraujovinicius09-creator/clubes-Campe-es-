import type { MatchState } from "./engine";

const PREFIX = "ccw:live:";
const store = () => { try { return typeof window === "undefined" ? null : window.localStorage; } catch { return null; } };
export type LiveSnapshot = { match: MatchState; started: boolean };
export const liveSeed = (season: number | string, competition: string | undefined, round: number, home: string, away: string) => `${season}:${competition}:${round}:${home}:${away}`;
/** Separate accounts and careers that happen to share a fixture. */
export const liveStorageKey = (seed: string, scope: string) => JSON.stringify([scope, seed]);

export function saveLive(key: string, snap: LiveSnapshot) {
  try { if (snap.started) store()?.setItem(PREFIX + key, JSON.stringify(snap)); } catch { /* Storage unavailable; gameplay remains usable. */ }
}
export function loadLive(key: string): LiveSnapshot | null {
  try {
    const raw = store()?.getItem(PREFIX + key);
    if (!raw) return null;
    const snap = JSON.parse(raw) as LiveSnapshot | null;
    const m = snap?.match;
    if (!snap?.started || !m || !Number.isFinite(m.minute) || !Number.isFinite(m.seed) || !Number.isFinite(m.second) || !Number.isFinite(m.addedTime) || !Number.isFinite(m.momentum) || ![1, 2].includes(m.half) || typeof m.finished !== "boolean" || !["home", "away"].includes(m.managedSide)) return null;
    if (!m.score || !Number.isFinite(m.score.home) || !Number.isFinite(m.score.away) || !m.ball || !Number.isFinite(m.ball.x) || !Number.isFinite(m.ball.y)) return null;
    if (!Array.isArray(m.goals) || !m.goals.every(g => g && typeof g.player === "string" && Number.isFinite(g.minute)) || !Array.isArray(m.events) || !m.events.every(e => e && typeof e.text === "string" && Number.isFinite(e.minute))) return null;
    for (const side of ["home", "away"] as const) {
      const t = m[side]; const stats = m.stats?.[side];
      if (!t || !["4-3-3", "4-4-2", "3-5-2", "5-3-2"].includes(t.formation) || !["defensiva", "equilibrada", "ofensiva"].includes(t.mentality) || !Number.isFinite(t.subsLeft) || !Number.isFinite(t.pressing) || !Number.isFinite(t.baseRating) || !Array.isArray(t.lineup) || !Array.isArray(t.bench)) return null;
      if (![...t.lineup, ...t.bench].every(p => p && typeof p.id === "string" && typeof p.name === "string" && ["GOL", "DEF", "MEI", "ATA"].includes(p.pos) && [p.rating, p.number, p.energy, p.goals, p.form].every(Number.isFinite))) return null;
      if (!stats || ![stats.shots, stats.onTarget, stats.possession, stats.corners, stats.fouls, stats.xg].every(Number.isFinite)) return null;
    }
    return snap;
  } catch { return null; }
}
export function clearLive(key: string) { try { store()?.removeItem(PREFIX + key); } catch { /* Ignore unavailable storage. */ } }
export function pendingLiveSeed(seeds: string[]): string | null {
  return seeds.find(seed => { const snap = loadLive(seed); return snap !== null && !snap.match.finished; }) ?? null;
}