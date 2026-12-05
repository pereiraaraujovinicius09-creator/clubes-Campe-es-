import { useEffect, useRef } from "react";

type PlayerPoint = { id: string; number: number; x: number; y: number; off: boolean };
type BallPoint = { x: number; y: number; side?: "home" | "away"; carrierId?: string };
type Props = {
  home: PlayerPoint[];
  away: PlayerPoint[];
  ball: BallPoint;
  homeColor: string;
  awayColor: string;
};
type Frame = Pick<Props, "home" | "away" | "ball" | "homeColor" | "awayColor">;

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

        constructor() { super("ClubChampionPitch"); }

        create() {
          this.graphics = this.add.graphics().setDepth(2);
          this.labels = Array.from({ length: 22 }, () =>
            this.add.text(0, 0, "", {
              fontFamily: "Arial, sans-serif",
              fontSize: "11px",
              fontStyle: "bold",
              color: "#ffffff",
              stroke: "#111827",
              strokeThickness: 3,
            }).setOrigin(0.5).setDepth(4)
          );
        }

        update(_time: number, delta: number) {
          if (!this.graphics) return;
          const frame = frameRef.current;
          const width = this.scale.width;
          const height = this.scale.height;
          if (width < 20 || height < 20) return;

          const g = this.graphics;
          g.clear();
          const activeIds = new Set<string>();
          const blend = 1 - Math.exp(-Math.min(delta, 40) / 180);
          const drawTeam = (players: PlayerPoint[], color: string, offset: number) => {
            const kit = Phaser.Display.Color.HexStringToColor(color || "#d4af37").color;
            players.forEach((player, index) => {
              activeIds.add(player.id);
              const tx = width * player.x / 100;
              const ty = height * player.y / 100;
              const current = this.positions.get(player.id) ?? { x: tx, y: ty };
              const movement = Math.hypot(tx - current.x, ty - current.y);
              const phase = this.time.now / 90 + index * 0.82;
              const stride = Math.min(2.4, movement * 0.18);
              const step = Math.sin(phase) * stride;
              current.x += (tx - current.x) * blend;
              current.y += (ty - current.y) * blend;
              this.positions.set(player.id, current);

              const x = current.x;
              const y = current.y;
              const alpha = player.off ? 0.25 : 1;
              const w = Math.max(13, Math.min(22, width * 0.025));
              const h = w * 1.08;

              // Ground shadow + visible shirt-shaped player marker.
              g.fillStyle(0x07111f, 0.34 * alpha);
              g.fillEllipse(x + 1, y + h * 0.48, w * 1.25, h * 0.38);
              // Solid base disc keeps every player readable even on small phone previews.
              g.fillStyle(0x07111f, 0.28 * alpha);
              g.fillCircle(x, y, w * 0.68);
              g.fillStyle(kit, alpha);
              g.fillCircle(x, y, w * 0.58);
              g.lineStyle(1.5, 0xffffff, alpha);
              g.strokeCircle(x, y, w * 0.58);
              g.fillStyle(kit, alpha);
              g.fillPoints([
                new Phaser.Geom.Point(x - w * 0.34, y - h * 0.34),
                new Phaser.Geom.Point(x - w * 0.72, y - h * 0.12),
                new Phaser.Geom.Point(x - w * 0.48, y + h * 0.12),
                new Phaser.Geom.Point(x - w * 0.27, y + h * 0.02),
                new Phaser.Geom.Point(x - w * 0.24, y + h * 0.48),
                new Phaser.Geom.Point(x + w * 0.24, y + h * 0.48),
                new Phaser.Geom.Point(x + w * 0.27, y + h * 0.02),
                new Phaser.Geom.Point(x + w * 0.48, y + h * 0.12),
                new Phaser.Geom.Point(x + w * 0.72, y - h * 0.12),
                new Phaser.Geom.Point(x + w * 0.34, y - h * 0.34),
                new Phaser.Geom.Point(x + w * 0.2, y - h * 0.2),
                new Phaser.Geom.Point(x - w * 0.2, y - h * 0.2),
              ], true);
              g.lineStyle(1.5, 0xffffff, alpha);
              g.strokePoints([
                new Phaser.Geom.Point(x - w * 0.34, y - h * 0.34),
                new Phaser.Geom.Point(x - w * 0.72, y - h * 0.12),
                new Phaser.Geom.Point(x - w * 0.48, y + h * 0.12),
                new Phaser.Geom.Point(x - w * 0.27, y + h * 0.02),
                new Phaser.Geom.Point(x - w * 0.24, y + h * 0.48),
                new Phaser.Geom.Point(x + w * 0.24, y + h * 0.48),
                new Phaser.Geom.Point(x + w * 0.27, y + h * 0.02),
                new Phaser.Geom.Point(x + w * 0.48, y + h * 0.12),
                new Phaser.Geom.Point(x + w * 0.72, y - h * 0.12),
                new Phaser.Geom.Point(x + w * 0.34, y - h * 0.34),
                new Phaser.Geom.Point(x + w * 0.2, y - h * 0.2),
                new Phaser.Geom.Point(x - w * 0.2, y - h * 0.2),
              ], true);
              // Subtle animated stride: players visibly run as their tactical target changes.
              g.lineStyle(Math.max(1.4, w * 0.12), 0x101827, alpha);
              g.lineBetween(x - w * 0.12, y + h * 0.34, x - w * 0.22 + step, y + h * 0.72);
              g.lineBetween(x + w * 0.12, y + h * 0.34, x + w * 0.22 - step, y + h * 0.72);
              g.fillStyle(0xe5b98b, alpha);
              g.fillCircle(x, y - h * 0.43, w * 0.19);

              const label = this.labels[offset + index];
              if (label) {
                label.setText(String(player.number));
                label.setPosition(x, y + h * 0.08);
                label.setFontSize(Math.max(8, Math.min(11, width * 0.012)));
                label.setAlpha(alpha);
                label.setVisible(true);
              }
            });
          };

          drawTeam(frame.home, frame.homeColor, 0);
          drawTeam(frame.away, frame.awayColor, 11);
          for (const id of this.positions.keys()) {
            if (!activeIds.has(id)) this.positions.delete(id);
          }

          const carrier = frame.ball.carrierId
            ? [...frame.home, ...frame.away].find((player) => player.id === frame.ball.carrierId)
            : undefined;
          const target = carrier
            ? {
                x: width * carrier.x / 100 + width * (frame.ball.side === "away" ? -0.012 : 0.012),
                y: height * carrier.y / 100 + height * 0.018,
              }
            : { x: width * frame.ball.x / 100, y: height * frame.ball.y / 100 };
          this.ballPosition ??= { ...target };
          const ballBlend = 1 - Math.exp(-Math.min(delta, 40) / 95);
          this.ballPosition.x += (target.x - this.ballPosition.x) * ballBlend;
          this.ballPosition.y += (target.y - this.ballPosition.y) * ballBlend;
          const bx = this.ballPosition.x;
          const by = this.ballPosition.y;
          const r = Math.max(4, Math.min(7, width * 0.007));
          g.fillStyle(0x07111f, 0.35);
          g.fillEllipse(bx + 1, by + r * 1.5, r * 2.3, r * 0.9);
          g.fillStyle(0xffffff, 1);
          g.lineStyle(1.5, 0x172033, 1);
          g.fillCircle(bx, by, r);
          g.strokeCircle(bx, by, r);
          g.fillStyle(0x172033, 0.95);
          g.fillCircle(bx, by, r * 0.28);
        }
      }

      game = new Phaser.Game({
        type: Phaser.CANVAS,
        parent: hostRef.current,
        width: 960,
        height: 540,
        transparent: true,
        backgroundColor: "rgba(0,0,0,0)",
        render: { antialias: true, roundPixels: false },
        scale: { mode: Phaser.Scale.RESIZE, autoCenter: Phaser.Scale.CENTER_BOTH },
        scene: PitchScene,
        banner: false,
      });
    };

    void start().catch((error) => console.error("Phaser pitch failed to initialize:", error));
    return () => {
      cancelled = true;
      game?.destroy(true);
      game = undefined;
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" className="absolute inset-0 z-[1] overflow-hidden pointer-events-none" style={{ width: "100%", height: "100%" }} />;
}
