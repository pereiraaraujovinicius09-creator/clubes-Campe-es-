import {describe,it,expect} from "vitest";
import {makeLiveWorld,reduceLive,reduceNormalLive,normalLivePace,matchState,restoreLiveWorld,halfTimePending} from "./live-session";
import {DEFAULT_TACTICS} from "../game/tactics";
const demo=()=>makeLiveWorld({home:{id:"h",name:"Casa",short:"CAS",rating:75,color:"#fff"},away:{id:"a",name:"Fora",short:"FOR",rating:75,color:"#d33"},seed:"aether-test",managedSide:"home"});
describe("Aether deterministic live session",()=>{
 it("speed affects ticks only, not outcomes",()=>{const a=reduceLive(demo(),{type:"SPEED",speed:1}),b=reduceLive(demo(),{type:"SPEED",speed:4});let x=a,y=b;for(let i=0;i<40;i++)x=reduceLive(x,{type:"TICK"});for(let i=0;i<10;i++)y=reduceLive(y,{type:"TICK"});expect({...y,playbackSpeed:1}).toEqual(x);});
 it("pauses, stops at the halftime boundary even at 4x, and resumes explicitly",()=>{let w=reduceLive(demo(),{type:"SPEED",speed:4});w={...w,elapsed:808};const h=reduceLive(w,{type:"TICK"});expect(halfTimePending(h)).toBe(true);expect(h.elapsed).toBe(810);expect(matchState(h).period).toBe("HALF_TIME");expect(reduceLive(h,{type:"SPEED",speed:4})).toBe(h);const n=reduceLive(h,{type:"RESUME_HALF"});expect(n.running).toBe(true);expect(reduceLive(n,{type:"TICK"}).elapsed).toBe(814);expect(reduceLive(reduceLive(n,{type:"SPEED",speed:0}),{type:"TICK"}).elapsed).toBe(810);});
 it("preserves clock, score, stats, energy of other players and event history through tactics and subs",()=>{let w=reduceLive(demo(),{type:"SPEED",speed:2});for(let i=0;i<100;i++)w=reduceLive(w,{type:"TICK"});w=reduceLive(w,{type:"SPEED",speed:0});const old=JSON.stringify(w),out=w.clubs.home.starters[1]!,incoming=w.clubs.home.bench[1]!,other=w.clubs.home.starters[2]!;const n=reduceLive(reduceLive(w,{type:"TACTICS",side:"home",tactics:{...DEFAULT_TACTICS,formation:"4-3-3",mentality:"ofensiva",pressing:"alta",counterAttack:true}}),{type:"SUB",side:"home",outId:out.id,inId:incoming.id});expect(n.elapsed).toBe(w.elapsed);expect(n.score).toEqual(w.score);expect(n.stats).toEqual(w.stats);expect(n.clubs.home.starters.find(p=>p.id===other.id)?.energy).toBe(other.energy);expect(n.clubs.home.substitutions).toBe(4);expect(n.clubs.home.tactics?.counterAttack).toBe(true);expect(n.highlights?.slice(0,w.highlights?.length)).toEqual(w.highlights);expect(JSON.stringify(w)).toBe(old);expect(reduceLive(n,{type:"SUB",side:"home",outId:incoming.id,inId:out.id})).toBe(n);});
 it("restores a paused match with the same anchors and cumulative history",()=>{const w=reduceLive(demo(),{type:"SPEED",speed:4});const id=w.clubs.home.starters[1]!.id;w.clubs.home.anchors[id]={x:31,y:19};const n=restoreLiveWorld(JSON.stringify(w),demo());expect(n.running).toBe(false);expect(n.playbackSpeed).toBe(4);expect(n.clubs.home.anchors[id]).toEqual({x:31,y:19});expect(n.highlights).toEqual(w.highlights);expect(matchState(n).homePossession+matchState(n).awayPossession).toBe(100);});
});

describe("Normal watched match pace",()=>{
 it("rejects accelerated playback even when requested by a legacy caller",()=>{
  const w=reduceNormalLive(demo(),{type:"SPEED",speed:4});
  expect(w.playbackSpeed).toBe(1);
  const next=reduceNormalLive(w,{type:"TICK"});
  expect(next.elapsed).toBe(w.elapsed+1);
 });
 it("normalizes a legacy 4x snapshot without changing football state",()=>{
  const w=reduceLive(demo(),{type:"SPEED",speed:4});
  const next=normalLivePace(w);
  expect(next).toEqual({...w,playbackSpeed:1});
  const paused=reduceNormalLive(next,{type:"SPEED",speed:0});
  expect(reduceNormalLive(paused,{type:"TICK"})).toBe(paused);
 });
 it("resumes after halftime at the original pace",()=>{
  const w={...demo(),half:2 as const,elapsed:810,minute:45,playbackSpeed:4 as const,running:false};
  expect(reduceNormalLive(w,{type:"TOGGLE"}).running).toBe(false);
  const next=reduceNormalLive(w,{type:"RESUME_HALF"});
  expect(next.playbackSpeed).toBe(1);
  expect(reduceNormalLive(next,{type:"TICK"}).elapsed).toBe(811);
 });
});
