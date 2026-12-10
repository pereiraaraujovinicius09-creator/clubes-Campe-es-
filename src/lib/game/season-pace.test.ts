import {describe,it,expect} from "vitest";
import {QUICK_MATCH_MS,CALENDAR_DAY_MS,matchMinute,visibleMatchStats} from "./season-pace";
import {createCareer,advanceCalendarPaced,advanceDay} from "./career";
import {initializeSeason} from "./seasons";
describe("career season pace",()=>{
 it("targets about one hour for 50 matches and 300 calendar days",()=>{const minutes=(50*QUICK_MATCH_MS+300*CALENDAR_DAY_MS)/60000;expect(minutes).toBeGreaterThan(55);expect(minutes).toBeLessThan(65);});
 it("does not reveal future goals",()=>{const shots=[{side:"home" as const,minute:10,xg:.1,outcome:"goal" as const},{side:"away" as const,minute:70,xg:.2,outcome:"goal" as const}];expect(matchMinute(QUICK_MATCH_MS/2)).toBe(45);expect(visibleMatchStats(shots,45).home.goals).toBe(1);expect(visibleMatchStats(shots,45).away.goals).toBe(0);expect(visibleMatchStats(shots,90).away.goals).toBe(1);});
 it("advances a real game day without mutating the original save",async()=>{const c=initializeSeason(createCareer("Pace","corinthians"));c.fixtures=[];c.seasonState!.cup=[];c.seasonState!.competitionFixtures={};const before=JSON.stringify(c),waits:number[]=[];const result=await advanceCalendarPaced(c,"day",{wait:async ms=>{waits.push(ms);}});expect(result.career).toEqual(advanceDay(c).career);expect(JSON.stringify(c)).toBe(before);expect(waits).toHaveLength(1);});
 it("can stop before advancing another day",async()=>{const c=initializeSeason(createCareer("Pace","corinthians"));const result=await advanceCalendarPaced(c,"day",{shouldStop:()=>true});expect(result.career).toEqual(c);});
});