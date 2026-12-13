import {render,screen,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect} from "vitest";
import {AetherMark} from "./aether-brand";
import {ProgressLoading} from "./progress-loading";
afterEach(cleanup);
describe("Aether foundation",()=>{
 it("uses the original Aether mark as decorative artwork",()=>{const {container}=render(<AetherMark size={32}/>);expect(container.querySelector("svg")?.getAttribute("aria-hidden")).toBe("true");expect(container.querySelector("svg")?.getAttribute("width")).toBe("32");});
 it("uses real measured progress and context when supplied",()=>{render(<ProgressLoading title="Criando carreira" stage="Elenco" progress={35}/>);expect(screen.getByRole("progressbar",{name:"Elenco"}).getAttribute("aria-valuenow")).toBe("35");expect(screen.getByText("35%")).toBeTruthy();expect(screen.getByText("Criando carreira")).toBeTruthy();});
 it("does not fake progress for unknown tasks and supports embedded loading",()=>{const {container}=render(<ProgressLoading embedded stage="Preparando mundo"/>);expect(container.querySelector(".aether-loading-embedded")).toBeTruthy();expect(screen.getByRole("progressbar").hasAttribute("aria-valuenow")).toBe(false);expect(screen.getByText("EM CURSO")).toBeTruthy();});
});
