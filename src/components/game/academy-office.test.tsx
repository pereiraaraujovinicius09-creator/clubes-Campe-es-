// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("@/integrations/supabase/client",()=>({supabase:{}}));
vi.mock("@/lib/platform-services",()=>({confirmAction:async()=>true,handleExternalLink:()=>{}}));
import {createCareer,ensureFields} from "@/lib/game/career";
import {academy,processAcademyDay,overall} from "@/lib/game/academy";
import {AcademyTab} from "./academy-tab";
afterEach(cleanup);
const fresh=()=>ensureFields(createCareer("Teste","corinthians"));
describe("Academy office",()=>{
 it("opens overview, roster, evolution and training",()=>{const c=fresh();render(<AcademyTab career={c} update={vi.fn()}/>);expect(screen.getByText("Destaques do observatório")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Atletas",exact:true}));expect(screen.getByRole("textbox",{name:"Buscar atleta da base"})).toBeTruthy();expect(screen.getAllByText("POTENCIAL").length).toBeGreaterThan(0);fireEvent.click(screen.getByRole("button",{name:"Evolução",exact:true}));expect(screen.getByText("MINUTOS REGISTRADOS")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Treino e CT",exact:true}));expect(screen.getByText("Plano de desenvolvimento")).toBeTruthy();});
 it("exposes scouting and promotion with age eligibility",()=>{const c=fresh();render(<AcademyTab career={c} update={vi.fn()}/>);fireEvent.click(screen.getByRole("button",{name:"Olheiros",exact:true}));expect(screen.getByText("Promessas indicadas")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Promoção",exact:true}));expect(screen.getByText("Candidatos ao profissional")).toBeTruthy();expect(screen.getByRole("button",{name:"Confirmar promoção"})).toBeTruthy();});
 it("tracks minutes only after actual simulated youth matches and sessions after training",()=>{const c=fresh(),a=academy(c);const comp=a.competitions[0];comp.rows=[{clubId:c.clubId,name:"Clube",p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0},{clubId:"opponent",name:"Rival",p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0}];const y=a.players.find(y=>y.category===comp.category)??a.players[0];y.category=comp.category;y.injuredUntil=undefined;c.date="2027-01-02";processAcademyDay(c);expect(y.minutesPlayed).toBe(90);expect(y.matchesPlayed).toBe(1);c.date="2027-01-04";processAcademyDay(c);expect(y.trainingSessions).toBe(1);});
});
