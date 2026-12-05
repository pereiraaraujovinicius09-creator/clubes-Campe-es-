import { Button } from "@/components/ui/button";
import type { Player } from "@/lib/game/career";

type Formation = "4-3-3" | "4-4-2" | "3-5-2" | "5-3-2";

// Coordenadas do campo: distância do gol (x) e corredor lateral (y).
const FORMATION_POSITIONS: Record<Formation, [number, number][]> = {
  "4-3-3": [[7,50],[24,12],[20,37],[20,63],[24,88],[42,28],[39,50],[42,72],[67,17],[72,50],[67,83]],
  "4-4-2": [[7,50],[24,12],[20,37],[20,63],[24,88],[45,12],[42,38],[42,62],[45,88],[68,38],[68,62]],
  "3-5-2": [[7,50],[22,27],[20,50],[22,73],[43,8],[40,29],[38,50],[40,71],[43,92],[69,38],[69,62]],
  "5-3-2": [[7,50],[25,8],[21,28],[19,50],[21,72],[25,92],[43,30],[40,50],[43,70],[68,39],[68,61]],
};

export function SquadBoard({ players, formation, onPlayer }: {
  players: Player[];
  formation: Formation;
  onPlayer: (player: Player) => void;
}) {
  const positions = FORMATION_POSITIONS[formation];
  const lineup = [
    ...players.filter((player) => player.pos === "GOL").slice(0, 1),
    ...players.filter((player) => player.pos === "DEF").slice(0, formation === "3-5-2" ? 3 : formation === "5-3-2" ? 5 : 4),
    ...players.filter((player) => player.pos === "MEI").slice(0, formation === "4-4-2" ? 4 : formation === "3-5-2" ? 5 : 3),
    ...players.filter((player) => player.pos === "ATA").slice(0, 2 + (formation === "4-3-3" ? 1 : 0)),
  ].slice(0, 11);

  return (
    <div className="g-squad-board" aria-label={`Titulares em ${formation}`}>
      <div className="g-board-half" />
      <div className="g-board-circle" />
      <div className="g-board-box" />
      {lineup.map((player, index) => {
        const [x, y] = positions[index] ?? [50, 50];
        return (
          <Button
            key={player.id}
            variant="ghost"
            className="g-board-player"
            style={{ left: `${y}%`, top: `${94 - x * 1.08}%` }}
            onClick={() => onPlayer(player)}
            aria-label={`${player.name}, ${player.pos}, força ${player.rating}`}
          >
            <span className="g-board-shirt">{player.rating}</span>
            <b>{player.name.split(" ").at(-1)}</b>
          </Button>
        );
      })}
    </div>
  );
}
