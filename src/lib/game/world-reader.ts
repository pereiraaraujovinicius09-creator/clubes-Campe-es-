import type { DataPackImport } from "./datapack";

type Squads = DataPackImport["squads"];
export type WorldMessage =
  | { kind: "players"; read: number; total: number; squads: Squads }
  | { kind: "complete"; catalog: Omit<DataPackImport, "squads"> }
  | { kind: "invalid"; reason: string };

let spawn: (() => Worker) | undefined;
export function registerWorldReader(factory: () => Worker) {
  spawn = factory;
}

type Progress = { read: number; total: number } | null;
let current: Progress = null;
const listeners = new Set<() => void>();
export const worldProgress = {
  get: () => current,
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
};
function report(value: Progress) {
  current = value;
  listeners.forEach((fn) => fn());
}

export function appendSquads(all: Squads, part: Squads) {
  for (const [id, rows] of Object.entries(part)) {
    const roster = all[id];
    if (roster) roster.push(...rows);
    else all[id] = rows;
  }
}

// Keep the blob available for older WebViews that cannot start local workers.
// Received batches stay private until the complete catalog has been validated.
export async function readWorld(
  blob: Blob,
  parse: (root: Record<string, unknown>) => DataPackImport,
) {
  let worker: Worker | undefined;
  try {
    worker = spawn?.();
  } catch {
    /* Fall back to the same parser on this device. */
  }
  if (worker) {
    const reader = worker;
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await new Promise<DataPackImport | null>((resolve, reject) => {
        const squads: Squads = {};
        const retry = () => resolve(null);
        timer = setTimeout(retry, 30_000);
        reader.onerror = (event) => {
          event.preventDefault();
          retry();
        };
        reader.onmessageerror = retry;
        reader.onmessage = ({ data }: MessageEvent<WorldMessage>) => {
          if (data.kind === "invalid") reject(new Error(data.reason));
          else if (data.kind === "complete") resolve({ ...data.catalog, squads });
          else {
            appendSquads(squads, data.squads);
            report({ read: data.read, total: data.total });
          }
        };
        try {
          reader.postMessage(blob);
        } catch {
          retry();
        }
      });
      if (result) return result;
    } finally {
      clearTimeout(timer);
      reader.terminate();
      report(null);
    }
  }
  return parse(JSON.parse(await blob.text()));
}
