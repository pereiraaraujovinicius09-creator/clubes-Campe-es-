import {describe,it,expect} from "vitest";
import {createCareer,advanceToSeasonEnd,advanceToSeasonEndAsync,type CareerV2,type Fixture} from "./career";
import {seasonFinished,initializeSeason} from "./seasons";
function fixture():CareerV2{
 const c=initializeSeason(createCareer("Teste encerramento","corinthians"));
 const rows:Fixture[]=[{home:"flamengo",away:"santos",round:1,date:"2026-12-02",competition:"league",division:"A"},{home:"flamengo",away:"santos",round:2,date:"2026-12-06",competition:"league",division:"A"}];
 return {...c,date:"2026-12-01",fixtures:rows,seasonState:{...c.seasonState!,cup:[],competitionMeta:[],competitionFixtures:{}}};
}
describe("cooperative end of season",()=>{
 it("yields to UI and keeps identical results, finances and original save",async()=>{
  const c=fixture(),before=JSON.stringify(c),progress:number[]=[];let yielded=false;
  const promise=advanceToSeasonEndAsync(c,p=>progress.push(p.percent));
  setTimeout(()=>{yielded=true},0);
  const result=await promise;
  expect(yielded).toBe(true);expect(result.error).toBeUndefined();
  expect(seasonFinished(result.career)).toBe(true);
  expect(result.career).toEqual(advanceToSeasonEnd(c));
  expect(JSON.stringify(c)).toBe(before);expect(progress.at(-1)).toBe(100);
 });
 it("stops immediately when the user's club has an upcoming game",async()=>{
  const c=fixture();c.fixtures[1]!.home=c.clubId;
  const result=await advanceToSeasonEndAsync(c);
  expect(result.career.fixtures[1]!.hg).toBeUndefined();expect(result.career.date).toBe(c.date);
 });
});