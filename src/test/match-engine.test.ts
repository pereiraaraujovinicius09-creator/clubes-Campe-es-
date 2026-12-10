import {describe,expect,it} from "vitest";
import {buildClub,buildSquad,createWorld,advanceMatchBatch,advanceMatch,setMatchTactic,moveMatchPlayer,substituteMatch,simulateFullMatch} from "@/lib/match-new/simulation";
function demo(seed="world-pro"){
 const home=buildClub({name:"Corinthians",short:"COR",color:"#ffffff",rating:80},buildSquad(seed+"-h",80),"4-3-3");
 const away=buildClub({name:"Flamengo",short:"FLA",color:"#d62828",rating:80},buildSquad(seed+"-a",80),"4-4-2");
 return createWorld(home,away,seed,"home");
}
describe("Active World Pro match engine",()=>{
 it("runs through halftime and fulltime with consistent score and goals",()=>{
  let state={...demo("full-match"),running:true};let halftime=false;
  for(let i=0;i<350&&!state.finished;i++){state=advanceMatchBatch(state,6);if(!state.running&&!state.finished&&state.half===2&&state.minute===45){halftime=true;state={...state,running:true};}}
  expect(halftime).toBe(true);expect(state.finished).toBe(true);expect(state.minute).toBeGreaterThanOrEqual(90);expect(state.score.home+state.score.away).toBe(state.goals.length);
 });
 it("batch advances are deterministic, immutable and equivalent to individual ticks",()=>{
  const w={...demo("batch"),running:true};const before=JSON.stringify(w);let single=w;for(let i=0;i<12;i++)single=advanceMatch(single);
  expect(advanceMatchBatch(w,12)).toEqual(single);expect(JSON.stringify(w)).toBe(before);
 });
 it("restarts at midfield and preserves custom tactical anchors at halftime",()=>{
  let w={...demo("kickoff"),running:true};const kicker=w.ball.ownerId!;
  w=advanceMatch(w);expect(w.positions.home[kicker]?.x).toBe(50);expect(w.positions.home[kicker]?.y).toBe(50);
  const id=w.clubs.home.starters[1]!.id;
  w=moveMatchPlayer(w,"home",id,31,22);
  w={...w,elapsed:809,running:true};w=advanceMatch(w);
  expect(w.half).toBe(2);expect(w.positions.home[id]?.x).toBe(31);expect(w.positions.home[id]?.y).toBe(22);
 });
 it("full simulation uses the same ticks and preserves the original world",()=>{
  const initial=demo("fast-full"),before=JSON.stringify(initial);let single={...initial,running:true};
  for(let i=0;i<2000&&!single.finished;i++)single=advanceMatch({...single,running:true});
  expect(simulateFullMatch(initial)).toEqual(single);expect(JSON.stringify(initial)).toBe(before);
 });
 it("rejects invalid coordinates without corrupting a match",()=>{
  const w=demo();expect(moveMatchPlayer(w,"home",w.clubs.home.starters[1]!.id,NaN,20)).toBe(w);
 });
 it("changes formation and moves an athlete without mutating the previous state",()=>{
  const w=demo();const next=setMatchTactic(w,"home",{formation:"5-3-2",mentality:"ofensiva",pressing:2});expect(next.clubs.home.formation).toBe("5-3-2");expect(next.clubs.away.formation).toBe("4-4-2");expect(next.clubs.home.anchors).not.toEqual(w.clubs.home.anchors);expect(next.events[0]?.kind).toBe("tactic");
  expect(setMatchTactic(next,"home",{formation:"5-3-2"})).toBe(next);
  const id=next.clubs.home.starters[1]!.id;const moved=moveMatchPlayer(next,"home",id,35,24);expect(moved.clubs.home.anchors[id]).toEqual({x:35,y:24});
  const finished={...moved,finished:true};expect(setMatchTactic(finished,"home",{formation:"4-3-3"})).toBe(finished);
 });
 it("substitutes a player with inherited position and prevents re-entry",()=>{
  const w=demo();const out=w.clubs.home.starters[1]!,incoming=w.clubs.home.bench[1]!;
  const next=substituteMatch(w,"home",out.id,incoming.id);expect(next.clubs.home.substitutions).toBe(4);expect(next.clubs.home.starters.some(p=>p.id===incoming.id)).toBe(true);expect(next.clubs.home.anchors[incoming.id]).toEqual(w.clubs.home.anchors[out.id]);expect(next.events[0]?.kind).toBe("sub");expect(substituteMatch(next,"home",incoming.id,out.id)).toBe(next);
 });
});
