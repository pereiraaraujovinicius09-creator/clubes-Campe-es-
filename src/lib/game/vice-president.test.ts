import {describe,it,expect} from "vitest";
import {createCareer} from "./career";
import {boardAdvice} from "./vice-president";
describe("Virtual vice president",()=>{
 it("prioritizes expiring naming rights proposals without altering the career",()=>{const c=createCareer("Teste","corinthians");c.date="2027-01-01";c.sponsorOffers=[{id:"a",company:"Empresa fictícia",slot:"CT naming rights",weekly:1000,weeks:52,expires:"2027-01-02"}];const before=JSON.stringify(c);const a=boardAdvice(c).find(n=>n.id==="naming-ct-offers");expect(a?.priority).toBe("urgent");expect(a?.route).toEqual({tab:"clube",detail:"naming-ct"});expect(JSON.stringify(c)).toBe(before);});
 it("does not expose presidency advice to a coach-only career",()=>{const c=createCareer("Teste","corinthians");c.profession=undefined;c.managerProfile={...c.managerProfile!,role:"coach"};expect(boardAdvice(c)).toEqual([]);});
 it("ignores expired commercial proposals",()=>{const c=createCareer("Teste","corinthians");c.date="2027-02-01";c.sponsorOffers=[{id:"a",company:"Empresa fictícia",slot:"Naming rights",weekly:1000,weeks:52,expires:"2027-01-01"}];expect(boardAdvice(c).some(n=>n.id==="naming-estadio-offers")).toBe(false);});
});
