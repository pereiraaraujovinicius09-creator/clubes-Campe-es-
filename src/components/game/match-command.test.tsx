import {describe,it,expect,vi} from "vitest";
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach} from "vitest";
import {DEFAULT_TACTICS} from "@/lib/game/tactics";
import {PlanControls,halfAnalysis,halfTimePending} from "./match-command";
import {bracketStages} from "./competition-bracket";
import {buildClub,buildSquad,createWorld,setMatchTactic} from "@/lib/match-new/simulation";
import type {Fixture} from "@/lib/game/career";
vi.mock("./onboarding",()=>({Crest:()=>null}));
afterEach(cleanup);
const fixture=(id:string,home:string,away:string,hg:number,ag:number,winner?:string):Fixture=>({id,home,away,hg,ag,...(winner?{winner}:{}),round:1,date:"2027-02-01",formatPhase:"Quartas",competition:"cup"});
const world=()=>createWorld(buildClub({name:"Casa",short:"CAS",color:"#fff",rating:70},buildSquad("home",70,[]),"4-3-3"),buildClub({name:"Fora",short:"FOR",color:"#fff",rating:70},buildSquad("away",70,[]),"4-4-2"),"test","home");
describe("match command",()=>{
 it("aggregates two-leg results in the first-leg orientation and uses confirmed winner",()=>{const a=fixture("x-ida","a","b",2,0,"a"),b={...fixture("x-volta","b","a",3,0,"b"),date:"2027-02-08"};const t=bracketStages([a,b])[0]!.ties[0]!;expect([t.hg,t.ag,t.winner]).toEqual([2,3,"b"]);expect(bracketStages([a])[0]!.ties[0]!.winner).toBeUndefined();});
 it("derives halftime advice from real shots and does not invent player errors",()=>{const w=world();w.stats.away.shots=8;w.stats.home.shots=1;expect(halfAnalysis(w,"home").join(" ")).toContain("8 vezes contra 1");w.half=2;w.elapsed=810;expect(halfTimePending(w)).toBe(true);w.halftimeReviewed=true;expect(halfTimePending(w)).toBe(false);});
 it("sets mutually exclusive tactical styles and updates the match engine",()=>{const change=vi.fn();render(<PlanControls value={{...DEFAULT_TACTICS,possession:true}} change={change}/>);fireEvent.click(screen.getByRole("button",{name:"Contra-ataque"}));expect(change.mock.calls[0]![0].counterAttack).toBe(true);expect(change.mock.calls[0]![0].possession).toBe(false);const w=world(),next=setMatchTactic(w,"home",{tactics:change.mock.calls[0]![0]});expect(next.clubs.home.tactics?.counterAttack).toBe(true);});
});