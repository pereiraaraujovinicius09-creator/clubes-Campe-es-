import { describe, it, expect } from "vitest";
import { advanceMatch, buildClub, buildSquad, createWorld } from "./simulation";
import { passFlight, passHeight } from "./flight";
import { ballSample, interpolatePosition, LIVE_STEP_MS, pitchSamples } from "./playback";
function setup() {
  const club = (name: string) =>
    buildClub({ name, short: name, color: "#eee", rating: 76 }, buildSquad(name, 76), "4-3-3");
  return { ...createWorld(club("COR"), club("RIV"), "trajectory", "home"), running: true };
}
describe("Passes e cruzamentos", () => {
  it("leaves short passes on the ground and puts the apex halfway along the flight", () => {
    expect(passFlight(10, true, true)).toBeUndefined();
    expect(passFlight(25, false, false)).toBeUndefined();
    const cross = passFlight(25, true, false)!;
    expect(passHeight(cross, 25)).toBe(0);
    expect(passHeight(cross, 12.5)).toBeCloseTo(cross.apex);
    expect(passHeight(cross, 0)).toBe(0);
    expect(passHeight(cross, 18)).toBeCloseTo(passHeight(cross, 7));
  });
  it("clears a defender directly beneath the ball and preserves the destination on restore", () => {
    const world = setup();
    const receiver = world.clubs.home.starters[9]!,
      marker = world.clubs.away.starters[3]!;
    Object.assign(world.positions.home[receiver.id]!, { x: 80, y: 50 });
    for (const p of Object.values(world.positions.away)) Object.assign(p, { x: 89, y: 85 });
    Object.assign(world.positions.away[marker.id]!, { x: 50, y: 50 });
    Object.assign(world.ball, {
      mode: "pass",
      ownerId: null,
      side: "home",
      targetId: receiver.id,
      passDestination: { x: 80, y: 50 },
      x: 47,
      y: 50,
      z: 4,
      vx: 6,
      vy: 0,
      vz: 0,
      passTicks: 4,
      flight: { distance: 60, apex: 4 },
    });
    world.seed = 1;
    const airborne = advanceMatch(world);
    expect(airborne.ball.mode).toBe("pass");
    expect(airborne.ball.z).toBeGreaterThan(3.9);
    expect(airborne.ball.x).toBeCloseTo(53);
    const restored = JSON.parse(JSON.stringify(airborne));
    expect(advanceMatch(restored)).toEqual(advanceMatch(airborne));
    delete world.ball.flight;
    world.ball.z = 0;
    expect(advanceMatch(world).ball.side).toBe("away");
  });
  it("keeps the same landing point independent of frame sampling", () => {
    const w = setup(),
      next = structuredClone(w);
    Object.assign(w.ball, { mode: "pass", x: 35, y: 50, z: 1 });
    Object.assign(next.ball, { mode: "pass", x: 40, y: 52, z: 2 });
    for (const rate of [30, 60, 120]) {
      const frames = Math.ceil((rate * LIVE_STEP_MS) / 1000);
      for (let i = 0; i <= frames; i++) {
        const f = i / frames,
          ms = f * LIVE_STEP_MS;
        expect(ballSample(w, next, ms, 1).x).toBeCloseTo(35 + f * 5);
        expect(interpolatePosition(29, 31, ms)).toBeCloseTo(29 + f * 2);
      }
    }
  });
  it("resynchronizes immediately after pause, halftime and a missed sequence", () => {
    const w = setup(),
      step = pitchSamples(w);
    step(w, 0);
    const next = advanceMatch(w);
    expect(step(next, 85).previous).toBe(w);
    const paused = { ...next, running: false };
    expect(step(paused, 100).previous).toBe(paused);
    const resume = { ...paused, running: true };
    expect(step(resume, 600).previous).toBe(resume);
    const late = { ...resume, elapsed: resume.elapsed + 3 };
    expect(step(late, 1000).previous).toBe(late);
    const second = { ...late, half: 2 as const, elapsed: late.elapsed + 1 };
    expect(step(second, 1085).previous).toBe(second);
  });
});
