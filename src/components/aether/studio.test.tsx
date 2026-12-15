// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
import {StudioLauncher} from "./studio-launcher";
import {StudioMarket} from "./studio-departments";
import {StudioLibrary} from "./studio-library";
import {StudioRoster} from "./studio-roster";
afterEach(cleanup);
describe("Aether Studio original interfaces",()=>{
 it("opens the real saved career through its callback",()=>{const open=vi.fn();render(<StudioLauncher slots={[{id:"s1",clubName:"Corinthians",manager:"Teste",season:2027}]} activeId="s1" onOpen={open} onCreate={()=>{}} onSettings={()=>{}} onChallenges={()=>{}}/>);fireEvent.click(screen.getByRole("button",{name:/01 Corinthians/}));expect(open).toHaveBeenCalledWith("s1");});
 it("navigates to the existing market search",()=>{const open=vi.fn();render(<StudioMarket budget="R$ 10" salary="R$ 1" searchCount={10} deals={0} watch={0} sales={0} contracts={20} history={0} targets={[]} onOpen={open}/>);fireEvent.click(screen.getByRole("button",{name:/Encontrar reforços/}));expect(open).toHaveBeenCalledWith("buscar");});
 it("keeps library rename and removal as explicit callbacks",()=>{const rename=vi.fn(),remove=vi.fn();render(<StudioLibrary connected={false} slots={[{id:"s",clubName:"Corinthians",manager:"Teste",season:2027,division:"A",cash:"R$ 1",open:()=>{},rename,remove}]} onBack={()=>{}} onCreate={()=>{}}/>);fireEvent.click(screen.getByRole("button",{name:"Renomear carreira"}));expect(rename).toHaveBeenCalledTimes(1);expect(remove).not.toHaveBeenCalled();});
 it("routes roster selection without changing the player data",()=>{const select=vi.fn(),player={id:"p",name:"Atleta",position:"MEI",age:23,status:"Titular",rating:80,energy:85};render(<StudioRoster query="" onQuery={()=>{}} filter="all" onFilter={()=>{}} sort="pos" onSort={()=>{}} players={[player]} onSelect={select} detail="perfil" onDetail={()=>{}}/>);fireEvent.click(screen.getByRole("button",{name:/Atleta/}));expect(select).toHaveBeenCalledWith("p");expect(player.energy).toBe(85);});
});

import {StudioHub} from "./studio-hub";
import {createCareer,nextFixture} from "@/lib/game/career";
it("connects new matchday central controls to the existing career callbacks",()=>{const career=createCareer("Teste","corinthians"),open=vi.fn(),primary=vi.fn(),secondary=vi.fn(),task=vi.fn(),fixture=nextFixture(career);render(<StudioHub career={career} fixture={fixture} matchDay={true} days={0} energy={87} morale={76} position={2} points={12} recent={["V","E","D"]} tasks={[{title:"Revisar escalação",detail:"Atletas cansados",urgent:true,action:task}]} news="Notícias do clube" seasonDone={false} onPrimary={primary} onSecondary={secondary} onNavigate={open} upcoming={fixture?[fixture]:[]} standings={[{clubId:career.clubId,position:2,points:12}]}/>);fireEvent.click(screen.getByRole("button",{name:fixture?"Jogar partida":"Concluir jogos restantes"}));expect(primary).toHaveBeenCalledOnce();fireEvent.click(screen.getByRole("button",{name:fixture?"Simular":"+1 dia"}));expect(secondary).toHaveBeenCalledOnce();fireEvent.click(screen.getByRole("button",{name:"Abrir classificação"}));expect(open).toHaveBeenCalledWith("tabela");fireEvent.click(screen.getByRole("button",{name:/Revisar escalação/}));expect(task).toHaveBeenCalledOnce();expect(screen.getByText("87")).toBeTruthy();});

