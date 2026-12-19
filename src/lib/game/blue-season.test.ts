import { expect, it } from "vitest";
import { createCareer } from "./career";
import { balancedGroupDraw } from "./competition-draw";
import { recordSeasonReputation, reputationForDisplay } from "./league-reputation";
import { MECHANIC_GROUPS } from "./mechanic-directory";
import { liveCareerScope } from "../match/live-lock";
import { initializeSeason } from "./seasons";

it("mantém os 29 sistemas acessíveis por atalhos distintos", () => {
  const rows = MECHANIC_GROUPS.flatMap((group) => group.items).filter(
    (row) => typeof row.id === "number",
  );
  expect(rows.map((row) => Number(row.id)).sort((a, b) => a - b)).toEqual(
    Array.from({ length: 29 }, (_, i) => i + 2),
  );
  expect(new Set(rows.map((row) => JSON.stringify(row.route))).size).toBe(29);
});
it("sorteia 96 clubes em 16 grupos equilibrados e reproduzíveis", () => {
  const clubs = Array.from({ length: 96 }, (_, i) => ({
    id: "club" + i,
    city: "cidade" + (i % 16),
    rating: 95 - Math.floor(i / 16) * 5,
  }));
  const groups = balancedGroupDraw(clubs, 16, "D-2027");
  expect(groups.length).toBe(16);
  expect(new Set(groups.flat()).size).toBe(96);
  const byId = new Map(clubs.map((club) => [club.id, club]));
  for (const group of groups) {
    expect(group.length).toBe(6);
    expect(new Set(group.map((id) => byId.get(id)!.rating)).size).toBe(6);
    expect(new Set(group.map((id) => byId.get(id)!.city)).size).toBe(6);
  }
  expect(balancedGroupDraw(clubs, 16, "D-2027")).toEqual(groups);
});
it("exibe valores de abertura sem adiantar o fechamento anual", () => {
  const c = createCareer("Teste", "corinthians");
  const before = JSON.stringify(c);
  const opening = reputationForDisplay(c);
  expect(opening.initial).toBe(true);
  expect(Object.keys(opening.leagues).length).toBeGreaterThan(0);
  expect(JSON.stringify(c)).toEqual(before);
  const season = initializeSeason(c);
  recordSeasonReputation(season);
  const snapshot = JSON.stringify(season.worldLife?.reputation);
  recordSeasonReputation(season);
  expect(JSON.stringify(season.worldLife?.reputation)).toBe(snapshot);
});
it("isola partidas pausadas por conta e mantém a chave de visitante", () => {
  const common = ["slot-1", "Treinador", "corinthians"] as const;
  expect(liveCareerScope(null, ...common)).toBe(JSON.stringify(common));
  expect(liveCareerScope("user-a", ...common)).not.toBe(liveCareerScope("user-b", ...common));
});
