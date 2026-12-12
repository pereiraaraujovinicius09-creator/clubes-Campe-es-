import {readFileSync} from "node:fs";
import {describe,expect,it} from "vitest";
import {chooseChant,isFiel,parseChantPack,rivalUse,type ChantTrack} from "./fiel-chants";
const track=(id:string,use:ChantTrack["use"]):ChantTrack=>({id,audio:"AAAA",use});
describe("Fiel crowd pack",()=>{
 it("restricts rival chants to their corresponding opponents",()=>{
  const tracks=[track("fiel-01","palmeiras"),track("fiel-08","sao-paulo"),track("fiel-02","normal")];
  expect(chooseChant(tracks,"São Paulo FC",40,1,0,25)?.use).toBe("sao-paulo");
  expect(chooseChant(tracks,"SE Palmeiras",40,1,0,25)?.use).toBe("palmeiras");
  expect(chooseChant(tracks,"Flamengo",40,1,0,25)?.use).toBe("normal");
  expect(chooseChant([tracks[0]!],"Santos",40,1,0,25)).toBeUndefined();
 });
 it("does not play unknown tracks until classified",()=>{
  const p=parseChantPack(JSON.stringify({format:"nexus-fiel-v1",tracks:[{id:"fiel-11",audio:"AAAA"}]}));
  expect(p.tracks[0]?.use).toBe("off");
  expect(chooseChant(p.tracks,"Palmeiras",40,1,0,25)).toBeUndefined();
 });
 it("uses only victory chants at full time when winning",()=>{
  const tracks=[track("fiel-02","normal"),track("fiel-06","victory")];
  expect(chooseChant(tracks,"Flamengo",90,1,0,0,undefined,false,true)?.use).toBe("victory");
  expect(chooseChant(tracks,"Flamengo",90,0,1,0,undefined,false,true)).toBeUndefined();
 });
 it("rejects malformed data and distinguishes rival aliases",()=>{
  expect(()=>parseChantPack("{}")).toThrow();
  expect(()=>parseChantPack(JSON.stringify({format:"nexus-fiel-v1",tracks:[{id:"fiel-01",audio:"https://x"}]}))).toThrow();
  expect(isFiel("Sport Club Corinthians Paulista")).toBe(true);
  expect(isFiel("Palmeiras")).toBe(false);
  expect(rivalUse("São Paulo FC")).toBe("sao-paulo");
 });
});
it("ships all eleven Fiel recordings in the public game assets",()=>{const p=parseChantPack(readFileSync(new URL("../../../public/audio/fiel.crowdpack.json",import.meta.url),"utf8"));expect(p.tracks).toHaveLength(11);expect(p.tracks.every(t=>t.audio.length>10000)).toBe(true);expect(p.tracks.some(t=>t.use==="opening")).toBe(true);expect(p.tracks.some(t=>t.use==="sao-paulo")).toBe(true);});
