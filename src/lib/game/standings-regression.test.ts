import { describe, expect, it } from "vitest";
import { createCareer, computeTable, type Fixture } from "./career";
import { leagueFixtures, seasonTable } from "./seasons";

describe("demo league standings",()=>{
  it("assigns league metadata to new demo matches",()=>{
    const c=createCareer("Teste","chapecoense");
    expect(c.fixtures.length).toBeGreaterThan(0);
    expect(c.fixtures.every(f=>f.competition==="league"&&f.division==="A")).toBe(true);
  });
  it("counts legacy scores and excludes cup results",()=>{
    const c=createCareer("Teste","chapecoense");
    const other="fluminense";
    const matches:Fixture[]=[
      {round:1,date:"2026-03-01",home:c.clubId,away:other,hg:2,ag:0},
      {round:2,date:"2026-03-04",home:other,away:c.clubId,hg:1,ag:1},
      {round:3,date:"2026-03-07",home:c.clubId,away:other,hg:0,ag:1},
      {round:1,date:"2026-03-10",home:c.clubId,away:other,hg:5,ag:0,competition:"cup"},
    ];
    c.fixtures=matches;
    for(let i=1;i<=3;i++){
      c.fixtures=matches.slice(0,i);
      const row=seasonTable(c).find(r=>r.clubId===c.clubId);
      expect(row?.p).toBe(i);
      expect(row?.pts).toBe(i===1?3:4);
    }
    c.fixtures=matches;
    const row=seasonTable(c).find(r=>r.clubId===c.clubId);
    expect(row).toMatchObject({p:3,w:1,d:1,l:1,gf:3,ga:2,pts:4});
    expect(computeTable(leagueFixtures(c)).find(r=>r.clubId===c.clubId)).toEqual(row);
  });
});
