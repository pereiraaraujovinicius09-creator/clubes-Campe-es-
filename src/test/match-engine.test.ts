import { describe, expect, it } from "vitest";
import {
  createMatch,
  createTeam,
  makeSquad,
  playerPositions,
  setTactics,
  step,
  substitute,
} from "@/lib/match/engine";

function makeDemoMatch(seed = "test-seed") {
  const home = createTeam("Corinthians", "COR", "#ffffff", 80, makeSquad(`${seed}-h`, 80), "4-3-3");
  const away = createTeam("Flamengo", "FLA", "#d62828", 80, makeSquad(`${seed}-a`, 80), "4-4-2");
  return createMatch(home, away, seed, "home");
}

describe("Live match engine", () => {
  it("simulates a complete match through halftime and fulltime", () => {
    let state = makeDemoMatch("full-match");
    let sawHalftime = false;

    for (let i = 0; i < 600 && !state.finished; i++) {
      state = step(state);
      if (state.paused && state.half === 2 && state.minute === 45) {
        sawHalftime = true;
        state = { ...state, paused: false };
      }
    }

    expect(sawHalftime).toBe(true);
    expect(state.finished).toBe(true);
    expect(state.minute).toBeGreaterThanOrEqual(90);
    expect(state.score.home + state.score.away).toBe(state.goals.length);
  });

  it("applies tactics changes and records tactic events", () => {
    const initial = makeDemoMatch("tactics");
    const updated = setTactics(initial, "home", { mentality: "ofensiva", formation: "3-5-2", pressing: 2 });

    expect(updated.home.mentality).toBe("ofensiva");
    expect(updated.home.formation).toBe("3-5-2");
    expect(updated.home.pressing).toBe(2);
    expect(updated.events[0]?.type).toBe("tactic");
  });

  it("repositions players when changing formation and ignores no-op or post-match changes", () => {
    const initial = makeDemoMatch("formation-switch");
    const before = playerPositions(initial, "home");
    const switched = setTactics(initial, "home", { formation: "5-3-2" });
    const after = playerPositions(switched, "home");

    expect(switched.home.formation).toBe("5-3-2");
    expect(after).not.toEqual(before);
    expect(after[1]?.x).toBe(30);
    expect(after[1]?.y).toBe(8);
    expect(switched.away.formation).toBe("4-4-2");
    expect(switched.events[0]?.text).toContain("formação 5-3-2");

    // Clicking the same formation again is a no-op
    expect(setTactics(switched, "home", { formation: "5-3-2" })).toBe(switched);

    // Changing formation after fulltime is ignored
    const ended = { ...switched, finished: true };
    expect(setTactics(ended, "home", { formation: "4-3-3" })).toBe(ended);
  });

  it("performs substitutions and decrements subsLeft", () => {
    const initial = makeDemoMatch("subs");
    const outPlayer = initial.home.lineup[1];
    const inPlayer = initial.home.bench[0];
    if (!outPlayer || !inPlayer) throw new Error("Missing substitution players");

    const updated = substitute(initial, "home", outPlayer.id, inPlayer.id);

    expect(updated.home.subsLeft).toBe(4);
    expect(updated.home.lineup.some((p) => p.id === inPlayer.id)).toBe(true);
    expect(updated.home.lineup.some((p) => p.id === outPlayer.id)).toBe(false);
    expect(updated.events[0]?.type).toBe("sub");
  });
});