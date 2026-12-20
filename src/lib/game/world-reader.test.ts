import { describe, expect, it, vi } from "vitest";
import { parseOfficialWorldCatalog } from "./datapack";
import { readWorld, registerWorldReader, worldProgress, type WorldMessage } from "./world-reader";

const catalog = {
  clubs: [{ id: 428, name: "Corinthians", country: 28 }],
  countries: [{ id: 28, name: "Brasil" }],
  competitions: [],
  players: Array.from({ length: 1501 }, (_, i) => ({
    id: i + 1,
    club: 428,
    name: "Atleta " + i,
    role: 2,
    secondary: 3,
    rating: 75,
  })),
};

describe("Leitura dos elencos", () => {
  it("keeps the full squad and player order across batches, then releases the worker", async () => {
    const terminate = vi.fn();
    const events: number[] = [];
    const unsubscribe = worldProgress.subscribe(() => events.push(worldProgress.get()?.read ?? 0));
    registerWorldReader(
      () =>
        ({
          terminate,
          postMessage(this: Worker) {
            const send = (data: WorldMessage) =>
              this.onmessage?.(new MessageEvent("message", { data: structuredClone(data) }));
            const { squads: _rows, ...meta } = parseOfficialWorldCatalog(
              catalog,
              (squads, read, total) => send({ kind: "players", squads, read, total }),
            );
            send({ kind: "complete", catalog: meta });
          },
        }) as unknown as Worker,
    );
    const pack = await readWorld(new Blob(), () => {
      throw Error("unexpected fallback");
    });
    unsubscribe();
    expect(events).toEqual([1500, 1501, 0]);
    expect(pack).toEqual(parseOfficialWorldCatalog(catalog));
    expect(pack.squads["428"]).toHaveLength(1501);
    expect(terminate).toHaveBeenCalledOnce();
  });
  it("uses the same parser when the WebView cannot start a local worker", async () => {
    registerWorldReader(() => {
      throw new Error("WebView");
    });
    const blob = {
      text: async () => JSON.stringify({ ...catalog, players: catalog.players.slice(0, 1) }),
    } as Blob;
    const pack = await readWorld(blob, parseOfficialWorldCatalog);
    expect(pack.squads["428"]?.[0]).toMatchObject({
      name: "Atleta 0",
      role: "LD",
      secondaryRoles: ["LE"],
    });
    expect(worldProgress.get()).toBeNull();
  });
});
