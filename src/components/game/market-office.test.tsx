// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("./onboarding",()=>({Crest:()=> <span>Escudo</span>}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("@/lib/platform-services",()=>({confirmAction:async()=>true}));
import {createCareer,ensureFields} from "@/lib/game/career";
import {watchPlayer,removeWatch,listForSale,removeSale,marketPage} from "@/lib/game/market-office";
import {WorldMarket} from "./world-market";
afterEach(cleanup);
describe("Mobile transfer centre",()=>{
 it("opens central, search and the proposal wizard",()=>{const c=ensureFields(createCareer("Teste","corinthians"));render(<WorldMarket career={c} update={vi.fn()}/>);expect(screen.getByText("Mesa de operações")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Buscar",exact:true}));expect(screen.getByRole("textbox",{name:"Buscar jogador no mercado"})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Fazer proposta"}));expect(screen.getByText("Condições com o clube")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:/Avançar para contrato/}));expect(screen.getByRole("textbox",{name:"Salário mensal (R$)"})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:/Revisar acordo/}));expect(screen.getByText("Revisão do acordo")).toBeTruthy();});
 it("persists shortlist and sales lists without modifying the original squad",()=>{const c=ensureFields(createCareer("Teste","corinthians")),p=c.market.find(p=>p.clubId!==c.clubId)!,own=c.squad[0];const observed=watchPlayer(c,p.id,"alta");expect(observed.marketWatchlist?.[0].priority).toBe("alta");expect(removeWatch(observed,p.id).marketWatchlist).toHaveLength(0);const listed=listForSale(observed,own.id,1000000);expect(listed.error).toBeUndefined();expect(listed.career.marketSaleList?.[0].asking).toBe(1000000);expect(listed.career.squad).toEqual(c.squad);expect(removeSale(listed.career,own.id).marketSaleList).toHaveLength(0);expect(listForSale(c,own.id,NaN).error).toBeTruthy();expect(ensureFields(JSON.parse(JSON.stringify(listed.career))).marketWatchlist).toEqual(observed.marketWatchlist);});
 it("paginates market results instead of rendering every player",()=>{const c=createCareer("Teste","corinthians");expect(marketPage(c.market,0)).toEqual(c.market.slice(0,30));expect(marketPage(c.market,1)).toEqual(c.market.slice(30,60));});
});
