import { useEffect, useRef } from "react";

type PlayerPoint = { id: string; number: number; x: number; y: number; off: boolean };
type BallPoint = { x: number; y: number };
type Props = {
  home: PlayerPoint[];
  away: PlayerPoint[];
  ball: BallPoint;
  homeColor: string;
  awayColor: string;
};

type Frame = Pick<Props, "home" | "away" | "ball" | "homeColor" | "awayColor">;

/**
 * Phaser-powered transparent layer for the live match pitch.
 * React remains the source of truth; Phaser only renders the current simulation frame.
 */
export function PhaserPitch(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<Frame>(props);
  frameRef.current = props;

  useEffect(() => {
    let game: import("phaser").Game | undefined;
    let cancelled = false;

    const start = async () => {
      const Phaser = (await import("phaser")).default;
      if (cancelled || !hostRef.current) return;

      class PitchScene extends Phaser.Scene {
        private graphics?: Phaser.GameObjects.Graphics;
        private labels: Phaser.GameObjects.Text[] = [];
        private positions = new Map<string, { x: number; y: number }>();
        private ballPosition: { x: number; y: number } | null = null;

        constructor() {
          super("ClubChampionPitch");
        }

        create() {
          this.graphics = this.add.graphics();
          this.labels = Array.from({ length: 22 }, () =>
            this.add.text(0, 0, "", {
              fontFamily: "Arial, sans-serif",
              fontSize: "10px",
              fontStyle: "bold",
              color: "#ffffff",
              stroke: "#101827",
              strokeThickness: 2,
            }).setOrigin(0.5).setDepth(3)
          );
        }

        update(_time: number, delta: number) {
          if (!this.graphics) return;
          const frame = frameRef.current;
          const width = this.scale.width;
          const height = this.scale.height;
          const g = this.graphics;
          g.clear();

          // Ease each marker toward the latest simulation position instead of snapping
          // every 260 ms. This keeps the match simulation authoritative while Phaser
          // renders the movement continuously between simulation ticks.
          const blend = 1 - Math.exp(-Math.min(delta, 50) / 105);
          const activeIds = new Set<string>();
          const drawTeam = (players: PlayerPoint[], color: string, offset: number) => {
            players.forEach((player, index) => {
              activeIds.add(player.id);
              const targetX = width * player.x / 100;
              const targetY = height * player.y / 100;
              const current = this.positions.get(player.id) ?? { x: targetX, y: targetY };
              current.x += (targetX - current.x) * blend;
              current.y += (targetY - current.y) * blend;
              this.positions.set(player.id, current);
              const x = current.x;
              const y = current.y;
              const alpha = player.off ? 0.28 : 1;
              g.fillStyle(Phaser.Display.Color.HexStringToColor(color || "#d4af37").color, alpha);
              g.fillCircle(x, y, 12);
              g.lineStyle(2, 0xffffff, alpha);
              g.strokeCircle(x, y, 12);
              const label = this.labels[offset + index];
              if (label) {
                label.setText(String(player.number));
                label.setPosition(x, y);
                label.setAlpha(alpha);
              }
            });
          };

          drawTeam(frame.home, frame.homeColor, 0);
          drawTeam(frame.away, frame.awayColor, 11);
          for (const id of this.positions.keys()) {
            if (!activeIds.has(id)) this.positions.delete(id);
          }

          const targetBall = { x: width * frame.ball.x / 100, y: height * frame.ball.y / 100 };
          this.ballPosition ??= { ...targetBall };
          this.ballPosition.x += (targetBall.x - this.ballPosition.x) * (1 - Math.exp(-Math.min(delta, 50) / 75));
          this.ballPosition.y += (targetBall.y - this.ballPosition.y) * (1 - Math.exp(-Math.min(delta, 50) / 75));
          const bx = this.ballPosition.x;
          const by = this.ballPosition.y;
          g.fillStyle(0xffffff, 1);
          g.lineStyle(1.5, 0x172033, 1);
          g.fillCircle(bx, by, 6);
          g.strokeCircle(bx, by, 6);
          g.fillStyle(0x172033, 0.9);
          g.fillCircle(bx, by, 2);
        }
      }

      game = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: hostRef.current,
        width: 960,
        height: 540,
        transparent: true,
        backgroundColor: "rgba(0,0,0,0)",
        render: { antialias: true, roundPixels: true },
        scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: PitchScene,
        banner: false,
      });
    };

    void start().catch((error) => {
      console.error("Phaser pitch failed to initialize:", error);
    });

    return () => {
      cancelled = true;
      game?.destroy(true);
      game = undefined;
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="absolute inset-0 z-[1] overflow-hidden pointer-events-none"
      style={{ width: "100%", height: "100%" }}
    />
  );
}
