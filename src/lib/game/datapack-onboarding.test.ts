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
