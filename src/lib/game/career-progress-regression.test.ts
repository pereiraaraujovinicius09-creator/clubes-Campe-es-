import {FORMATIONS,formationSlots} from "./player-positions";
import {gateIncome,money,ensureFields} from "./career";
import {book,monthStatement} from "./finance";
import {buildSquad,buildClub,createWorld,simulateFullMatch,substituteMatch,advanceMatch,swapMatchSlots,setMatchTactic} from "../match-new/simulation";
import {playerAttributes} from "./player-traits";
import {DEFAULT_TACTICS,tacticalStrength} from "./tactics";
import {acceptNegotiation, askingFee, proposeDeal, processMarketDay, renewContract, negotiationPlayer, counterIncomingOffer} from "./transfers";
import {finance} from "./finance";
import {addDays,refreshMarket,applyDiscipline,computeTable,nextFixture} from "./career";
import {describe, expect, it} from "vitest";
import {advanceDay, advanceToMatch, completeRound, createCareer, matchEleven, matchLineStrength, developPlayer} from "./career";
import {initializeSeason, seasonTable} from "./seasons";
import {simulateMatch,simulateDetailedMatch,calibrationSample,CALIBRATION_REFERENCE} from "../career/simulation";

describe("career progression",()=>{
  it("migrates the removed 4-2-2-2 formation without losing the career",()=>{
    const c=createCareer("Teste","corinthians");
    const old={...c,formation:"4-2-2-2" as unknown as typeof c.formation,lineupIds:matchEleven(c).map(p=>p.id)};
    const next=ensureFields(old);
    expect(next.formation).toBe("4-4-2");expect(next.clubId).toBe(c.clubId);expect(next.balance).toBe(c.balance);
    expect(matchEleven(next)).toHaveLength(11);
    expect(FORMATIONS).toHaveLength(15);
  });
  it("supports fifteen formations in both lineup selection and 2D kickoff",()=>{
    const c=createCareer("Teste","corinthians");
    for(const formation of FORMATIONS){
      const slots=formationSlots(formation);expect(slots).toHaveLength(11);
      expect(new Set(slots.map(s=>JSON.stringify(s.point))).size).toBe(11);
      const xi=matchEleven({...c,formation});expect(xi).toHaveLength(11);
      expect(Number.isFinite(matchLineStrength(xi,formation).attack)).toBe(true);
      const club=buildClub({name:"Teste",short:"TST",color:"#111111",rating:70},buildSquad("formation",70,xi),formation);
      expect(Object.keys(club.anchors)).toHaveLength(11);
      expect(Object.values(club.anchors).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))).toBe(true);
    }
  });
  it("uses staggered wingbacks, compact centre-backs and a real midfield diamond",()=>{
    const five=formationSlots("5-3-2"),three=formationSlots("3-5-2"),six=formationSlots("3-6-1");
    expect(five[1]!.point.x).toBeGreaterThan(five[2]!.point.x);
    expect(three[4]!.point.y).toBeLessThan(three[5]!.point.y);
    expect(three[6]!.point.x).toBeGreaterThan(three[5]!.point.x);
    expect(six.filter(s=>s.group==="MEI")).toHaveLength(6);
    expect(formationSlots("4-4-1-1").slice(-2).map(s=>s.point.y)).toEqual([50,50]);
    expect(FORMATIONS).toContain("3-4-2-1");expect(FORMATIONS).toContain("4-5-1");
  });
  it("keeps fixed slot order after live swaps and tactical changes",()=>{
    const club={name:"Teste",short:"TST",color:"#111111",rating:70};
    const world=createWorld(buildClub(club,buildSquad("h",70),"4-3-3"),buildClub(club,buildSquad("a",70),"4-4-2"),"layout","home");
    const [a,b]=world.clubs.home.starters.slice(1,3);
    const next=swapMatchSlots(world,"home",a!.id,b!.id);
    expect(next.clubs.home.starters[1]!.id).toBe(b!.id);
    expect(next.clubs.home.anchors[b!.id]).toEqual(formationSlots("4-3-3")[1]!.point);
    const changed=setMatchTactic(next,"home",{formation:"3-4-2-1"});
    expect(changed.clubs.home.starters.every((p,i)=>JSON.stringify(changed.clubs.home.anchors[p.id])===JSON.stringify(formationSlots("3-4-2-1")[i]!.point))).toBe(true);
  });
  it("repairs zero ticket prices and capacity and records home receipts once",()=>{
    let c=ensureFields(createCareer("Teste","corinthians"));
    c=ensureFields({...c,stadium:{capacity:0,ticketPrice:0,level:1}});
    expect(c.stadium.capacity).toBeGreaterThan(1000);expect(c.stadium.ticketPrice).toBe(60);
    expect(money(60)).toBe("R$ 60");
    const fixture={home:c.clubId,away:"flamengo",round:1,date:c.date,competition:"league" as const,division:"A"};
    c={...c,fixtures:[fixture],seasonState:{...c.seasonState!,cup:[],competitionFixtures:{}}};
    const gate=gateIncome(c,fixture);expect(gate.income).toBe(gate.attendance*60);expect(gate.income).toBeGreaterThan(0);
    const played=completeRound(c,2,1);
    expect(played.fixtures[0]?.gate?.income).toBe(gate.income);
    expect(monthStatement(played,c.date.slice(0,7)).rows.bilheteria).toBe(gate.income);
    expect(played.ledger.flatMap(w=>w.items).filter(i=>i.label.startsWith("Bilheteria"))).toHaveLength(1);
    const away={...c,fixtures:[{...fixture,home:"flamengo",away:c.clubId}]};
    const awayResult=completeRound(away,1,1);expect(awayResult.fixtures[0]?.gate).toBeUndefined();
    expect(monthStatement(awayResult,c.date.slice(0,7)).rows.bilheteria??0).toBe(0);
  });
  it("tracks training separately from match minutes and persists starter minutes",()=>{
    let c=initializeSeason(createCareer("Teste","chapecoense"));
    const young={...c.squad[0]!,age:19,potential:99,developmentXP:0,minutesPlayed:0,trainingMinutes:0};
    c.squad[0]=young;
    c.trainingFocus=[young.id];
    c=advanceDay(c).career;
    expect(c.squad.find(p=>p.id===young.id)?.trainingMinutes).toBe(75);
    expect(c.squad.find(p=>p.id===young.id)?.minutesPlayed).toBe(0);
    expect(c.squad.find(p=>p.id===young.id)?.developmentXP).toBe(0);
    c=advanceToMatch(c);
    const xi=matchEleven(c).map(p=>p.id);
    expect(xi.length).toBe(11);
    const before=new Map(c.squad.map(p=>[p.id,p.minutesPlayed??0]));
    c=completeRound(c,1,1);
    for(const p of c.squad)expect(p.minutesPlayed??0).toBe((before.get(p.id)??0)+(xi.includes(p.id)?90:0));
    const row=seasonTable(c).find(p=>p.clubId===c.clubId);
    expect(row?.pts).toBe(1);
  });
  it("can exceed a legacy potential and develop after the old age ceiling",()=>{
    const p=createCareer("Teste","chapecoense").squad[0]!;
    let player={...p,age:32,injured:false,rating:60,potential:62,developmentXP:0};
    let result:typeof p=player;
    for(let i=0;i<40;i++)result=developPlayer(result,9,90);
    expect(result.rating).toBeGreaterThan(62);
    expect(result.potential).toBeUndefined();
    expect(result.formMatches).toBe(40);
  });
  it("uses match performance and minutes, including regression after poor form",()=>{
    const p={...createCareer("Teste","chapecoense").squad[0]!,age:21,rating:70,developmentXP:0};
    let good:import("./career").Player=p,bad:import("./career").Player=p;
    for(let i=0;i<20;i++){good=developPlayer(good,9,90);bad=developPlayer(bad,5,90);}
    expect(good.rating).toBeGreaterThan(p.rating);
    expect(bad.rating).toBeLessThan(p.rating);
    expect(developPlayer(p,10,0).rating).toBe(p.rating);
  });
  it("caps every player at 95 overall without banking growth above the limit",()=>{
    const p={...createCareer("Teste","chapecoense").squad[0]!,age:21,rating:94,potential:99,developmentXP:0};
    let result:typeof p|ReturnType<typeof developPlayer>=p;
    for(let i=0;i<100;i++)result=developPlayer(result,10,90);
    expect(result.rating).toBe(95);
    expect(result.developmentXP).toBe(0);
    expect(developPlayer({...p,rating:99},10,0).rating).toBe(95);
    for(let i=0;i<20;i++)result=developPlayer(result,4,90);
    expect(result.rating).toBeLessThan(95);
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

describe("detailed simulation integrity",()=>{
  it("keeps goals, shots and xG consistent across 1000 deterministic fixtures",()=>{
    let total=0, draws=0, homeWins=0, awayWins=0;
    const tactic={home:{attack:75,defense:75},away:{attack:75,defense:75}};
    for(let i=0;i<1000;i++){
      const result=simulateDetailedMatch(75,75,"test-"+i,tactic);
      for(const side of [result.home,result.away]){
        expect(side.goals).toBe(side.shots.filter(s=>s.outcome==="goal").length);
        expect(side.target).toBeGreaterThanOrEqual(side.goals);
        expect(side.target).toBeLessThanOrEqual(side.shots.length);
        expect(side.xg).toBeCloseTo(side.shots.reduce((a,s)=>a+s.xg,0));
      }
      total+=result.homeGoals+result.awayGoals;
      if(result.homeGoals===result.awayGoals)draws++;
      else if(result.homeGoals>result.awayGoals)homeWins++;
      else awayWins++;
    }
    expect(total/1000).toBeGreaterThan(1.9);
    expect(total/1000).toBeLessThan(3.4);
    expect(draws).toBeGreaterThan(150);
    expect(draws).toBeLessThan(400);
    expect(homeWins).toBeGreaterThan(200);
    expect(awayWins).toBeGreaterThan(200);
  });
});

describe("transfer and contract progression",()=>{
  it("negotiates a counteroffer, refuses a lower fee, and records a purchase and renewal",()=>{
    let c=initializeSeason(createCareer("Teste mercado","chapecoense"));
    c.balance=100_000_000;
    const b=finance(c).budget;b.transfer=100_000_000;b.wagesMonthly=100_000_000;
    const player=c.market.find(p=>p.clubId!=="livre"&&p.value>0)!;
    expect(player).toBeTruthy();
    const ask=askingFee(c,player);
    const proposal=proposeDeal(c,player.id,{kind:"buy",fee:Math.round(ask*.8),wage:player.wage,months:24});
    expect(proposal.error).toBeUndefined();
    c=proposal.career;c.date=addDays(c.date,1);
    processMarketDay(c);
    const deal=c.negotiations!.find(d=>d.playerId===player.id)!;
    expect(deal.status).toBe("counter");
    c.market=[];
    expect(negotiationPlayer(c,deal)?.id).toBe(player.id);
    expect(refreshMarket(c,c.date).some(p=>p.id===player.id)).toBe(true);
    c=JSON.parse(JSON.stringify(c));
    expect(acceptNegotiation(c,deal.id,{...deal,fee:0}).error).toBeTruthy();
    const balance=c.balance;
    const result=acceptNegotiation(c,deal.id,{...deal,signingBonus:1000});
    expect(result.error).toBeUndefined();
    c=result.career;
    expect(c.balance).toBe(balance-deal.fee-1000);
    expect(c.squad.some(p=>p.id===player.id)).toBe(true);
    expect(c.transferHistory?.some(t=>t.playerId===player.id&&t.kind==="buy")).toBe(true);
    const renewal=renewContract(c,player.id,player.wage,48);
    expect(renewal.error).toBeUndefined();
    expect(renewal.career.transferHistory?.[0]?.kind).toBe("renew");
  });
});

describe("incoming counteroffers",()=>{
  it("accepts reasonable counters without selling until confirmed, rejects excessive ones",()=>{
    const c=initializeSeason(createCareer("Teste contraproposta","chapecoense"));
    const p=c.squad.find(p=>p.value>0)!;
    const buyer=c.market.find(p=>p.clubId!=="livre")!.clubId;
    c.aiBalances={...c.aiBalances,[buyer]:100_000_000};
    const fee=Math.round(p.value*.8);
    c.offers=[{id:"test-offer",playerId:p.id,fromClub:buyer,fee,expires:addDays(c.date,3)}];
    const accepted=counterIncomingOffer(c,"test-offer",Math.round(fee*1.1));
    expect(accepted.error).toBeUndefined();
    expect(accepted.career.offers[0]?.countered).toBe(true);
    expect(accepted.career.balance).toBe(c.balance);
    expect(accepted.career.squad.some(x=>x.id===p.id)).toBe(true);
    expect(counterIncomingOffer(c,"test-offer",fee*3).career.offers).toHaveLength(0);
  });
});

describe("live match deterministic regression",()=>{
 const create=()=>createWorld(buildClub({name:"Casa",short:"CAS",color:"#fff",rating:75},buildSquad("home",75),"5-3-2"),buildClub({name:"Fora",short:"FOR",color:"#222",rating:75},buildSquad("away",75),"4-4-2"),"test-live","home");
 it("preserves supplied starting XI exactly",()=>{
   const input=buildSquad("selected",75).map(p=>({id:p.id,name:p.name,pos:p.role,rating:p.rating})).reverse();
   expect(buildSquad("selected",75,input).slice(0,11).map(p=>p.id)).toEqual(input.slice(0,11).map(p=>p.id));
 });
 it("prevents substituted players returning and keeps the five-substitution limit",()=>{
   const w=create(),out=w.clubs.home.starters[1]!,incoming=w.clubs.home.bench[1]!;
   const n=substituteMatch(w,"home",out.id,incoming.id);
   expect(n.clubs.home.substitutions).toBe(4);
   expect(substituteMatch(n,"home",incoming.id,out.id)).toBe(n);
 });
 it("replays a full match without graphics deterministically",()=>{
   const first=simulateFullMatch(create()),second=simulateFullMatch(create());
   expect(first.finished).toBe(true);
   expect(first.minute).toBeGreaterThanOrEqual(92);
   expect(first).toEqual(second);
   expect(first.stats.home.target).toBeLessThanOrEqual(first.stats.home.shots);
   expect(first.score.home).toBe(first.goals.filter(g=>g.side==="home").length);
   expect(first.score.away).toBe(first.goals.filter(g=>g.side==="away").length);
   expect(first.stats.home.shots+first.stats.away.shots).toBeGreaterThan(0);
   expect(first.shotHistory?.length).toBe(first.stats.home.shots+first.stats.away.shots);
   expect(first.shotHistory?.filter(s=>s.outcome==='goal').length).toBe(first.score.home+first.score.away);
   expect(Object.values(first.positions).flatMap(Object.values).every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y))).toBe(true);
 });
 it("uses stable attribute profiles and real tactical strength tradeoffs",()=>{
   const player=createCareer("Teste","chapecoense").squad[0]!;
   expect(playerAttributes(player)).toEqual(playerAttributes(player));
   const base={attack:75,defense:75,overall:75};
   const attack=tacticalStrength(base,{...DEFAULT_TACTICS,mentality:"ofensiva"},DEFAULT_TACTICS,90);
   const defense=tacticalStrength(base,{...DEFAULT_TACTICS,mentality:"defensiva"},DEFAULT_TACTICS,90);
   expect(attack.attack).toBeGreaterThan(defense.attack);
   expect(attack.defense).toBeLessThan(defense.defense);
 });
});

