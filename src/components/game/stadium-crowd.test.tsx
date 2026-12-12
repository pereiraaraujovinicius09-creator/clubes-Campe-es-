import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,waitFor} from "@testing-library/react";
import {StadiumCrowd} from "./stadium-crowd";

const mocks=vi.hoisted(()=>({
  enabled:true,
  procedural:vi.fn(),
  activate:vi.fn(async()=>{}),
  setActive:vi.fn(),setVolume:vi.fn(),setIntensity:vi.fn(),react:vi.fn(),dispose:vi.fn(),
  load:vi.fn(),play:vi.fn(async()=>{}),pause:vi.fn(),recording:vi.fn(),
}));
vi.mock("@/lib/presentation/game-settings",()=>({readGameSettings:()=>({crowd:mocks.enabled,crowdVolume:45})}));
vi.mock("@/lib/game/stadium-audio",()=>({StadiumAudio:class{
 constructor(){mocks.procedural();}
 enable=mocks.activate;setActive=mocks.setActive;setVolume=mocks.setVolume;setIntensity=mocks.setIntensity;react=mocks.react;dispose=mocks.dispose;
}}));
vi.mock("@/lib/game/fiel-chants",async(importOriginal)=>{
 const actual=await importOriginal<typeof import("@/lib/game/fiel-chants")>();
 return {...actual,loadBundledChantPack:mocks.load,chantUrl:()=>"blob:chant"};
});
const props={running:true,minute:15,homeGoals:0,awayGoals:0,chances:0};
beforeEach(()=>{
 vi.clearAllMocks();mocks.enabled=true;
 mocks.load.mockResolvedValue({format:"nexus-fiel-v1",tracks:[{id:"fiel-03",use:"normal",audio:"AAAA"}]});
 vi.spyOn(document,"hidden","get").mockReturnValue(false);
 vi.stubGlobal("Audio",class{
  volume=1;src="";onended=null;onerror=null;
  constructor(src:string){this.src=src;mocks.recording(src);}
  play=mocks.play;pause=mocks.pause;
 });
 if(!URL.revokeObjectURL)Object.defineProperty(URL,"revokeObjectURL",{value:vi.fn(),configurable:true});
});
afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();});
describe("exclusive stadium crowd audio",()=>{
 it.each([["Corinthians","Santos"],["Flamengo","Sport Club Corinthians Paulista"]])("plays real recordings only: %s vs %s",async(homeName,awayName)=>{
  const view=render(<StadiumCrowd {...props} homeName={homeName} awayName={awayName}/>);
  fireEvent.pointerUp(document);
  await waitFor(()=>expect(mocks.play).toHaveBeenCalled());
  view.rerender(<StadiumCrowd {...props} homeName={homeName} awayName={awayName} homeGoals={1} awayGoals={1} chances={2}/>);
  expect(mocks.procedural).not.toHaveBeenCalled();
  expect(mocks.react).not.toHaveBeenCalled();
 });
 it("does not fall back to synthetic noise if Fiel recordings fail to load",async()=>{
  mocks.load.mockRejectedValueOnce(Error("missing pack"));
  render(<StadiumCrowd {...props} homeName="Corinthians" awayName="Flamengo"/>);
  fireEvent.pointerUp(document);
  await waitFor(()=>expect(mocks.load).toHaveBeenCalled());
  expect(mocks.procedural).not.toHaveBeenCalled();
  expect(mocks.play).not.toHaveBeenCalled();
 });
 it("retains procedural crowd and goal reactions for all other matches",async()=>{
  const view=render(<StadiumCrowd {...props} homeName="Santos" awayName="Flamengo"/>);
  fireEvent.pointerUp(document);
  await waitFor(()=>expect(mocks.setActive).toHaveBeenCalledWith(true));
  view.rerender(<StadiumCrowd {...props} homeName="Santos" awayName="Flamengo" homeGoals={1}/>);
  expect(mocks.procedural).toHaveBeenCalledTimes(1);
  expect(mocks.react).toHaveBeenCalledWith("home-goal");
  expect(mocks.load).not.toHaveBeenCalled();
 });
 it("respects the global disabled crowd setting",()=>{
  mocks.enabled=false;
  render(<StadiumCrowd {...props} homeName="Corinthians" awayName="Santos"/>);
  fireEvent.pointerUp(document);
  expect(mocks.procedural).not.toHaveBeenCalled();
  expect(mocks.play).not.toHaveBeenCalled();
 });
});