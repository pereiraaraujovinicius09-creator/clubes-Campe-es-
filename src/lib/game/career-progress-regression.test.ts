import {describe, expect, it} from "vitest";
import {advanceDay, advanceToMatch, completeRound, createCareer, matchEleven, matchLineStrength, developPlayer} from "./career";
import {initializeSeason, seasonTable} from "./seasons";
import {simulateMatch} from "../career/simulation";

describe("career progression",()=>{
  it("tracks training separately from match minutes and persists starter minutes",()=>{
    let c=initializeSeason(createCareer("Teste","chapecoense"));
    const young={...c.squad[0]!,age:19,potential:99,developmentXP:0,minutesPlayed:0,trainingMinutes:0};
    c.squad[0]=young;
    c.trainingFocus=[young.id];
    c=advanceDay(c).career;
    expect(c.squad.find(p=>p.id===young.id)?.trainingMinutes).toBe(75);
    expect(c.squad.find(p=>p.id===young.id)?.minutesPlayed).toBe(0);
    expect(c.squad.find(p=>p.id===young.id)?.developmentXP).toBeGreaterThan(0);
    c=advanceToMatch(c);
    const xi=matchEleven(c).map(p=>p.id);
    expect(xi.length).toBe(11);
    const before=new Map(c.squad.map(p=>[p.id,p.minutesPlayed??0]));
    c=completeRound(c,1,1);
    for(const p of c.squad)expect(p.minutesPlayed??0).toBe((before.get(p.id)??0)+(xi.includes(p.id)?90:0));
    const row=seasonTable(c).find(p=>p.clubId===c.clubId);
    expect(row?.pts).toBe(1);
  });
  it("grows a young player without exceeding potential",()=>{
    const p=createCareer("Teste","chapecoense").squad[0]!;
    const young={...p,age:18,injured:false,rating:60,potential:62,developmentXP:0};
    expect(developPlayer(young,100)).toMatchObject({rating:61});
    expect(developPlayer(young,1000)).toMatchObject({rating:62});
  });
  it("formation changes tactical strengths and xG for the same lineup",()=>{
    const xi=matchEleven(createCareer("Teste","chapecoense"));
    const attack=matchLineStrength(xi,"4-3-3"), defense=matchLineStrength(xi,"5-3-2");
    expect(attack.attack).toBeGreaterThan(defense.attack);
    expect(defense.defense).toBeGreaterThan(attack.defense);
    const rival={attack:70,defense:70};
    const a=simulateMatch(70,70,"same-seed",{home:attack,away:rival});
    const b=simulateMatch(70,70,"same-seed",{home:defense,away:rival});
    expect(a.homeXg).toBeGreaterThan(b.homeXg);
    expect(a.awayXg).toBeGreaterThan(b.awayXg);
  });
});
