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
