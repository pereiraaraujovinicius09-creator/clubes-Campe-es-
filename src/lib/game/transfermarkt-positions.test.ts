import {describe,it,expect,vi} from "vitest";
import type {Player} from "./career";
vi.mock("./data/transfermarkt-positions.json",()=>({default:{source:"test fixture",date:"2026",rows:[
 ["1","Alex Test Defender","FC Example","2000","Centre-Back",""],
 ["2","Bruno Test Forward","Other Club","2001","Centre-Forward",""],
 ["3","Carlos Test Name","Club A","2000","Left-Back",""],
 ["4","Carlos Test Name","Club B","2000","Right-Back",""],
 ["5","Diego Test Keeper","Club C","1998","Goalkeeper",""],
 ["6","Eva Test Midfielder","Club D","2002","Defensive Midfield",""]
]}}));
import {verifiedPosition} from "./transfermarkt-positions";
import {chooseFormation,formationSlots,normalizeFormation,parseRole} from "./player-positions";
const player=(name:string,extra:Partial<Player>={}):Player=>({id:name,name,clubId:"club",pos:"MEI",role:"MC",age:26,rating:70,value:1000,wage:100,real:true,...extra});
describe("world positions",()=>{
 it("corrects a defender listed as midfielder outside Brazil",()=>expect(verifiedPosition(player("Alex Test Defender"),"Example FC")).toMatchObject({role:"ZAG",pos:"DEF",positionVerified:"transfermarkt"}));
 it("matches unique transferred player by full name and year",()=>expect(verifiedPosition(player("Bruno Test Forward",{age:25}),"New Club")).toMatchObject({role:"CA",pos:"ATA"}));
 it("does not guess ambiguous names across clubs",()=>expect(verifiedPosition(player("Carlos Test Name"),"Unknown Club").role).toBe("MC"));
 it("honors explicit source ids and ignores fictional players",()=>{expect(verifiedPosition(player("Different Name",{transfermarktId:"5"}),"Unknown").role).toBe("GOL");expect(verifiedPosition(player("Alex Test Defender",{real:false}),"Example FC").role).toBe("MC");});
 it("parses detailed positions and removes retired formation",()=>{expect(parseRole("Meio-campo defensivo")).toBe("VOL");expect(parseRole("Defender - Centre-Back")).toBe("ZAG");expect(normalizeFormation("4-2-2-2")).toBe("4-4-2");});
 it("selects exact positions rather than higher-rated misplaced players",()=>{const slots=formationSlots("4-3-3");const squad=slots.map((s,i)=>player("p"+i,{role:s.role,pos:s.group,id:"p"+i,rating:50}));squad.push(player("star",{rating:99,role:"MC",pos:"MEI"}));expect(chooseFormation(squad,"4-3-3").map(p=>p.role)).toEqual(slots.map(s=>s.role));});
});