describe("career discipline and training load",()=>{
 it("suspends after accumulated yellows or a red and serves bans only in that competition",()=>{
   const c=createCareer("Disciplina","chapecoense");const player=c.squad[0]!;
   let p=applyDiscipline(player,"A",{yellow:true,red:false});
   p=applyDiscipline(p,"A",{yellow:true,red:false});
   p=applyDiscipline(p,"A",{yellow:true,red:false});
   expect(p.discipline?.["A"]?.ban).toBe(1);
   p=applyDiscipline(p,"cup");
   expect(p.discipline?.["A"]?.ban).toBe(1);
   p=applyDiscipline(p,"A");
   expect(p.discipline?.["A"]?.ban).toBe(0);
   expect(applyDiscipline(p,"A",{red:true,yellow:false}).discipline?.["A"]?.ban).toBe(1);
 });
 it("high workload increases training time while reducing recovery",()=>{
   const c=initializeSeason(createCareer("Carga","chapecoense"));const id=c.squad[0]!.id;
   c.trainingFocus=[id];c.squad[0]={...c.squad[0]!,energy:80,injured:false};
   const normal=advanceDay({...c,trainingIntensity:"normal"}).career.squad.find(p=>p.id===id)!;
   const high=advanceDay({...c,trainingIntensity:"high"}).career.squad.find(p=>p.id===id)!;
   expect(high.trainingMinutes).toBeGreaterThan(normal.trainingMinutes??0);
   expect(high.energy).toBeLessThan(normal.energy??100);
 });
});

