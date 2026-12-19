import type { MatchWorld } from "@/lib/match-new/model";

/** Stable identity for a fixture; kept separate from the versioned match save key. */
export function liveSeed(season: number | string, competition: string | undefined, round: number, home: string, away: string): string {
  return [season, competition, round, home, away].join(":");
}
/** Keep existing guest keys and separate authenticated accounts even if two slots have the same local name. */
export function liveCareerScope(userId: string | null, slot: string | null, manager: string, club: string) {
  return JSON.stringify(userId ? ["account",userId,slot,manager,club] : [slot ?? "guest",manager,club]);
}
export function liveStorageKey(seed: string, scope: string): string {
  return [seed, scope].join(":");
}
/** Verify the data needed to draw the pitch and continue the clock before locking a career. */
export function validLiveWorld(value: unknown): value is MatchWorld {
  if (!value || typeof value !== "object") return false;
  const w = value as Partial<MatchWorld>;
  if (!w.ball || !w.score || !w.stats || !w.positions || !w.clubs ||
      !Array.isArray(w.events) || !Array.isArray(w.goals) ||
      !Number.isFinite(w.elapsed) || !Number.isFinite(w.seed) || !Number.isFinite(w.minute) ||
      (w.half !== 1 && w.half !== 2) || (w.managed !== "home" && w.managed !== "away") ||
      (w.ball.side !== "home" && w.ball.side !== "away")) return false;
  for (const side of ["home", "away"] as const) {
    const club=w.clubs[side], positions=w.positions[side], stats=w.stats[side];
    if (!positions || !club || !stats || !Number.isFinite(stats.xg) || !Number.isFinite(w.score[side]) ||
        !Array.isArray(club.starters) || club.starters.length!==11 || !Array.isArray(club.bench)) return false;
    if (!club.starters.every(p=>p && typeof p.id==="string" && Number.isFinite(p.ratingMatch) &&
       (p.red || (Number.isFinite(positions[p.id]?.x) && Number.isFinite(positions[p.id]?.y))))) return false;
  }
  return true;
}

/** A saved game resumes paused, including after the Android process is stopped. */
export function saveLive(key: string, match: MatchWorld): boolean {
  try {
    localStorage.setItem("cc-match-v3:" + key, JSON.stringify({...match,running:false}));
    return true;
  } catch { return false; }
}

export function clearLive(key:string) {
  try { localStorage.removeItem("cc-match-v3:" + key); } catch { /* Storage unavailable. */ }
}

export function loadLive(key: string): { match: MatchWorld } | null {
  try {
    const raw = localStorage.getItem("cc-match-v3:" + key);
    if (!raw) return null;
    const match: unknown = JSON.parse(raw);
    return validLiveWorld(match) && match.elapsed > 0 ? { match } : null;
  } catch {
    return null;
  }
}
