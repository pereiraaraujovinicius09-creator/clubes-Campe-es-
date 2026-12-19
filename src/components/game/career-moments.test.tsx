// @vitest-environment jsdom
import {render,screen,fireEvent,cleanup} from "@testing-library/react";
import {afterEach,describe,it,expect,vi} from "vitest";
vi.mock("./onboarding",()=>({Crest:()=>null}));
import {createCareer} from "@/lib/game/career";
import {SceneActor} from "./career-cinematic";
import {welcomeProfile} from "@/lib/game/supporter-welcome";
import {CareerCinematic,SportCinematic} from "./career-cinematic";
import {clubById} from "@/lib/game/clubs";
import {MomentScene,pressQuestions} from "./career-moments";
import type {CareerMoment} from "@/lib/game/career-moments";
afterEach(cleanup);
const event:CareerMoment={id:"intro",kind:"intro",date:"2026-01-05",title:"Apresentação",detail:"Primeira coletiva"};
describe("Personalized animated career scenes",()=>{
 it("uses the actual saved hair, hair color, beard, outfit and skin for every profile",()=>{
  const {container,rerender}=render(<svg><SceneActor x={100} y={200} profile={{hair:3,hairColor:3,skin:4,beard:2,outfit:3}}/></svg>);
  const actor=()=>container.querySelector("[data-character=manager]")!;
  expect(actor().getAttribute("data-hair")).toBe("3");expect(actor().getAttribute("data-hair-color")).toBe("#d0af70");expect(actor().getAttribute("data-skin")).toBe("#70462f");expect(actor().getAttribute("data-beard")).toBe("2");expect(actor().getAttribute("data-outfit")).toBe("#9b3e40");
  rerender(<svg><SceneActor x={100} y={200} profile={{hair:4,hairColor:0,outfit:1}}/></svg>);expect(actor().getAttribute("data-hair")).toBe("4");expect(actor().getAttribute("data-outfit")).toBe("#e5e2db");
 });
 it("shows six distinct intro questions, responds and records the interview",()=>{
  const career=createCareer("Técnico","corinthians");career.managerProfile={skin:3,hair:4,hairColor:2,beard:1,outfit:2,age:35,nationality:"Brasil",style:"equilibrado"};
  const done=vi.fn(),qs=pressQuestions(career,event);expect(qs).toHaveLength(6);
  const {container}=render(<MomentScene career={career} event={event} onDone={done}/>);
  expect(container.querySelector("[data-character=manager]")?.getAttribute("data-hair")).toBe("4");
  fireEvent.click(screen.getByRole("button",{name:"IR PARA COLETIVA"}));
  for(const question of qs){expect(screen.getByText(question.question)).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:question.answers[0]!}));expect(container.querySelector(".cc-actor-mouth")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:/PRÓXIMA PERGUNTA|CONCLUIR ENTREVISTA/}));}
  fireEvent.click(screen.getByRole("button",{name:"ENCERRAR COLETIVA"}));expect(done.mock.calls[0]?.[0]).toContain(qs[5]!.answers[0]);expect(done.mock.calls[0]?.[0]).toContain(qs[0]!.question);
 });
 it("uses strong support and current mood rather than treating every club equally",()=>{const cor=clubById("corinthians"),small=clubById("mirassol");expect(welcomeProfile(cor).level).toBe("strong");expect(welcomeProfile(small).level).toBe("normal");expect(welcomeProfile(cor,{fans:25,past:[]}).level).toBe("normal");expect(welcomeProfile(small,{fans:90,past:[]}).level).toBe("strong");const c=createCareer("T","corinthians");const {container}=render(<CareerCinematic career={c} scene="arrival"/>);expect(container.querySelector("[data-welcome=strong]")).toBeTruthy();expect(container.querySelector(".cc-welcome-effects")).toBeTruthy();expect(container.querySelectorAll("[data-character=fan]").length).toBe(42);});
 it("greets a fictional supporter leader with the saved manager appearance",()=>{const c=createCareer("T","corinthians");const {container}=render(<CareerCinematic career={c} scene="arrival" stage={2}/>);expect(container.querySelector("[data-supporter-meeting=true]")).toBeTruthy();expect(container.querySelector("[data-character=supporter-leader]")).toBeTruthy();expect(container.querySelector(".cc-supporter-handshake")).toBeTruthy();});
 it("renders the remaining animated football moments",()=>{const c=createCareer("T","corinthians");const {container,rerender}=render(<SportCinematic career={c} scene="signing" player="Reforço"/>);expect(container.querySelector(".cc-jersey-reveal")).toBeTruthy();rerender(<SportCinematic career={c} scene="champion" competition="Copa"/>);expect(container.querySelector(".cc-trophy-lift")).toBeTruthy();rerender(<SportCinematic career={c} scene="entrance" opponent="flamengo"/>);expect(container.querySelectorAll(".cc-team-entrance")).toHaveLength(5);rerender(<SportCinematic career={c} scene="award" player="Vencedor" awardKind="ball"/>);expect(container.querySelector("[data-scene=award]")).toBeTruthy();});
 it("retains skipping and changes questions by event",()=>{const c=createCareer("T","corinthians"),done=vi.fn();expect(pressQuestions(c,{...event,kind:"signing",player:"Atleta"}).some(x=>x.question.includes("Atleta"))).toBe(true);render(<MomentScene career={c} event={event} onDone={done}/>);fireEvent.click(screen.getByRole("button",{name:"PULAR CENA"}));expect(done).toHaveBeenCalledTimes(1);});
});

it("presents four awards in order and preserves the completion callback",()=>{const c=createCareer("T","corinthians"),done=vi.fn();render(<MomentScene career={c} event={{...event,kind:"awards",awards:{year:c.season,scope:"Simulação",team:[],matches:0}}} onDone={done}/>);for(const title of ["BOLA DE OURO","CHUTEIRA DE OURO","GOLEIRO DO ANO"]){expect(screen.getByRole("heading",{name:title})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"PRÓXIMO PRÊMIO"}));}expect(screen.getByRole("heading",{name:"TIME DO ANO"})).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"ENCERRAR CERIMÔNIA"}));expect(done).toHaveBeenCalledOnce();});