describe("persistent reports and competition regulations",()=>{
 it("retains the match report after a save roundtrip",()=>{
   let c=advanceToMatch(initializeSeason(createCareer("Relatório","chapecoense")));
   const fixture=nextFixture(c)!;
   const report={version:1 as const,mode:"quick" as const,home:{shots:10,target:4,xg:1.4},away:{shots:8,target:3,xg:1.1}};
   c=completeRound(c,1,1,undefined,undefined,undefined,undefined,report);
   c=JSON.parse(JSON.stringify(c));
   expect(c.fixtures.find(f=>f.home===fixture.home&&f.away===fixture.away&&f.round===fixture.round)?.report).toEqual(report);
 });
 it("uses declared win points and ordered tie-break criteria",()=>{
   const matches=[{round:1,date:"2026-01-01",home:"chapecoense",away:"flamengo",hg:1,ag:0},{round:1,date:"2026-01-01",home:"corinthians",away:"palmeiras",hg:4,ag:0}];
   const rows=computeTable(matches,["chapecoense","flamengo","corinthians","palmeiras"],{points:[2,1,0],tiebreakers:["goalDifference"]});
   expect(rows[0]?.clubId).toBe("corinthians");expect(rows[0]?.pts).toBe(2);
 });
 it("resolves a two-team tie using the head-to-head match",()=>{
   const matches=[{round:1,date:"2026-01-01",home:"chapecoense",away:"flamengo",hg:1,ag:0},{round:2,date:"2026-01-02",home:"flamengo",away:"corinthians",hg:3,ag:0},{round:3,date:"2026-01-03",home:"corinthians",away:"chapecoense",hg:1,ag:0},{round:4,date:"2026-01-04",home:"chapecoense",away:"palmeiras",hg:1,ag:0},{round:4,date:"2026-01-04",home:"flamengo",away:"palmeiras",hg:5,ag:0}];
   const rows=computeTable(matches,["chapecoense","flamengo","corinthians","palmeiras"],{points:[3,1,0],tiebreakers:["headToHeadPoints","goalDifference"]});
   expect(rows[0]?.clubId).toBe("chapecoense");
 });
});

