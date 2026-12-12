import {readFileSync} from "node:fs";
import {resolve} from "node:path";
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
  const p=parseChantPack(JSON.stringify({format:"nexus-fiel-v1",tracks:[{id:"fiel-12",audio:"AAAA"}]}));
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
it("ships all eleven Fiel recordings in the public game assets",()=>{const p=parseChantPack(readFileSync(resolve(process.cwd(),"public/audio/fiel.crowdpack.json"),"utf8"));expect(p.tracks).toHaveLength(11);expect(p.tracks.every(t=>t.audio.length>10000)).toBe(true);expect(p.tracks.some(t=>t.use==="opening")).toBe(true);expect(p.tracks.some(t=>t.use==="sao-paulo")).toBe(true);});

it("maps the actual internal audio IDs to the reviewed recordings",()=>{
 const p=parseChantPack(readFileSync(resolve(process.cwd(),"public/audio/fiel.crowdpack.json"),"utf8"));
 expect(Object.fromEntries(p.tracks.map(t=>[t.id,t.use]))).toEqual({"fiel-01":"pressure","fiel-02":"opening","fiel-03":"normal","fiel-04":"celebration","fiel-05":"opening","fiel-06":"victory","fiel-07":"support","fiel-08":"support","fiel-09":"off","fiel-10":"sao-paulo","fiel-11":"sp-rivals"});
 expect(p.tracks.find(t=>t.id==="fiel-08")?.audio.length).toBe(172276);
});
it("keeps all three-rival chants restricted to the correct clubs",()=>{
 const t=track("fiel-11","sp-rivals");
 for(const rival of ["SE Palmeiras","São Paulo FC","Santos FC"])expect(chooseChant([t],rival,20,0,0,0)).toBe(t);
 for(const other of ["Flamengo","Santos Laguna","São Paulo-RS","Santos de Guápiles","Palmeiras de Goiás"])expect(chooseChant([t],other,20,0,0,0)).toBeUndefined();
 expect(chooseChant([t],"Palmeiras",20,0,1,0)).toBeUndefined();
});
it("rotates the eligible chants rather than starving lower-priority categories",()=>{
 const tracks=[track("fiel-03","normal"),track("fiel-05","opening"),track("fiel-07","support"),track("fiel-04","celebration")];
 const history:string[]=[];
 for(let i=0;i<tracks.length;i++){const t=chooseChant(tracks,"Flamengo",40,1,0,0,history.at(-1),false,false,history);expect(t).toBeDefined();history.push(t!.id);}
 expect(new Set(history).size).toBe(tracks.length);
 expect(chooseChant(tracks,"Flamengo",40,1,0,0,history.at(-1),false,false,history)?.id).not.toBe(history.at(-1));
 expect(chooseChant(tracks,"Flamengo",40,1,0,0,undefined,true)).toBeUndefined();
 expect(chooseChant(tracks,"Flamengo",90,0,1,0,undefined,false,true)).toBeUndefined();
});
