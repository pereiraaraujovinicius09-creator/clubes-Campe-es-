import {describe,it,expect} from "vitest";
import {FeedbackGate,FMOD_EVENTS} from "./feedback";
import {syncRive,createFmodBackend} from "./runtime-ports";
import {momentumPresentation} from "./view-model";
describe("Presentation contracts",()=>{
 it("deduplicates feedback and respects cooldown",()=>{const g=new FeedbackGate();expect(g.allow("goal",0,"1")).toBe(true);expect(g.allow("goal",100,"2")).toBe(false);expect(g.allow("goal",1000,"1")).toBe(false);expect(g.allow("goal",1000,"2")).toBe(true);});
 it("clamps momentum and keeps both sides complementary",()=>{expect(momentumPresentation(200)).toEqual({home:100,away:0,state:"home"});expect(momentumPresentation(0).state).toBe("balanced");});
 it("maps game data to Rive handles without requiring the renderer",()=>{const numbers=new Map<string,{value:number}>(),bools=new Map<string,{value:boolean}>();const vm={number:(n:string)=>{if(!numbers.has(n))numbers.set(n,{value:0});return numbers.get(n);},boolean:(n:string)=>{if(!bools.has(n))bools.set(n,{value:false});return bools.get(n);},trigger:()=>null};syncRive(vm,{energy:120,morale:45,fatigue:20,momentum:50,mood:"deadline"});expect(numbers.get("energy")?.value).toBe(100);expect(bools.get("deadline")?.value).toBe(true);expect(bools.get("calm")?.value).toBe(false);});
 it("routes FMOD events to an initialized host",()=>{const paths:string[]=[];const backend=createFmodBackend({playOneShot:p=>paths.push(p),setPaused:()=>{}});backend.play("transfer");expect(paths).toEqual([FMOD_EVENTS.transfer]);});
});
