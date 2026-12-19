// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup,within} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("./onboarding",()=>({Crest:()=> <span>Escudo</span>}));
vi.mock("./academy-tab",()=>({AcademyTab:()=> <div>Academia</div>}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
import {createCareer,matchEleven,eligiblePlayers} from "@/lib/game/career";
import {formationPoints,resetLineup,lineupCoordinates,substituteLineup,swapLineup,moveLineup} from "@/lib/game/lineup-office";
import {SquadOffice} from "./squad-office";
import {StaffTab} from "./staff-tab";
afterEach(cleanup);
describe("Mobile football office",()=>{
 it("renders a player roster and opens attributes, contract and formation",()=>{const c=createCareer("Teste","corinthians");render(<SquadOffice career={c} update={vi.fn()}/>);expect(screen.getByRole("textbox",{name:"Buscar jogador"})).toBeTruthy();fireEvent.click(screen.getByRole("tab",{name:"Atributos"}));expect(screen.getByText("Velocidade")).toBeTruthy();fireEvent.click(screen.getByRole("tab",{name:"Contrato"}));expect(screen.getByText("VALOR DE MERCADO")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Escalação"}));expect(screen.getByRole("button",{name:"Melhor XI"})).toBeTruthy();});
 it("opens the lineup directly from a shortcut and changes formation",()=>{const c=createCareer("Teste","corinthians"),update=vi.fn();render(<SquadOffice career={c} update={update} initialView="escalacao"/>);const form=screen.getByRole("combobox",{name:"Formação do elenco"}) as HTMLSelectElement;expect(form.options.length).toBe(15);expect(Array.from(form.options).some(o=>o.value==="4-2-2-2")).toBe(false);fireEvent.change(form,{target:{value:"4-1-2-1-2"}});expect(update.mock.calls[0]![0].formation).toBe("4-1-2-1-2");});
 it("generates eleven distinct positions for every formation and saves swaps",()=>{let c=createCareer("Teste","corinthians");for(const f of ["4-3-3","4-4-2","3-5-2","5-3-2"] as const){c=resetLineup(c,f);expect(new Set(formationPoints(f).map(p=>JSON.stringify(p))).size).toBe(11);const xi=matchEleven(c);expect(xi).toHaveLength(11);const [a,b]=xi;if(!a||!b)throw Error("Missing lineup");const coords=lineupCoordinates(c);const changed=swapLineup(c,a.id,b.id);expect(changed.lineupPositions?.[a.id]).toEqual(coords[b.id]);}});
 it("cancels empty-field drops and swaps only fixed formation slots",()=>{
 const c=resetLineup(createCareer("Teste","corinthians")),xi=matchEleven(c),a=xi[0]!,b=xi[1]!;
 expect(moveLineup(c,a.id,{x:99,y:99})).toBe(c);
 const moved=moveLineup(c,a.id,lineupCoordinates(c)[b.id]!);expect(moved.lineupIds?.[0]).toBe(b.id);expect(moved.lineupPositions?.[a.id]).toEqual(lineupCoordinates(c)[b.id]);
 });
 it("preserves the slot position on substitution and rejects an injured reserve",()=>{const c=resetLineup(createCareer("Teste","corinthians"));const xi=matchEleven(c),a=xi[0]!,b=eligiblePlayers(c).find(p=>!xi.some(x=>x.id===p.id))!;const n=substituteLineup(c,a.id,b.id);expect(n.lineupIds).toContain(b.id);expect(n.lineupPositions?.[b.id]).toEqual(c.lineupPositions?.[a.id]);const injured={...c,squad:c.squad.map(p=>p.id===b.id?{...p,injured:true}:p)};expect(substituteLineup(injured,a.id,b.id)).toBe(injured);});
 it("navigates commission overview, professionals and impact",()=>{const c=createCareer("Teste","corinthians");render(<StaffTab career={c} update={vi.fn()}/>);expect(screen.getByText("Relatório do auxiliar")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Profissionais"}));expect(screen.getByText("SALÁRIO / MÊS")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Impacto"}));expect(screen.getByText("Recuperação física")).toBeTruthy();});
});
