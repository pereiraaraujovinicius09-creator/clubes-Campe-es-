// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MechanicHub } from "@/components/game/mechanic-hub";
import { selectionAgenda } from "@/components/game/national-office";
import { createCareer } from "@/lib/game/career";
import { MECHANIC_GROUPS } from "@/lib/game/mechanic-directory";
import type { NationalJob } from "@/lib/game/national-career";
import { ClubNews } from "../eclipse/newsroom";
import { SeasonOverview } from "@/components/game/season-overview";
import { StudioRoster } from "./studio-roster";

afterEach(cleanup);

it("finds each of the 29 functions without accents and sends the actual department route", () => {
  const open = vi.fn();
  render(<MechanicHub career={createCareer("Teste", "corinthians")} onOpen={open} />);
  const search = screen.getByRole("textbox", { name: "Buscar função do jogo" });
  for (const entry of MECHANIC_GROUPS.flatMap((g) => g.items)) {
    if (typeof entry.id !== "number") continue;
    const plain = entry.label
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toUpperCase();
    fireEvent.change(search, { target: { value: " " + plain + " " } });
    fireEvent.click(screen.getByText(entry.label, { selector: "b" }));
    expect(open).toHaveBeenLastCalledWith(entry.route);
  }
  expect(open).toHaveBeenCalledTimes(29);
});

it("combines friendlies and cup games in date order and keeps the national team score first", () => {
  const job: NationalJob = {
    country: "Brasil",
    since: "2026-01-01",
    until: "2026-12-31",
    formation: "4-3-3",
    selected: [],
    history: [],
    fixtures: [{ date: "2026-06-10", status: "played", opponent: "Peru", score: [1, 0] }],
    tournament: {
      id: "cup",
      year: "2026",
      name: "Copa",
      stage: "group",
      groups: [],
      fixtures: [
        {
          id: "second",
          date: "2026-06-16",
          stage: "group",
          home: "Brasil",
          away: "Chile",
          status: "scheduled",
        },
        {
          id: "other",
          date: "2026-06-07",
          stage: "group",
          home: "Peru",
          away: "Argentina",
          status: "played",
          score: [0, 2],
        },
        {
          id: "first",
          date: "2026-06-05",
          stage: "group",
          home: "Uruguai",
          away: "Brasil",
          status: "played",
          score: [1, 3],
        },
      ],
    },
  };
  const games = selectionAgenda(job);
  expect(games.map((g) => [g.opponent, g.score])).toEqual([
    ["Uruguai", "3 × 1"],
    ["Peru", "1 × 0"],
    ["Chile", undefined],
  ]);
  expect(job.tournament?.fixtures[2]?.score).toEqual([1, 3]);
});

it("hides the previous profile when the squad filter excludes its player", () => {
  const players = ["Titular", "Reserva", "Suspenso", "Lesionado"].map((status, i) => ({
    id: String(i),
    name: "Atleta " + i,
    position: "DEF",
    status,
    age: 23,
    rating: 77,
    energy: 94,
  }));
  const select = vi.fn();
  render(
    <StudioRoster
      query=""
      onQuery={vi.fn()}
      filter="all"
      onFilter={vi.fn()}
      sort="pos"
      onSort={vi.fn()}
      players={players}
      selected="0"
      onSelect={select}
      profile={players[0]}
      detail="perfil"
      onDetail={vi.fn()}
    >
      Dados pessoais
    </StudioRoster>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Desfalques" }));
  expect(screen.queryByText("Dados pessoais")).toBeNull();
  expect(screen.getAllByRole("button", { name: /Atleta/ })).toHaveLength(2);
  fireEvent.click(screen.getByRole("button", { name: /Atleta 3/ }));
  expect(select).toHaveBeenCalledWith("3");
  fireEvent.click(screen.getByRole("button", { name: "Titulares" }));
  expect(screen.getByText("Dados pessoais")).toBeTruthy();
});

it("finds matching news in the body without accents and links to the correct department", () => {
  const career = createCareer("Teste", "corinthians");
  const open = vi.fn();
  career.news = [
    {
      id: "offer-in",
      date: career.date,
      title: "Nova oferta",
      body: "O clube enviou uma proposta irrecusável.",
      kind: "offer",
    },
  ];
  render(<ClubNews career={career} onOpen={open} />);
  fireEvent.change(screen.getByRole("textbox", { name: "Buscar notícia" }), {
    target: { value: "IRRECUSAVEL" },
  });
  expect(screen.getByRole("heading", { name: "Nova oferta" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Abrir mercado" }));
  expect(open).toHaveBeenCalledWith("mercado");
});

it("shows the club's score first for an away result and never reverses the saved calendar", () => {
  const career = createCareer("Teste", "corinthians");
  const away = career.fixtures.find((f) => f.away === career.clubId);
  if (!away) throw Error("Missing away fixture");
  away.hg = 1;
  away.ag = 3;
  const order = career.fixtures.map((f) => f.date);
  render(<SeasonOverview career={career} onOpen={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "Resultados" }));
  expect(screen.getByText("3 × 1")).toBeTruthy();
  expect(career.fixtures.map((f) => f.date)).toEqual(order);
});
