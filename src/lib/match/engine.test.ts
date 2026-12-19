import { describe, expect, it } from "vitest";
import { makeLiveWorld } from "../match-new/live-session";
import { advanceMatchBatch, simulateFullMatch, buildSquad } from "../match-new/simulation";

const fixture = {home:{name:"Casa",short:"CAS",color:"#eee",rating:80},away:{name:"Fora",short:"FOR",color:"#222",rating:80}, managedSide:"home" as const};
const player={id:"p1",name:"Jogador",rating:80,pos:"ATA" as const};
describe("match engine with traits", () => {
 it('jogador com alta consistência tem desempenho mais estável',()=>{
   const variation=(consistency:number)=>Array.from({length:32},(_,i)=>buildSquad("fixture-"+i,80,[{...player,traits:{consistency}}]).find(p=>p.id==="p1")!.shooting);
   const range=(values:number[])=>Math.max(...values)-Math.min(...values);
   expect(range(variation(95))).toBeLessThan(range(variation(30)));
   expect(variation(30)).toEqual(variation(30));
   const scores=Array.from({length:6},(_,i)=>simulateFullMatch(makeLiveWorld({...fixture,seed:"traits"+i,homeSquad:[{...player,traits:{consistency:95}}]})).score.home);
   expect(scores.every(n=>n>=0)).toBe(true);
   expect(scores.some(n=>n>0)).toBe(true);
 });
 it('o motor não quebra com traços ausentes (saves antigos)',()=>{
   const w=makeLiveWorld({...fixture,seed:"old",homeSquad:[player],awaySquad:[{...player,id:"p2"}]});
   const result=advanceMatchBatch({...w,running:true},36);
   expect(result.minute).toBeGreaterThan(0);
   expect(result.clubs.home.starters.find(p=>p.id==="p1")?.rating).toBe(80);
 });
});
