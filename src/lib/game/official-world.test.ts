import {describe,it,expect} from "vitest";
import {parseOfficialWorldCatalog} from "./datapack";
describe("official world catalog",()=>{
 it("loads active player overall, potential, role and club membership",()=>{
  const pack=parseOfficialWorldCatalog({clubs:[{id:428,name:"Corinthians",country:28}],countries:[{id:28,name:"Brasil"}],competitions:[],players:[{id:1,club:428,name:"Hugo Souza",role:1,nationality:28,dob:19990131,rating:80,potential:81},{id:2,club:428,name:"Memphis Depay",role:9,nationality:28,dob:19940213,rating:75,potential:81}]});
  const players=Object.values(pack.squads).flat();
  expect(players).toHaveLength(2);
  expect(players[0]).toMatchObject({rating:80,potential:81,role:"GOL",nationality:"Brasil"});
  expect(players[1]).toMatchObject({rating:75,potential:81,role:"CA"});
 });
 it("rejects a missing world catalog",()=>expect(()=>parseOfficialWorldCatalog({})).toThrow());
});
