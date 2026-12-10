// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup,within} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("./onboarding",()=>({Crest:()=> <span>Escudo</span>}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("./academy-tab",()=>({AcademyTab:()=>null}));
import {createCareer,matchEleven,type CareerV2} from "@/lib/game/career";
import {TacticsTab} from "./tactics-tab";
import {TrainingTab} from "./training-tab";
afterEach(cleanup);
describe("Compact tactics and training",()=>{
 it("saves a formation with its matching lineup and instructions on individual tab",()=>{const c=createCareer("Teste","corinthians"),update=vi.fn();render(<TacticsTab career={c} update={update}/>);fireEvent.click(screen.getByRole("button",{name:"3-5-2",exact:true}));fireEvent.click(screen.getByRole("button",{name:"Individual",exact:true}));const select=screen.getByRole("combobox",{name:"Selecionar titular"}) as HTMLSelectElement;const target=select.options[0].value;fireEvent.change(screen.getByRole("combobox",{name:"Finalização"}),{target:{value:"alta"}});fireEvent.click(screen.getByRole("button",{name:"Aplicar táticas"}));const n=update.mock.calls[0][0] as CareerV2;expect(n.formation).toBe("3-5-2");expect(n.teamTactics?.formation).toBe("3-5-2");expect(n.teamTactics?.playerInstructions[target]?.shootFrequency).toBe("alta");expect(Object.keys(n.lineupPositions??{})).toHaveLength(11);expect(matchEleven(n).map(p=>p.id)).toContain(target);});
 it("preserves manual starters when changing only tactical settings",()=>{const c=createCareer("Teste","corinthians"),xi=matchEleven(c);c.lineupIds=xi.map(p=>p.id);const update=vi.fn();render(<TacticsTab career={c} update={update}/>);fireEvent.click(screen.getByRole("button",{name:"Ofensiva",exact:true}));fireEvent.click(screen.getByRole("button",{name:"Aplicar táticas"}));expect(update.mock.calls[0][0].lineupIds).toEqual(c.lineupIds);expect(update.mock.calls[0][0].teamTactics.mentality).toBe("ofensiva");});
 it("limits focused training to five and saves load from the evolution tab",()=>{const c=createCareer("Teste","corinthians"),update=vi.fn();render(<TrainingTab career={c} update={update}/>);const choices=screen.getAllByRole("button",{name:/Treino focado:/});choices.slice(0,5).forEach(b=>fireEvent.click(b));expect((choices[5] as HTMLButtonElement).disabled).toBe(true);fireEvent.click(screen.getByRole("button",{name:"Intensiva",exact:true}));fireEvent.click(screen.getByRole("button",{name:"Evolução",exact:true}));expect(screen.getByText("MINUTOS EM JOGOS")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Salvar treino"}));expect(update.mock.calls[0][0].trainingFocus).toHaveLength(5);expect(update.mock.calls[0][0].trainingIntensity).toBe("high");});
});
