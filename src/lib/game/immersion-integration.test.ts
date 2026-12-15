import {describe,it,expect} from "vitest";
import {createCareer,type Fixture} from "./career";
import {encounterInterest,supporterIdentity,supporterReaction} from "./supporters";
import {marketRumors} from "./club-news";
import {playerJourney} from "./football-stories";
describe("Low-friction career immersion",()=>{
 it("keeps supporter priorities deterministic and fan reactions small",()=>{expect(supporterIdentity("corinthians")).toBe(supporterIdentity("corinthians"));expect(supporterReaction("academy",1,0,90)).toBe(2);expect(supporterReaction("results",0,1,0)).toBe(-1);});
 it("limits encounter demand to repeat home fixtures and deduplicates recorded games",()=>{const c=createCareer("Teste","corinthians");c.date="2027-06-01";const games:Fixture[]=[{id:"a",round:1,date:"2027-01-01",home:c.clubId,away:"flamengo",hg:1,ag:0},{id:"b",round:2,date:"2027-02-01",home:"flamengo",away:c.clubId,hg:1,ag:1}];c.fixtures=[...games,...games];c.seasonState=undefined;const next:Fixture={round:3,date:c.date,home:c.clubId,away:"flamengo"};expect(encounterInterest(c,next)).toBeCloseTo(.012);expect(encounterInterest(c,{...next,home:"flamengo",away:c.clubId})).toBe(0);});
 it("labels unresolved rumors without modifying news or confirming transfers",()=>{const c=createCareer("Teste","corinthians");const p=c.market.find(p=>p.clubId!==c.clubId&&!c.squad.some(q=>q.id===p.id));if(!p)throw Error("No market player");c.marketWatchlist=[{playerId:p.id,priority:"alta",added:c.date}];const before=JSON.stringify(c);const r=marketRumors(c);expect(r.some(n=>n.id.startsWith("rumor-watch-"))).toBe(true);expect(r[0]?.body).toContain("simulado");expect(JSON.stringify(c)).toBe(before);});
 it("exposes existing simulated player integration values",()=>{const c=createCareer("Teste","corinthians");const p=c.squad[0]!;p.minutesPlayed=90;const j=playerJourney(c).find(x=>x.id===p.id);expect(j?.minutes).toBe(90);expect(j?.adaptation).toBe(p.traits?.adaptation);});
});
