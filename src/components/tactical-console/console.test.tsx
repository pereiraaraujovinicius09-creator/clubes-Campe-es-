import {render,screen,fireEvent} from "@testing-library/react";
import {it,expect,vi} from "vitest";
import {createCareer,matchEleven} from "@/lib/game/career";
import {careerClub} from "@/lib/game/seasons";
import {Shell,Meter} from "./primitives";
import {Hub,Tactics,Squad,Market,Finance,Competitions} from "./screens";
import {matchInput} from "./career-console";
it("renders actual career data and routes the new navigation",()=>{const c=createCareer("Teste","corinthians"),go=vi.fn(),advance=vi.fn(),match=vi.fn();render(<Shell club={careerClub(c,c.clubId)} manager={c.manager} date={c.date} page="hub" onPage={go} onBack={()=>{}}><Hub c={c} busy={false} onPage={go} onAdvance={advance} onMatch={match}/></Shell>);expect(screen.getByRole("heading",{name:"Próximo confronto"})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Tática",exact:true}));expect(go).toHaveBeenCalledWith("tactics");fireEvent.click(screen.getByRole("button",{name:"Avançar dia"}));expect(advance).toHaveBeenCalledOnce();});
it("connects formation changes to the lineup engine",()=>{const c=createCareer("Teste","corinthians"),update=vi.fn();render(<Tactics c={c} busy={false} update={update}/>);fireEvent.change(screen.getByRole("combobox",{name:"Formação"}),{target:{value:"4-4-2"}});expect(update.mock.calls[0]?.[0].formation).toBe("4-4-2");expect(update.mock.calls[0]?.[0].lineupIds).toHaveLength(11);});
it("loads fixture squads using the existing engine",()=>{const c=createCareer("Teste","corinthians"),live=matchInput(c,"test");expect(live).toBeTruthy();expect(live?.input.homeSquad?.length).toBeGreaterThanOrEqual(11);expect(live?.input.awaySquad?.length).toBeGreaterThanOrEqual(11);expect(live?.storageKey).toContain("test");});
it("renders bounded meter values",()=>{render(<Meter value={130} label="Energia"/>);expect(screen.getByRole("meter").getAttribute("aria-valuenow")).toBe("100");});

import {Training,Academy,Locker} from "./office-football";import {Directory} from "./directory";
it("opens all new department destinations",()=>{const c=createCareer("Teste","corinthians"),go=vi.fn();render(<Directory c={c} onPage={go}/>);fireEvent.click(screen.getByRole("button",{name:/Categorias de base/}));expect(go).toHaveBeenCalledWith("academy");fireEvent.click(screen.getByRole("button",{name:/Seleções/}));expect(go).toHaveBeenCalledWith("national");});
it("saves training intensity through the new controls",()=>{const c=createCareer("Teste","corinthians"),update=vi.fn();render(<Training c={c} busy={false} update={update} notify={vi.fn()}/>);fireEvent.change(screen.getByLabelText("Intensidade"),{target:{value:"recovery"}});fireEvent.click(screen.getByRole("button",{name:"Salvar plano"}));expect(update.mock.calls[0]?.[0].trainingIntensity).toBe("recovery");});
