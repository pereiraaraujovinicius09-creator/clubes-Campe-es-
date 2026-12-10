// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("./bux-shop",()=>({BuxShop:()=> <div>Itens Bux</div>}));
vi.mock("./onboarding",()=>({Crest:()=> <span>Escudo</span>}));
import {createCareer} from "@/lib/game/career";
import {ClubTab} from "./club-tab";
afterEach(cleanup);
describe("Mobile club office",()=>{
 it("opens the board and navigates to financial subviews without losing data",()=>{const c=createCareer("Teste","corinthians");render(<ClubTab career={c} update={vi.fn()}/>);expect(screen.getByText("Gestão do clube")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Finanças",exact:true}));expect(screen.getByText("Posição financeira")).toBeTruthy();fireEvent.click(screen.getByRole("tab",{name:"Orçamento"}));expect(screen.getByText("Folha salarial")).toBeTruthy();fireEvent.click(screen.getByRole("tab",{name:"Extrato"}));expect(screen.getByText("Demonstrativo mensal")).toBeTruthy();});
 it("keeps debt negotiation, sponsor contracts and stadium controls accessible",()=>{const c=createCareer("Teste","corinthians");render(<ClubTab career={c} update={vi.fn()}/>);fireEvent.click(screen.getByRole("navigation",{name:"Setores do clube"}).querySelectorAll("button")[2]);fireEvent.click(screen.getByRole("tab",{name:"Renegociar"}));expect(screen.getByText("Mesa de negociação")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:/Patrocínios/}));expect(screen.getByRole("tab",{name:"Contratos ativos"})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Estádio",exact:true}));expect(screen.getByText("Preço do ingresso")).toBeTruthy();fireEvent.click(screen.getByRole("tab",{name:"Infraestrutura"}));expect(screen.getByText("Plano de expansão")).toBeTruthy();});
 it("only exposes fictitious capital in sandbox careers",()=>{const c=createCareer("Teste","corinthians");const {rerender}=render(<ClubTab career={c} update={vi.fn()} initialSub="financas"/>);expect(screen.queryByRole("tab",{name:"Aportes"})).toBeNull();rerender(<ClubTab career={{...c,financeMode:"sandbox"}} update={vi.fn()} initialSub="financas"/>);expect(screen.getByRole("tab",{name:"Aportes"})).toBeTruthy();});
});
