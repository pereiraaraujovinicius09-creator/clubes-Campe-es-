import { describe, expect, it } from "vitest";
import { dataPackClubDirectory, dataPackCountryCatalog, loadDataPack } from "./datapack";
describe("first visit without imported data",()=>{
  it("offers a playable Brazilian catalog rather than an empty picker",()=>{
    expect(loadDataPack()).toBeNull();
    const clubs=dataPackClubDirectory();
    expect(clubs.length).toBeGreaterThan(0);
    expect(dataPackCountryCatalog(clubs).some(c=>c.name==="Brasil")).toBe(true);
    expect(clubs.every(c=>c.id&&c.club.name)).toBe(true);
  });
});

import {parseDataPackFile} from "./datapack";
it("rejects truncated ZIPs without reading the whole file",async()=>{const bytes=new Uint8Array(32);let called=false;const f={name:"bad.zip",size:bytes.length,arrayBuffer:async()=>{called=true;return bytes.buffer;},slice:(start=0,end=bytes.length)=>({arrayBuffer:async()=>bytes.slice(start,end).buffer})} as unknown as File;await expect(parseDataPackFile(f)).rejects.toThrow(/ZIP/);expect(called).toBe(false);});
