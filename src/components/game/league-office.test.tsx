// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {useState} from "react";
import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("./onboarding",()=>({Crest:()=> <span>Escudo</span>}));
import {LeagueOffice} from "./league-office";
import {createCareer,ensureFields,type CareerV2} from "@/lib/game/career";
import {initialFormat} from "@/lib/game/matchday-formats";
afterEach(cleanup);
describe("Mobile competition office",()=>{
 it("shows individual groups and reveals the saved draw without modifying fixtures",()=>{
 const c=ensureFields(createCareer("Teste","corinthians"));
 const comp={id:"lib",name:"Libertadores",type:"international" as const,teamIds:[c.clubId,...Array.from({length:31},(_,i)=>"club"+i)],raw:{}};
 const rows=initialFormat(comp,comp.teamIds,"2027","2027-01-01")!;
 const next={...c,fixtures:[],seasonState:{...c.seasonState!,cup:[],competitionMeta:[comp],divisions:{},competitionFixtures:{lib:rows}}} as CareerV2;
 const snapshot=JSON.stringify(next);render(<LeagueOffice career={next}/>);
 expect(screen.getByRole("combobox",{name:"Fase / grupo"})).toBeTruthy();
 expect(screen.getByRole("table",{name:"Classificação"}).querySelectorAll('[role="row"]').length).toBe(5);
 fireEvent.click(screen.getByRole("button",{name:"Sorteio",exact:true}));expect(screen.getByText("Bolas preparadas")).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Revelar próximo"}));expect(screen.getByText("1/32")).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Revelar todos"}));expect(screen.getByText("32/32")).toBeTruthy();
 expect(JSON.stringify(next)).toBe(snapshot);
 });
 it("locks the revealed draw in the career and does not restart after reopening",()=>{
 const c=ensureFields(createCareer("Teste","corinthians"));
 const comp={id:"lib",name:"Libertadores",type:"international" as const,teamIds:[c.clubId,...Array.from({length:31},(_,i)=>"club"+i)],raw:{}};
 const rows=initialFormat(comp,comp.teamIds,"2027","2027-01-01")!;
 const next={...c,fixtures:[],seasonState:{...c.seasonState!,cup:[],competitionMeta:[comp],divisions:{},competitionFixtures:{lib:rows}}} as CareerV2;
 let saved=next;
 function Harness(){const [state,setState]=useState(saved);return <LeagueOffice career={state} update={v=>{saved=v;setState(v);}}/>;}
 const first=render(<Harness/>);fireEvent.click(screen.getByRole("button",{name:"Sorteio",exact:true}));fireEvent.click(screen.getByRole("button",{name:"Revelar todos"}));
 expect(screen.getByText(/Sorteio concluído/)).toBeTruthy();expect(Object.values(saved.drawReveal??{})).toEqual([32]);first.unmount();
 saved=JSON.parse(JSON.stringify(saved));render(<Harness/>);fireEvent.click(screen.getByRole("button",{name:"Sorteio",exact:true}));
 expect(screen.getByText("32/32")).toBeTruthy();expect(screen.queryByRole("button",{name:"Rever"})).toBeNull();
 expect(saved.seasonState?.competitionFixtures?.lib).toEqual(rows);
 });
});