describe("statistical calibration",()=>{
 it("compares 10000 synthetic matches to the 2024 Brazilian men's league",()=>{
   const s=calibrationSample(10000),r=CALIBRATION_REFERENCE;
   console.info("CALIBRATION_FAST",JSON.stringify({...s,goalsPerMatch:s.goals/s.matches,shotsPerMatch:s.shots/s.matches,homeRate:s.homeWins/s.matches,drawRate:s.draws/s.matches,awayRate:s.awayWins/s.matches}));
   expect(Math.abs(s.goals/s.matches-r.goals/r.matches)).toBeLessThan(.12);
   expect(Math.abs(s.homeWins/s.matches-r.homeWins/r.matches)).toBeLessThan(.045);
   expect(Math.abs(s.draws/s.matches-r.draws/r.matches)).toBeLessThan(.04);
   expect(Math.abs(s.awayWins/s.matches-r.awayWins/r.matches)).toBeLessThan(.045);
 });
 it("uses identical goals in quick and background simulations for identical inputs",()=>{
   for(let i=0;i<200;i++){
     const a=simulateMatch(74,77,"shared:"+i),b=simulateDetailedMatch(74,77,"shared:"+i);
     expect([a.homeGoals,a.awayGoals]).toEqual([b.homeGoals,b.awayGoals]);
   }
 });
 it("reports a diagnostic sample of 12 complete live matches",()=>{
   const sum={goals:0,shots:0,fouls:0,corners:0,yellows:0,reds:0,homeWins:0,draws:0,awayWins:0};
   for(let i=0;i<12;i++){
    const w=simulateFullMatch(createWorld(buildClub({name:"Casa",short:"CAS",color:"#fff",rating:75},buildSquad("home-"+i,75),"4-3-3"),buildClub({name:"Fora",short:"FOR",color:"#222",rating:75},buildSquad("away-"+i,75),"4-4-2"),"live-calibration:"+i,"home"));
    expect(w.finished).toBe(true);
    sum.goals+=w.score.home+w.score.away;
    if(w.score.home>w.score.away)sum.homeWins++;else if(w.score.home===w.score.away)sum.draws++;else sum.awayWins++;
    for(const side of ["home","away"] as const){const s=w.stats[side];sum.shots+=s.shots;sum.fouls+=s.fouls;sum.corners+=s.corners;sum.yellows+=s.yellows??0;sum.reds+=s.reds??0;}
   }
   console.info("CALIBRATION_LIVE_DIAGNOSTIC",JSON.stringify(sum));
 },60000);
});
