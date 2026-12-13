// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {describe,it,expect,afterEach} from "vitest";
import {NexusDepartment,NexusStat} from "./nexus-department";
import {GameSettingsPanel} from "../home/game-settings-panel";
import {readGameSettings} from "@/lib/presentation/game-settings";
afterEach(()=>{cleanup();localStorage.clear();});
describe("Aether department interfaces",()=>{
 it("retains interactive department navigation and independent content",()=>{let clicked=false;const {container}=render(<NexusDepartment label="MERCADO" navigation={<nav><button onClick={()=>clicked=true}>Buscar</button></nav>}><NexusStat label="Negociações" value={3}/></NexusDepartment>);fireEvent.click(screen.getByRole("button",{name:"Buscar"}));expect(clicked).toBe(true);expect(container.querySelector(".ae-department-content .ae-stat")?.textContent).toContain("Negociações3");});
 it("updates the real saved FPS preference from the updated settings",()=>{render(<GameSettingsPanel/>);fireEvent.click(screen.getByRole("button",{name:"120",exact:true}));expect(readGameSettings().fps).toBe(120);expect(screen.getByRole("button",{name:"120",exact:true}).getAttribute("aria-pressed")).toBe("true");});
});
