/** Height in metres at a point along one fixed pass. Keeping the original
 * length makes the flight independent of subsequent receiver movement. */
export type Flight = { distance: number; apex: number };
export function passHeight(flight: Flight | undefined, remaining: number) {
  if (!flight || flight.distance <= 0) return 0;
  const t = Math.min(1, Math.max(0, remaining / flight.distance));
  return 4 * flight.apex * t * (1 - t);
}

export function passFlight(distance: number, cross: boolean, direct: boolean): Flight | undefined {
  if (distance < 12 || (!cross && distance < (direct ? 23 : 32))) return;
  return { distance, apex: Math.min(6.5, (cross ? 1.6 : 0.65) + distance * 0.078) };
}
