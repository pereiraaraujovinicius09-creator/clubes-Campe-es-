import {describe,it,expect} from "vitest";
import {interleaveCalendar,roundRobin,progressCup} from "./seasons";
import {phaseCalendar,brazilA2027} from "./annual-calendar";
import {createCareer,type Fixture,type CareerV2} from "./career";
import type {DataPackCompetition} from "./datapack";
const cup=(phase:string,round=1):Fixture=>({home:"a",away:"b",round,date:"2028-12-31",competition:"cup",competitionId:"copa",competitionName:"Copa do Brasil",formatPhase:phase});
describe("CBF annual calendar regression",()=>{
 it("uses official dates, including knockout legs",()=>{
  expect(brazilA2027).toHaveLength(38);
  expect(phaseCalendar(cup("Quartas"),"2027",0)?.date).toBe("2027-08-22");
  expect(phaseCalendar(cup("Quartas"),"2027",1)?.date).toBe("2027-08-29");
  expect(phaseCalendar(cup("Semifinais"),"2027",1)?.date).toBe("2027-11-07");
  expect(phaseCalendar(cup("Final"),"2026")?.date).toBe("2026-12-06");
 });
 it("repairs a 393-day pending cup without changing completed results",()=>{
  const played={...cup("Oitavas"),date:"2027-06-02",hg:2,ag:0,winner:"a"};
  const pending={...cup("Quartas",2),date:"2028-12-29"};
  interleaveCalendar([played,pending],"2027-12-01","2027");
  expect(played.date).toBe("2027-06-02");expect(played.hg).toBe(2);
  expect(pending.date>="2027-12-01"&&pending.date<="2027-12-05").toBe(true);
 });
 it("puts a full 38-round Serie A and known cup stage in the same year",()=>{
  const ids=["a","b",...Array.from({length:18},(_,i)=>"x"+i)];
  const league=roundRobin(ids,"2027","1410","2027-01-27").map(f=>({...f,competitionId:"1410",competitionName:"Brasileirão Série A"}));
  const q=cup("Quartas");const rows=[...league,q];interleaveCalendar(rows,"2027-01-01","2027");
  expect(q.date>="2027-08-22"&&q.date<"2027-09-10").toBe(true);
  expect(league.every(f=>f.date<"2028-01-01")).toBe(true);
  const games=rows.filter(f=>f.home==="a"||f.away==="a").sort((a,b)=>a.date.localeCompare(b.date));
  for(let i=1;i<games.length;i++)expect(Date.parse(games[i]!.date)-Date.parse(games[i-1]!.date)).toBeGreaterThanOrEqual(3*86400000);
 });
});
it("keeps an already due unplayed fixture when a new cup phase is scheduled",()=>{const due:Fixture={home:"a",away:"b",round:1,date:"2027-08-22",competition:"league",division:"A"};const next=cup("Quartas",2);interleaveCalendar([due,next],"2027-08-23","2027",new Set([due]));expect(due.date).toBe("2027-08-22");expect(due.hg).toBeUndefined();expect(next.date>="2027-08-25").toBe(true);});
