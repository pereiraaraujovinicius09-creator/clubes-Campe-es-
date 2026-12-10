// @vitest-environment jsdom
import {render,screen,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect} from "vitest";
import {ProgressLoading} from "./progress-loading";
afterEach(cleanup);
describe("Nova Era loading",()=>{
 it("does not invent numerical progress when no measurement is supplied",()=>{render(<ProgressLoading/>);const p=screen.getByRole("progressbar");expect(p.hasAttribute("aria-valuenow")).toBe(false);expect(screen.queryByText(/94%/)).toBeNull();});
 it("reports completed stages and clamps supplied progress",()=>{render(<ProgressLoading progress={75} stage="Salvando a carreira"/>);expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("75");expect(screen.getByText("75%")).toBeTruthy();});
});
