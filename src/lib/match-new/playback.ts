import type { MatchWorld } from "./model";

// Physics advances in fixed steps. Paint both teams and the ball on the same
// timeline, regardless of 30/60/120 Hz display settings or timer jitter.
export const LIVE_STEP_MS = 85;

export function interpolatePosition(start: number, target: number, elapsedMs: number) {
  const t = Math.min(1, Math.max(0, elapsedMs / LIVE_STEP_MS));
  return start + (target - start) * t;
}

export function pitchSamples(initial: MatchWorld) {
  let previous = initial;
  let current = initial;
  let began: number | undefined;
  return (next: MatchWorld, now: number) => {
    began ??= now;
    if (current !== next) {
      const continuous =
        next.running &&
        current.running &&
        next.half === current.half &&
        next.elapsed === current.elapsed + 1 &&
        now - began < LIVE_STEP_MS * 2.5;
      previous = continuous ? current : next;
      current = next;
      // Keep time across fractional frames, but resync after missed ticks.
      began = continuous ? Math.max(now - 18, Math.min(now, began + LIVE_STEP_MS)) : now;
    }
    return { previous, elapsedMs: Math.max(0, now - began) };
  };
}

function foot(world: MatchWorld, offset: number) {
  const b = world.ball;
  const p =
    b.mode === "held" && b.ownerId && !world.restart
      ? world.positions[b.side][b.ownerId]
      : undefined;
  return p ? { x: p.x + (b.side === "home" ? offset : -offset), y: p.y, z: 0 } : b;
}

export function ballSample(previous: MatchWorld, current: MatchWorld, ms: number, offset: number) {
  const a = foot(previous, offset);
  const b = foot(current, offset);
  // A goal or a goal kick resets the simulation immediately. Finish the last
  // segment of the shot on screen before cutting to the restart.
  const impact = previous.pendingShot?.ticks === 6 && !current.pendingShot && ms < LIVE_STEP_MS;
  const target = impact
    ? { x: a.x + previous.ball.vx * 0.98, y: a.y + previous.ball.vy * 0.98, z: 0 }
    : b;
  if (
    !impact &&
    (current.ball.mode === "kickoff" ||
      (current.restart && !previous.restart) ||
      Math.hypot(target.x - a.x, target.y - a.y) > 20)
  )
    return target;
  return {
    x: interpolatePosition(a.x, target.x, ms),
    y: interpolatePosition(a.y, target.y, ms),
    z: Math.max(0, interpolatePosition(a.z, target.z, ms)),
  };
}
