import { parseOfficialWorldCatalog } from "./datapack";
import type { WorldMessage } from "./world-reader";

const send = (message: WorldMessage) => self.postMessage(message);
self.onmessage = async ({ data }: MessageEvent<Blob>) => {
  try {
    const raw = JSON.parse(await data.text());
    const { squads: _squads, ...catalog } = parseOfficialWorldCatalog(raw, (squads, read, total) =>
      send({ kind: "players", squads, read, total }),
    );
    send({ kind: "complete", catalog });
  } catch (error) {
    send({
      kind: "invalid",
      reason: error instanceof Error ? error.message : "Base oficial inválida.",
    });
  }
};
