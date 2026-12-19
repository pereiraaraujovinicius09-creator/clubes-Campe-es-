import { StudioSeason } from "@/components/aether/studio-departments";
import { allFixtures, careerClub, seasonTable } from "@/lib/game/seasons";
import { type CareerV2 } from "@/lib/game/career";
import { Crest } from "./onboarding";
const date = (s: string) => s.slice(0, 10).split("-").reverse().join("/");
export function SeasonOverview({
  career: c,
  onOpen,
}: {
  career: CareerV2;
  onOpen: (t: "calendario" | "tabela" | "inicio" | "desempenho" | "selecoes") => void;
}) {
  const own = allFixtures(c)
      .filter(
        (f) => f.home !== "BYE" && f.away !== "BYE" && (f.home === c.clubId || f.away === c.clubId),
      )
      .sort((a, b) => a.date.localeCompare(b.date)),
    played = own.filter((f) => f.hg != null && f.ag != null),
    future = own.filter((f) => f.hg == null && f.ag == null),
    table = seasonTable(c),
    rank = table.findIndex((r) => r.clubId === c.clubId),
    row = table[rank];
  const opponent = (f: (typeof own)[number]) =>
    careerClub(c, f.home === c.clubId ? f.away : f.home);
  const recent = played.slice(-5).map((f) => {
    const my = f.home === c.clubId ? f.hg! : f.ag!,
      other = f.home === c.clubId ? f.ag! : f.hg!;
    return my > other ? "V" : my === other ? "E" : "D";
  });
  const summarize = (f: (typeof own)[number], i: number) => {
    const home = f.home === c.clubId;
    return {
      id: f.id ?? f.date + f.home + f.away + f.round + i,
      date: date(f.date).slice(0, 5),
      crest: <Crest club={opponent(f)} size={26} />,
      name: opponent(f).name,
      competition:
        f.competitionName ?? (f.competition === "cup" ? "Copa" : "Série " + (f.division ?? "A")),
      venue: f.home === c.clubId ? "CASA" : "FORA",
      score:
        f.hg != null && f.ag != null
          ? home
            ? f.hg + " × " + f.ag
            : f.ag + " × " + f.hg
          : undefined,
    };
  };
  return (
    <StudioSeason
      season={c.season}
      date={date(c.date)}
      position={rank >= 0 && row?.p ? rank + 1 : 0}
      points={row?.pts ?? 0}
      played={played.length}
      scheduled={own.length}
      recent={recent}
      fixtures={future.map(summarize)}
      results={played.reverse().map(summarize)}
      onOpen={onOpen}
    />
  );
}
