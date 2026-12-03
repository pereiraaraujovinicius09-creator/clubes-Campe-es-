import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Play, Shield, Trophy } from "lucide-react";
import { LiveMatch } from "@/components/live-match";
import { Button } from "@/components/ui/button";
import type { Formation, MatchGoal, Side } from "@/lib/match/engine";

type Club = { id: string; name: string; short: string; color: string; color2: string; rating: number };
type MatchResult = { id: string; home: Club; away: Club; homeGoals: number; awayGoals: number; goals: MatchGoal[] };

const CLUBS: Club[] = [
  { id: "cor", name: "Corinthians", short: "COR", color: "#f4f4f6", color2: "#18181b", rating: 79 },
  { id: "fla", name: "Flamengo", short: "FLA", color: "#d62828", color2: "#111111", rating: 83 },
  { id: "pal", name: "Palmeiras", short: "PAL", color: "#15803d", color2: "#f8fafc", rating: 82 },
  { id: "sao", name: "São Paulo", short: "SAO", color: "#dc2626", color2: "#ffffff", rating: 78 },
  { id: "bot", name: "Botafogo", short: "BOT", color: "#27272a", color2: "#f4f4f5", rating: 81 },
  { id: "cam", name: "Atlético-MG", short: "CAM", color: "#3f3f46", color2: "#ffffff", rating: 79 },
  { id: "int", name: "Internacional", short: "INT", color: "#b91c1c", color2: "#ffffff", rating: 78 },
  { id: "cru", name: "Cruzeiro", short: "CRU", color: "#1d4ed8", color2: "#ffffff", rating: 77 },
];

const FORMATIONS: Formation[] = ["4-3-3", "4-4-2", "3-5-2", "5-3-2"];
const HISTORY_KEY = "ccw_recent_matches_v1";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Clube Campeão World — Partida ao Vivo" },
      { name: "description", content: "Comande seu clube em partidas ao vivo com táticas, substituições, pênaltis e estatísticas em tempo real." },
      { property: "og:title", content: "Clube Campeão World — Partida ao Vivo" },
      { property: "og:description", content: "Comande seu clube em partidas ao vivo com táticas, substituições, pênaltis e estatísticas em tempo real." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [homeId, setHomeId] = useState(CLUBS[0]!.id);
  const [awayId, setAwayId] = useState(CLUBS[1]!.id);
  const [homeFormation, setHomeFormation] = useState<Formation>("4-3-3");
  const [awayFormation, setAwayFormation] = useState<Formation>("4-4-2");
  const [managedSide, setManagedSide] = useState<Side>("home");
  const [matchSeed, setMatchSeed] = useState<string | null>(null);
  const [history, setHistory] = useState<MatchResult[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (raw) setHistory(JSON.parse(raw) as MatchResult[]);
    } catch {
      // ignore storage errors
    }
  }, []);

  const home = CLUBS.find((c) => c.id === homeId) ?? CLUBS[0]!;
  const away = CLUBS.find((c) => c.id === awayId) ?? CLUBS[1]!;
  const sameClub = home.id === away.id;

  const startMatch = () => {
    if (sameClub) return;
    setMatchSeed(`${home.id}-${away.id}-${Date.now()}`);
  };

  const handleFinish = (score: { home: number; away: number; goals: MatchGoal[] }) => {
    const entry: MatchResult = {
      id: matchSeed ?? String(Date.now()),
      home,
      away,
      homeGoals: score.home,
      awayGoals: score.away,
      goals: score.goals,
    };
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 8);
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  return (
    <main className="min-h-screen px-4 py-8 text-foreground">
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="eyebrow text-xs font-bold uppercase tracking-widest text-accent">
              Simulação ao Vivo
            </p>
            <h1 className="text-4xl tracking-tight sm:text-5xl">Clube Campeão World</h1>
          </div>
          <p className="text-sm text-muted-foreground">
            Escolha os clubes, ajuste a formação e comande a partida em tempo real.
          </p>
        </header>

        <section className="rounded-2xl border border-border bg-card p-5 shadow-lg">
          <div className="grid gap-5 md:grid-cols-2">
            <div className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/40 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Mandante
                </span>
                <Button
                  variant={managedSide === "home" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setManagedSide("home")}
                >
                  <Shield className="mr-1.5 h-3.5 w-3.5" />
                  {managedSide === "home" ? "Seu time" : "Comandar"}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CLUBS.map((club) => (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => setHomeId(club.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm font-semibold transition-colors ${
                      homeId === club.id
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span
                      className="inline-block h-3 w-3 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: club.color }}
                    />
                    <span className="truncate">{club.short}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-sm font-semibold">{home.name} (OVR {home.rating})</span>
                <div className="flex gap-1">
                  {FORMATIONS.map((f) => (
                    <Button
                      key={f}
                      variant={homeFormation === f ? "default" : "outline"}
                      size="sm"
                      onClick={() => setHomeFormation(f)}
                    >
                      {f}
                    </Button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 rounded-xl border border-border bg-secondary/40 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Visitante
                </span>
                <Button
                  variant={managedSide === "away" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setManagedSide("away")}
                >
                  <Shield className="mr-1.5 h-3.5 w-3.5" />
                  {managedSide === "away" ? "Seu time" : "Comandar"}
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CLUBS.map((club) => (
                  <button
                    key={club.id}
                    type="button"
                    onClick={() => setAwayId(club.id)}
                    className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-sm font-semibold transition-colors ${
                      awayId === club.id
                        ? "border-accent bg-accent/15 text-foreground"
                        : "border-border bg-background/40 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <span
                      className="inline-block h-3 w-3 shrink-0 rounded-full border border-border"
                      style={{ backgroundColor: club.color }}
                    />
                    <span className="truncate">{club.short}</span>
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-sm font-semibold">{away.name} (OVR {away.rating})</span>
                <div className="flex gap-1">
                  {FORMATIONS.map((f) => (
                    <Button
                      key={f}
                      variant={awayFormation === f ? "default" : "outline"}
                      size="sm"
                      onClick={() => setAwayFormation(f)}
                    >
                      {f}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="text-sm text-muted-foreground">
              {sameClub
                ? "Escolha dois clubes diferentes para iniciar a partida."
                : `${home.name} (${homeFormation}) × ${away.name} (${awayFormation}) · Comandando ${managedSide === "home" ? home.short : away.short}`}
            </div>
            <Button
              size="lg"
              className="primary-button gap-2 px-6"
              disabled={sameClub}
              onClick={startMatch}
            >
              <Play className="h-4 w-4" />
              Entrar em Campo
            </Button>
          </div>
        </section>

        {history.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className="flex items-center gap-2 text-xl uppercase">
              <Trophy className="h-5 w-5 text-accent" />
              Resultados Recentes
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {history.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-3"
                >
                  <div className="flex items-center justify-between text-base font-bold">
                    <span>{r.home.short}</span>
                    <span className="text-accent">
                      {r.homeGoals} × {r.awayGoals}
                    </span>
                    <span>{r.away.short}</span>
                  </div>
                  {r.goals.length > 0 && (
                    <p className="text-xs text-muted-foreground">
                      {r.goals.map((g) => `${g.minute}' ${g.player}`).join(" · ")}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      {matchSeed && (
        <LiveMatch
          home={home}
          away={away}
          seed={matchSeed}
          homeFormation={homeFormation}
          awayFormation={awayFormation}
          managedSide={managedSide}
          onFinish={handleFinish}
          onClose={() => setMatchSeed(null)}
        />
      )}
    </main>
  );
}