import {NationalOffice} from "@/components/game/national-office";
it("shows available national job without pretending a tournament is active",()=>{const career=createCareer("Teste","corinthians"),update=vi.fn();render(<NationalOffice career={career} update={update}/>);expect(screen.getByRole("heading",{name:"Seleções nacionais"})).toBeTruthy();expect(screen.getByRole("button",{name:"Convocação"})).toHaveProperty("disabled",true);expect(update).not.toHaveBeenCalled();});

import {consoleHubSection} from "@/lib/game/career-navigation";
it("keeps sports operations under club management",()=>{expect(consoleHubSection("operacoes")).toBe("clube");});

import {MECHANIC_GROUPS} from "@/lib/game/mechanic-directory";import {MechanicHub} from "@/components/game/mechanic-hub";
it("exposes each of the 29 retained roadmap systems exactly once",()=>{const ids=MECHANIC_GROUPS.flatMap(g=>g.items).map(m=>m.id).filter(id=>typeof id==="number");expect(ids.sort((a,b)=>Number(a)-Number(b))).toEqual(Array.from({length:29},(_,i)=>i+2));});
it("searches across all five departments and opens the actual medical subview",()=>{const open=vi.fn();render(<MechanicHub career={createCareer("Teste","corinthians")} onOpen={open}/>);fireEvent.change(screen.getByRole("textbox",{name:"Buscar função do jogo"}),{target:{value:"Departamento médico"}});fireEvent.click(screen.getByRole("button",{name:/Departamento médico/}));expect(open).toHaveBeenCalledWith({tab:"clube",detail:"medico"});});

import {CareerDashboardDepartments} from "@/components/game/career-dashboard-departments";
it("opens the national department directly on the career dashboard",()=>{const open=vi.fn();render(<CareerDashboardDepartments career={createCareer("Teste","corinthians")} onOpen={open}/>);fireEvent.click(screen.getByRole("button",{name:/Seleções nacionais/}));expect(open).toHaveBeenCalledWith({tab:"selecoes",detail:undefined});fireEvent.change(screen.getByRole("textbox",{name:"Buscar função na central"}),{target:{value:"tribunal"}});fireEvent.click(screen.getByRole("button",{name:/Dívidas e tribunal/}));expect(open).toHaveBeenLastCalledWith({tab:"clube",detail:"tribunal"});});

it("uses the primary action to create a new career when the library is empty",()=>{const create=vi.fn(),open=vi.fn();render(<StudioLauncher slots={[]} onOpen={open} onCreate={create} onSettings={()=>{}} onChallenges={()=>{}}/>);fireEvent.click(screen.getByRole("button",{name:"Começar carreira"}));expect(create).toHaveBeenCalledOnce();expect(open).not.toHaveBeenCalled();});

it("keeps opening a selected save independent of rename and deletion",()=>{const open=vi.fn(),rename=vi.fn(),remove=vi.fn();render(<StudioLibrary connected={true} slots={[{id:"slot",clubName:"Corinthians",manager:"Teste",season:2027,division:"A",cash:"R$ 100",open,rename,remove}]} onBack={()=>{}} onCreate={()=>{}}/>);fireEvent.click(screen.getByRole("button",{name:"Abrir carreira"}));expect(open).toHaveBeenCalledOnce();expect(rename).not.toHaveBeenCalled();expect(remove).not.toHaveBeenCalled();});

it("clears both roster filters from the empty state without changing the squad",()=>{const query=vi.fn(),filter=vi.fn(),select=vi.fn();render(<StudioRoster query="não existe" onQuery={query} filter="ATA" onFilter={filter} sort="pos" onSort={()=>{}} players={[]} onSelect={select} detail="perfil" onDetail={()=>{}}/>);fireEvent.click(screen.getByRole("button",{name:"Mostrar todos"}));expect(query).toHaveBeenCalledWith("");expect(filter).toHaveBeenCalledWith("all");expect(select).not.toHaveBeenCalled();});
