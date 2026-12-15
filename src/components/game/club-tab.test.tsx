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
 it("keeps debt negotiation, sponsor contracts and stadium controls accessible",()=>{const c=createCareer("Teste","corinthians");render(<ClubTab career={c} update={vi.fn()}/>);fireEvent.click(screen.getByRole("button",{name:"Dívidas",exact:true}));fireEvent.click(screen.getByRole("tab",{name:"Renegociar"}));expect(screen.getByText("Mesa de negociação")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:/Patrocínios/}));expect(screen.getByRole("tab",{name:"Contratos ativos"})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Estádio",exact:true}));expect(screen.getByText("Preço do ingresso")).toBeTruthy();fireEvent.click(screen.getByRole("tab",{name:"Infraestrutura"}));expect(screen.getByText("Plano de expansão")).toBeTruthy();});
 it("opens the press centre and filters current career events",()=>{
 const c=createCareer("Teste","corinthians");
 c.fixtures=[{round:1,date:c.date,home:c.clubId,away:"flamengo",hg:2,ag:1,competition:"league",competitionName:"Brasileirão"}];
 render(<ClubTab career={c} update={vi.fn()} initialSub="noticias"/>);
 expect(screen.getByText("Central de imprensa")).toBeTruthy();
 fireEvent.click(screen.getByRole("button",{name:"Resultados",exact:true}));
 expect(screen.getByRole("heading",{name:/Corinthians vence Flamengo/})).toBeTruthy();
 });
 it("displays ticket prices in reais and opens the stadium directly",()=>{const c=createCareer("Teste","corinthians"),update=vi.fn();render(<ClubTab career={c} update={update} initialSub="estadio"/>);expect(screen.getByText("R$ 60")).toBeTruthy();expect(screen.getByText("Próximo jogo em casa")).toBeTruthy();fireEvent.click(screen.getByRole("tab",{name:"Receitas"}));expect(screen.getByText("Receita de ingressos registrada")).toBeTruthy();});
 it("only exposes fictitious capital in sandbox careers",()=>{const c=createCareer("Teste","corinthians");const {rerender}=render(<ClubTab career={c} update={vi.fn()} initialSub="financas"/>);expect(screen.queryByRole("tab",{name:"Aportes"})).toBeNull();rerender(<ClubTab career={{...c,financeMode:"sandbox"}} update={vi.fn()} initialSub="financas"/>);expect(screen.getByRole("tab",{name:"Aportes"})).toBeTruthy();});
});

it("opens news as a two-pane reader and selects an article without changing the career",()=>{const c=createCareer("Teste","corinthians");c.news=[{id:"test-one",date:c.date,kind:"info",title:"Comunicado de teste",body:"Primeira matéria"},{id:"test-two",date:c.date,kind:"info",title:"Segundo comunicado",body:"Segunda matéria"}];const original=JSON.stringify(c);render(<ClubTab career={c} update={vi.fn()} initialSub="noticias"/>);fireEvent.click(screen.getByRole("button",{name:"Ler notícia: Segundo comunicado"}));expect(screen.getByText("Segunda matéria")).toBeTruthy();expect(JSON.stringify(c)).toBe(original);});

it("separates shirt sponsors, stadium naming and CT naming offers",()=>{const c=createCareer("Teste","corinthians");c.sponsors=[];c.sponsorOffers=[{id:"shirt",company:"Marca Camisa",slot:"Máster",weekly:10000,weeks:52,expires:"2099-01-01"},{id:"arena",company:"Marca Arena",slot:"Naming rights",weekly:20000,weeks:52,expires:"2099-01-01"},{id:"ct",company:"Marca CT",slot:"CT naming rights",weekly:30000,weeks:52,expires:"2099-01-01"}];const {container}=render(<ClubTab career={c} update={vi.fn()} initialSub="patrocinio"/>);expect(container.querySelector('[data-commercial-area="patrocinio"]')).toBeTruthy();expect(screen.getByRole("button",{name:/Marca Camisa/})).toBeTruthy();expect(screen.queryByRole("button",{name:/Marca Arena/})).toBeNull();fireEvent.click(screen.getByRole("button",{name:/Naming estádio/}));expect(screen.getByRole("button",{name:/Marca Arena/})).toBeTruthy();expect(screen.queryByRole("button",{name:/Marca CT/})).toBeNull();fireEvent.click(screen.getByRole("button",{name:/Naming CT/}));expect(screen.getByRole("button",{name:/Marca CT/})).toBeTruthy();expect(screen.queryByRole("button",{name:/Marca Camisa/})).toBeNull();});
