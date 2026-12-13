// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
import {MatchSheet,LiveStats} from "./live-panels";
import {makeLiveWorld} from "@/lib/match-new/live-session";
afterEach(cleanup);
const world=()=>makeLiveWorld({home:{name:"Casa",short:"CAS",color:"#fff",rating:75},away:{name:"Fora",short:"FOR",color:"#d33",rating:75},seed:"test",managedSide:"home"});
describe("Aether live controls",()=>{
 it("requires two eligible players before confirming a substitution",()=>{const w=world(),dispatch=vi.fn();render(<MatchSheet initial="subs" world={w} side="home" dispatch={dispatch} onClose={()=>{}}/>);const confirm=screen.getByRole("button",{name:"Confirmar substituição"}) as HTMLButtonElement;expect(confirm.disabled).toBe(true);fireEvent.click(screen.getByRole("button",{name:new RegExp(w.clubs.home.starters[1]!.name)}));fireEvent.click(screen.getByRole("button",{name:new RegExp(w.clubs.home.bench[1]!.name)}));expect(confirm.disabled).toBe(false);fireEvent.click(confirm);expect(dispatch).toHaveBeenCalledWith({type:"SUB",side:"home",outId:w.clubs.home.starters[1]!.id,inId:w.clubs.home.bench[1]!.id});});
 it("shows accumulated real match statistics",()=>{const w=world();w.stats.home.shots=7;w.stats.away.corners=3;render(<LiveStats world={w}/>);expect(screen.getByText("Finalizações")).toBeTruthy();expect(screen.getByText("Escanteios")).toBeTruthy();expect(screen.getByText("7")).toBeTruthy();});
});
