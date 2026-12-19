import {describe,it,expect} from "vitest";
import {createCareer} from "./career";
import {decisionScenarios,choosePhilosophy,clubRelationships,presidentialLegacy} from "./club-strategy";
import {recruitmentPhilosophyScore} from "./club-planning";
describe("Optional club strategy",()=>{
 it("compares scenarios without writing to the save",()=>{const c=createCareer("Teste","corinthians"),before=JSON.stringify(c),r=decisionScenarios(c,{type:"player",immediate:1000000,monthlyIncome:0,monthlyExpense:100000},90);expect(r.scenarios[1]!.delta).toBe(-1300000);expect(r.scenarios[2]!.balance).toBeLessThan(r.scenarios[1]!.balance);expect(JSON.stringify(c)).toBe(before);});
 it("supports a year horizon and neutral decision",()=>{const c=createCareer("Teste","corinthians"),r=decisionScenarios(c,{type:"facility",immediate:0,monthlyIncome:0,monthlyExpense:0},365);expect(r.scenarios[1]!.balance).toBe(r.baseline.balance);expect(r.baseline.points.length).toBeGreaterThan(40);});
 it("persists DNA with presidential permissions and influences recruitment ranking",()=>{const c=createCareer("Teste","corinthians"),p={...c.squad[0]!,age:19};const n=choosePhilosophy(c,"academy");expect(n.clubPlan?.philosophy).toBe("academy");expect(recruitmentPhilosophyScore(n,p,0)).toBeGreaterThan(recruitmentPhilosophyScore(c,p,0));const {profession,...base}=c;const coach={...base,managerProfile:{...c.managerProfile!,role:"coach" as const}};expect(choosePhilosophy(coach,"stars")).toBe(coach);});
 it("does not invent transfer relationships or mandates",()=>{const c=createCareer("Teste","corinthians");c.transferHistory=[];expect(clubRelationships(c)).toEqual([]);expect(Array.isArray(presidentialLegacy(c))).toBe(true);});
});
