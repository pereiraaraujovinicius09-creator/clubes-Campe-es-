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
 fireEvent.click(screen.getByRole("button",{name:/Libertadores/}));fireEvent.click(screen.getByRole("button",{name:/Tabela/}));
 expect(screen.getByRole("combobox",{name:"Fase / grupo"})).toBeTruthy();
 expect(screen.getByRole("table",{name:"Classificação"}).querySelectorAll('[role="row"]').length).toBe(5);
 fireEvent.click(screen.getByRole("button",{name:"Voltar à competição"}));fireEvent.click(screen.getByRole("button",{name:/Sorteio/}));expect(screen.getByText("Bolas preparadas")).toBeTruthy();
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
 const first=render(<Harness/>);fireEvent.click(screen.getByRole("button",{name:/Libertadores/}));fireEvent.click(screen.getByRole("button",{name:/Sorteio/}));fireEvent.click(screen.getByRole("button",{name:"Revelar todos"}));
 expect(screen.getByText(/Sorteio concluído/)).toBeTruthy();expect(Object.values(saved.drawReveal??{})).toEqual([32]);first.unmount();
 saved=JSON.parse(JSON.stringify(saved));render(<Harness/>);fireEvent.click(screen.getByRole("button",{name:/Libertadores/}));fireEvent.click(screen.getByRole("button",{name:/Sorteio/}));
 expect(screen.getByText("32/32")).toBeTruthy();expect(screen.queryByRole("button",{name:"Rever"})).toBeNull();
 expect(saved.seasonState?.competitionFixtures?.lib).toEqual(rows);
 });
});

it("opens a dedicated full-screen knockout page and returns to the same competition",()=>{
 const c=ensureFields(createCareer("Teste","corinthians"));
 const comp={id:"testcup",name:"Copa Teste",type:"cup" as const,teamIds:[c.clubId,"opponent"],raw:{}};
 const rows=[{id:"test-final",competition:"cup",competitionId:"testcup",competitionName:"Copa Teste",formatPhase:"Final",round:1,date:"2027-05-02",home:c.clubId,away:"opponent"}] as any[];
 const next={...c,fixtures:[],seasonState:{...c.seasonState!,cup:[],competitionMeta:[comp],divisions:{},competitionFixtures:{testcup:rows}}} as CareerV2;
 const {container}=render(<LeagueOffice career={next}/>);fireEvent.click(screen.getByRole("button",{name:/Copa Teste/}));fireEvent.click(screen.getByRole("button",{name:/Chaveamento/}));
 const page=screen.getByRole("dialog",{name:"Chaveamento"});expect(page.parentElement).toBe(document.body);expect(page.querySelector(".cc-bracket-full")).toBeTruthy();expect(page.querySelector(".cc-comp-functions")).toBeNull();expect(container.querySelector(".cc-bracket-full")).toBeNull();
 fireEvent.click(screen.getByRole("button",{name:"Voltar à competição"}));expect(screen.getByRole("dialog",{name:"Copa Teste"})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Voltar às competições"}));expect(screen.queryByRole("dialog")).toBeNull();
});
