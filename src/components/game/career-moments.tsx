import {useState} from "react";
import {Trophy,Mic,Star,ArrowRight,Flag,Camera} from "lucide-react";
import type {CareerV2} from "@/lib/game/career";
import type {CareerMoment} from "@/lib/game/career-moments";
import {careerClub} from "@/lib/game/seasons";
import {Crest} from "./onboarding";
import type {AwardPlayer,AnnualAwards} from "@/lib/game/annual-awards";
import "./career-moments.css";
const questions:Record<string,{question:string;answers:string[]}[]>={
 intro:[{question:"Qual é a sua principal meta neste clube?",answers:["Construir um time competitivo.","Brigar por títulos, respeitando cada adversário.","Desenvolver o elenco e trabalhar jogo a jogo."]},{question:"O que a torcida pode esperar do seu trabalho?",answers:["Dedicação e organização.","Um futebol corajoso.","Um projeto de longo prazo."]}],
 press:[{question:"Como o elenco está preparado para essa decisão?",answers:["Estamos concentrados e confiantes.","Respeitamos o adversário, mas vamos buscar o resultado.","A prioridade é manter a organização tática."]},{question:"Como lidar com a pressão?",answers:["Foco no nosso trabalho.","Cada jogador sabe sua responsabilidade.","Vamos competir até o último minuto."]}],
 signing:[{question:"O que a chegada desse reforço significa para o clube?",answers:["Ele chega para elevar o nível do elenco.","É uma contratação importante para nosso projeto.","Vamos ajudá-lo a se adaptar ao grupo."]},{question:"Qual é a expectativa para o novo jogador?",answers:["Que ele tenha liberdade para mostrar seu futebol.","Que trabalhe junto com o grupo.","Que contribua dentro e fora de campo."]}],
 sale:[{question:"Como o clube vai lidar com a saída do atleta?",answers:["Agradecemos sua contribuição.","Vamos trabalhar para repor a qualidade.","A decisão faz parte do planejamento do clube."]}],
};
export function MomentScene({career,event,onDone}:{career:CareerV2;event:CareerMoment;onDone:(answer?:string)=>void}){
 const [answers,setAnswers]=useState<string[]>([]),celebrate=event.kind==="champion"||event.kind==="advance",qs=questions[event.kind]??[],question=qs[answers.length];
 const club=careerClub(career,career.clubId);
 if(event.kind==="awards"&&event.awards)return <AwardGala career={career} awards={event.awards} done={()=>onDone()}/>;
 return <div className="cc-moment-overlay ae-moment-overlay" role="dialog" aria-modal="true" aria-label={event.title}><section className={"cc-moment "+(celebrate?"cc-moment-celebration":"cc-moment-press")}>
 {celebrate&&<div className="cc-confetti" aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} style={{left:(i*37%100)+"%",animationDelay:(i%11)*.14+"s",background:["#edc56d","#fff","#a7a7aa"][i%3]}}/>)}</div>}
 <header><small>{celebrate?"CLUBE CAMPEÃO WORLD · TEMPORADA "+career.season:"CENTRAL DE IMPRENSA · "+event.date.split("-").reverse().join("/")}</small><h2>{event.title}</h2><p>{event.detail}</p></header>
 {celebrate?<div className="cc-moment-stage">{event.kind==="champion"?<Trophy size={86}/>:<Flag size={72}/>}<Crest club={club} size={55}/><strong>{club.name}</strong><span>{event.competition}</span></div>:<><div className="cc-press-table"><div><Crest club={club} size={43}/><b>{career.manager}</b><small>TÉCNICO</small><Mic size={17}/></div>{event.kind==="signing"&&<div><Star size={40}/><b>{event.player}</b><small>NOVO REFORÇO</small><Mic size={17}/></div>}</div>{question?<div className="cc-press-question"><small><Camera size={15}/> REPÓRTER · {answers.length+1}/{qs.length}</small><h3>{question.question}</h3>{question.answers.map(a=><button key={a} onClick={()=>setAnswers([...answers,a])}>{a}</button>)}</div>:<div className="cc-press-question"><h3>Coletiva encerrada</h3>{event.kind==="signing"&&<p>{event.player}: “Estou feliz com esta oportunidade. Quero contribuir com o grupo.”</p>}<p>As declarações do técnico serão registradas nas notícias da carreira.</p></div>}</>}
 <footer><button onClick={()=>onDone(answers.length?answers.join(" "):undefined)}>{celebrate?"CONTINUAR":question?"PULAR COLETIVA":"ENCERRAR COLETIVA"} <ArrowRight size={17}/></button></footer></section></div>;
}

function AwardGala({career,awards,done}:{career:CareerV2;awards:AnnualAwards;done:()=>void}){
 const [step,setStep]=useState(0);
 const categories=[{title:"BOLA DE OURO",winner:awards.ball,description:"Melhor jogador da temporada"},{title:"CHUTEIRA DE OURO",winner:awards.boot,description:"Maior número de gols"},{title:"GOLEIRO DO ANO",winner:awards.keeper,description:"Jogos sem sofrer gols e desempenho registrado"},{title:"TIME DO ANO",winner:undefined,description:"Seleção 4–3–3"}];
 const current=categories[step]!;
 const card=(p:AwardPlayer)=><><Crest club={careerClub(career,p.clubId)} size={48}/><strong>{p.name}</strong><small>{careerClub(career,p.clubId).name} · {p.role??p.pos} · {p.goals} G · {p.assists} A{p.pos==="GOL"?" · "+p.cleanSheets+" sem sofrer gol":""}</small></>;
 return <div role="dialog" aria-modal="true" aria-label="Gala anual do futebol" className="cc-moment-overlay ae-moment-overlay"><section className="cc-moment cc-awards"><header><small>CLUBE CAMPEÃO WORLD · GALA {awards.year}</small><h2>{current.title}</h2><p>{current.description} · {step+1}/4</p></header><div key={step} className="cc-award-reveal">{step===3?<div className="cc-award-team">{awards.team.map(p=><article key={p.id}><span>{p.slot}</span>{card(p)}</article>)}</div>:<div className="cc-moment-stage"><Trophy size={66}/>{current.winner?card(current.winner):<strong>Dados insuficientes nesta temporada</strong>}</div>}</div><p className="cc-award-note">{awards.scope} · {awards.matches} partidas com participação registrada. Resultados do jogo, não prêmios oficiais.</p><footer><button onClick={()=>step===3?done():setStep(step+1)}>{step===3?"ENCERRAR CERIMÔNIA":"PRÓXIMO PRÊMIO"} <ArrowRight size={16}/></button></footer></section></div>;
}
