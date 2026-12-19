// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { createCareer } from "@/lib/game/career";
import { queueMoments } from "@/lib/game/career-moments";
import {
  resignProfessionalJob,
  changeOwnRole,
  leaveProfessionalJobInPlace,
} from "@/lib/game/professional-career";
import { makeLiveWorld } from "@/lib/match-new/live-session";
import { MatchCommand } from "@/components/game/match-command";
import { CareerTheatre } from "./stories";
import { People } from "./people";

afterEach(cleanup);

function activeCareer() {
  const c = createCareer("Teste", "corinthians");
  c.moments = { initialized: true, seen: ["intro"], pending: [] };
  return c;
}
it("shows a farewell once for the former club and preserves the job when only one role ends", () => {
  const c = activeCareer();
  const partial = queueMoments(c, changeOwnRole(c, "coach").career);
  expect(partial.moments?.pending.some((m) => m.kind === "departure")).toBe(false);
  const resigned = resignProfessionalJob(partial).career;
  const queued = queueMoments(partial, resigned);
  expect(queued.moments?.pending.filter((m) => m.kind === "departure")).toMatchObject([
    { clubId: "corinthians", detail: "Renúncia ao cargo" },
  ]);
  expect(
    queueMoments(partial, queued).moments?.pending.filter((m) => m.kind === "departure"),
  ).toHaveLength(1);
  expect(queueMoments(partial, resigned, false).moments?.pending).toHaveLength(0);
});
it("presents departure before arrival and replays either scene without writing to the career", () => {
  const c = activeCareer(),
    next = structuredClone(c);
  leaveProfessionalJobInPlace(next, "Demissão");
  next.clubId = "flamengo";
  const queued = queueMoments(c, next);
  expect(queued.moments?.pending.slice(0, 2).map((m) => m.kind)).toEqual(["departure", "intro"]);
  const snapshot = JSON.stringify(queued);
  render(<CareerTheatre career={queued} onBack={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Despedida · Corinthians/ }));
  const exit = screen.getByRole("dialog", { name: "Despedida do clube" });
  expect(within(exit).getByText("Demissão")).toBeTruthy();
  fireEvent.click(within(exit).getByText("Continuar"));
  fireEvent.click(screen.getByRole("button", { name: /Rever chegada/ }));
  const intro = screen.getByRole("dialog", { name: "Chegada ao clube" });
  fireEvent.click(within(intro).getByLabelText("Pausar cena"));
  expect(intro.getAttribute("data-paused")).toBe("true");
  fireEvent.click(within(intro).getByLabelText("Sala de imprensa"));
  fireEvent.click(within(intro).getByText("PULAR CENA"));
  expect(JSON.stringify(queued)).toBe(snapshot);
});
it("filters personality profiles and restricts conversations to the coaching role", () => {
  const c = activeCareer(),
    update = vi.fn();
  const { rerender } = render(<People career={c} update={update} onRoom={vi.fn()} />);
  fireEvent.change(screen.getByLabelText("Buscar jogador ou personalidade"), {
    target: { value: "hugo" },
  });
  expect(screen.getByRole("article").textContent).toContain("Hugo");
  fireEvent.click(screen.getByRole("button", { name: "Incentivar" }));
  expect(update).toHaveBeenCalledTimes(1);
  rerender(
    <People career={changeOwnRole(c, "president").career} update={update} onRoom={vi.fn()} />,
  );
  expect(screen.queryByRole("button", { name: "Incentivar" })).toBeNull();
});
it("uses the visiting side for possession, ratings and physical alerts during halftime", () => {
  const w = makeLiveWorld({
    home: { name: "Casa", short: "CAS", rating: 69, color: "#121212" },
    away: { name: "Fora", short: "FOR", rating: 70, color: "#234789" },
    seed: "blue-interval",
    managedSide: "away",
  });
  w.half = 2;
  w.minute = 45;
  w.elapsed = 810;
  w.halftimeReviewed = false;
  w.stats.home.possession = 70;
  w.stats.away.possession = 30;
  Object.assign(w.clubs.away.starters[1]!, {
    name: "Líder visitante",
    energy: 45,
    ratingMatch: 9.1,
    assists: 1,
  });
  const resume = vi.fn();
  render(
    <MatchCommand
      world={w}
      side="away"
      initialView="advice"
      update={vi.fn()}
      onClose={vi.fn()}
      onContinue={resume}
    />,
  );
  const report = within(screen.getByRole("dialog", { name: "Intervalo" }));
  expect(report.getByText("30%")).toBeTruthy();
  expect(report.getByText("Líder visitante")).toBeTruthy();
  expect(report.getByText("1 atleta requer atenção")).toBeTruthy();
  fireEvent.click(report.getByRole("button", { name: "Continuar partida" }));
  expect(resume).toHaveBeenCalledTimes(1);
});
