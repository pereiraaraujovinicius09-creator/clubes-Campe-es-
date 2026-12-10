import {it,expect} from "vitest";
import {writeFileSync} from "node:fs";
import {createCareer} from "./career";
it("generates a guest career for the real bundled-app browser smoke test",()=>{const c=createCareer("Teste de interface","corinthians");expect(c.squad.length).toBeGreaterThan(10);if(process.env.CCW_BROWSER_FIXTURE)writeFileSync(process.env.CCW_BROWSER_FIXTURE,JSON.stringify(c));});
