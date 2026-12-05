import type { MatchWorld } from "@/lib/match-new/model";

/** Stable identity for a fixture; kept separate from the versioned match save key. */
export function liveSeed(season: number | string, competition: string | undefined, round: number, home: string, away: string): string {
  return [season, competition, round, home, away].join(":");
}
export function liveStorageKey(seed: string, scope: string): string {
  return [seed, scope].join(":");
}
/** Checks only the new match format. Legacy match snapshots are intentionally ignored. */
export function loadLive(key: string): { match: MatchWorld } | null {
  try {
    const raw = localStorage.getItem("cc-match-v3:" + key);
    if (!raw) return null;
    const match = JSON.parse(raw) as MatchWorld;
    return match && match.clubs && match.ball && match.positions && match.elapsed > 0 ? { match } : null;
  } catch {
    return null;
  }
}
