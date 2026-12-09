// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
import {TacticalEditor} from "./tactical-editor";
import {PlayerCard} from "./player-card";
afterEach(cleanup);
const a={id:"a",name:"Atleta A",pos:"DEF",rating:80};
const b={id:"b",name:"Atleta B",pos:"MEI",rating:78};
const r={id:"r",name:"Reserva C",pos:"ATA",rating:75};
describe("World Pro tactical controls",()=>{
 it("swaps two selected starters without moving the field on tap",()=>{
  const swap=vi.fn(),move=vi.fn();render(<TacticalEditor players={[a,b]} onSwap={swap} onMove={move}/>);
  fireEvent.click(screen.getByRole("button",{name:"Atleta A · DEF"}));fireEvent.click(screen.getByRole("button",{name:"Atleta B · MEI"}));
  expect(swap).toHaveBeenCalledWith("a","b");expect(move).not.toHaveBeenCalled();
 });
 it("substitutes a selected starter with a selected reserve",()=>{
  const sub=vi.fn();render(<TacticalEditor players={[a,b]} bench={[r]} onSubstitute={sub}/>);
  fireEvent.click(screen.getByRole("button",{name:"Atleta A · DEF"}));fireEvent.click(screen.getByRole("button",{name:/Reserva C/}));expect(sub).toHaveBeenCalledWith("a","r");
 });
 it("opens the selected player's own card",()=>{
  const open=vi.fn();render(<PlayerCard player={{...a,energy:72,potential:90}} starter onClick={open}/>);
  fireEvent.click(screen.getByRole("button",{name:"Atleta A · 80 GER"}));expect(open).toHaveBeenCalledTimes(1);expect(screen.getByText(/72% energia/)).toBeTruthy();
 });
});
