import {describe,it,expect} from "vitest";
import {createCareer,type Fixture} from "./career";
import {storyRivals,seasonStories,historicMatches,storyHeroes,playerJourney} from "./football-stories";
describe("Optional football stories",()=>{
 const sample=()=>{const c=createCareer("Teste","corinthians");c.season="2027";const fs:Fixture[]=Array.from({length:3},(_,i)=>({id:"story"+i,round:i+1,date:"2027-02-0"+(i+1),home:c.clubId,away:"flamengo",hg:2,ag:1,competition:"cup",formatPhase:"Final"}));c.fixtures=fs;c.seasonState=undefined;return c;};
 it("derives recurring rivals and recap without mutating the save",()=>{const c=sample(),before=JSON.stringify(c);expect(storyRivals(c)[0]?.id).toBe("flamengo");expect(seasonStories(c)[0]?.wins).toBe(3);expect(historicMatches(c)).toHaveLength(3);expect(JSON.stringify(c)).toBe(before);});
 it("does not fabricate heroes without goal records",()=>{const c=sample();expect(storyHeroes(c)).toEqual([]);expect(Array.isArray(playerJourney(c))).toBe(true);});
 it("does not count unplayed matches",()=>{const c=sample();c.fixtures=c.fixtures.map(f=>({...f,hg:undefined,ag:undefined}));expect(storyRivals(c)).toEqual([]);expect(seasonStories(c)).toEqual([]);});
});
