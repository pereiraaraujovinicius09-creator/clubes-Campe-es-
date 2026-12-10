import {describe,it,expect,vi,beforeEach} from "vitest";
import type {CareerV2} from "./career";
const db=vi.hoisted(()=>({writes:[] as any[],fail:false}));
vi.mock("./datapack",()=>({initializeDataPackStorage:async()=>{},dataPackClubCatalog:()=>[]}));
vi.mock("./seasons",()=>({careerClub:()=>({name:"Clube"})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:()=>({upsert:(row:any)=>({select:()=>({single:async()=>{db.writes.push(row);return db.fail?{error:{code:"offline",message:"offline"},data:null}:{data:{id:row.id},error:null};}})})})}}));
import {saveSlotCareer,loadSlotCareer,cloudCareerId,getSlotSaveStatus,retrySlotSave} from "./career-slot-storage";
const a="slot-11111111-1111-4111-8111-111111111111",b="slot-22222222-2222-4222-8222-222222222222";
const c=(balance:number)=>({version:2,clubId:"test",manager:"Técnico",date:"2026-01-01",season:"2026",balance,squad:[],fixtures:[]} as unknown as CareerV2);
beforeEach(()=>{localStorage.clear();db.writes=[];db.fail=false;});
describe("slot autosave",()=>{
 it("maps legacy prefixed UUID to database UUID",async()=>expect(await cloudCareerId(a,"u")).toBe(a.slice(5)));
 it("saves every slot independently without duplicate full backup",async()=>{
  await Promise.all([saveSlotCareer(a,"u",c(1)),saveSlotCareer(b,"u",c(2))]);
  await vi.waitFor(()=>expect(db.writes).toHaveLength(2));
  expect(db.writes.map(x=>x.id).sort()).toEqual([a.slice(5),b.slice(5)]);
  expect(localStorage.getItem("ccw-career-v2:u")).toBeNull();
  expect((await loadSlotCareer(a,"u")).career?.balance).toBe(1);
 });
 it("preserves local progress on cloud failure then retries",async()=>{
  db.fail=true;await saveSlotCareer(a,"offline-user",c(10));
  await vi.waitFor(()=>expect(getSlotSaveStatus(a,"offline-user")).toBe("pending"));
  expect((await loadSlotCareer(a,"offline-user")).career?.balance).toBe(10);
  db.fail=false;await retrySlotSave(a,"offline-user",c(11));
  await vi.waitFor(()=>expect(getSlotSaveStatus(a,"offline-user")).toBe("saved"));
  expect((await loadSlotCareer(a,"offline-user")).career?.balance).toBe(11);
 });
});