import {describe,it,expect} from "vitest";
import type {Player} from "./career";
import {matchLoad,recoveryLoad,injuryProbability,scoutRange,buyerUtility,playerStatus} from "./manager-systems";
import {actionUtilities} from "../match-new/utility-ai";
const player:Player={id:"test",name:"Teste",pos:"ATA",age:21,rating:75,potential:86,wage:10000,value:1000000,clubId:"a",stamina:75,energy:80};
describe("Manager systems",()=>{
 it("accumulates load and recovers without exceeding bounds",()=>{const p={...player,fatigue:matchLoad(player,90)};expect(p.fatigue).toBeGreaterThan(20);expect(recoveryLoad(p,"recovery",true)).toBeLessThan(recoveryLoad(p,"high",true));expect(injuryProbability({...p,fatigue:80,energy:35},90)).toBeGreaterThan(injuryProbability(player,90));expect(playerStatus({...p,fatigue:70}).severity).toBe("urgent");});
 it("narrows scout ranges deterministically",()=>{const a=scoutRange(player,0),b=scoutRange(player,3);expect(b.high-b.low).toBeLessThan(a.high-a.low);expect(b.low).toBeLessThanOrEqual(player.rating);expect(b.high).toBeGreaterThanOrEqual(player.rating);expect(b).toEqual(scoutRange(player,3));});
 it("rejects unaffordable and prefers positional needs",()=>{expect(buyerUtility([],player,100,1000)).toBe(-Infinity);const peers=Array.from({length:8},(_,i)=>({...player,id:String(i),rating:90}));expect(buyerUtility([],player,10000000,1000000)).toBeGreaterThan(buyerUtility(peers,player,10000000,1000000));});
 it("shooting is only considered in attack and urgency raises utility",()=>{const c={progress:.85,centrality:.9,pressure:.1,passing:.7,shooting:.8,control:.7,vision:.7,energy:.8,fatigue:.1,morale:.7,urgency:0,shootBias:0,possession:false};expect(actionUtilities({...c,progress:.3}).shoot).toBe(0);expect(actionUtilities({...c,urgency:1}).shoot).toBeGreaterThan(actionUtilities(c).shoot);});
});
