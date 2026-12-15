import {useEffect,useState} from "react";
import {Trophy,ArrowRight,Flag,Camera,Mic,Check} from "lucide-react";
import type {CareerV2} from "@/lib/game/career";
import type {CareerMoment} from "@/lib/game/career-moments";
import {careerClub} from "@/lib/game/seasons";
import {Crest} from "./onboarding";
import {CareerCinematic,SportCinematic} from "./career-cinematic";
import {welcomeProfile} from "@/lib/game/supporter-welcome";
import {roleOf} from "@/lib/game/professional-career";
import type {AwardPlayer,AnnualAwards} from "@/lib/game/annual-awards";
import "./career-moments.css";

type Question={reporter:string;outlet:string;question:string;answers:string[]};
const q=(reporter:string,outlet:string,question:string,answers:string[]):Question=>({reporter,outlet,question,answers});
export function pressQuestions(c:CareerV2,event:CareerMoment):Question[]{
 const club=careerClub(c,c.clubId).name,role=roleOf(c)==="both"?"presidente e treinador":roleOf(c)==="president"?"presidente":"técnico";
 const goal=q("Mariana Costa","Central do Futebol","Qual é sua principal meta à frente do "+club+"?",["Construir um clube competitivo, com responsabilidade.","Brigar por títulos sem prometer resultados imediatos.","Planejar o futuro e trabalhar jogo a jogo."]);
 const fans=q("Rafael Lima","Rádio da Torcida","Qual mensagem você deixa para os torcedores?",["Vamos honrar a camisa e respeitar quem apoia o clube.","Conto com o apoio da torcida nos bons e maus momentos.","O trabalho será a melhor resposta."]);
 if(event.kind==="intro")return [
 goal,
 q("Bruno Martins","Jornal Esportivo","Por que aceitou o desafio de ser "+role+" deste clube?",["A história do clube e a paixão da torcida me motivaram.","Acredito no projeto apresentado pela diretoria.","Quero ajudar a construir uma nova etapa."]),
 q("Camila Rocha","Arquibancada News",role==="presidente"?"Como pretende organizar a administração?":"Qual identidade de jogo pretende implementar?",role==="presidente"?["Transparência e equilíbrio financeiro.","Investimentos planejados na estrutura.","Fortalecer o futebol com responsabilidade."]:["Um time organizado e equilibrado.","Um futebol ofensivo, com coragem.","Uma equipe compacta, competitiva e disciplinada."]),
 q("Diego Alves","Radar do Mercado","O clube pretende buscar reforços nesta janela?",["Primeiro vamos avaliar o elenco atual.","Buscaremos oportunidades dentro do orçamento.","A base também terá espaço neste projeto."]),
 q("Luana Ribeiro","Esporte em Pauta","Como pretende lidar com a pressão por resultados?",["Com serenidade e trabalho diário.","Vamos dividir a responsabilidade com todo o grupo.","A cobrança existe e precisamos estar preparados."]),
 fans
 ];
 if(event.kind==="press")return [
 q("Mariana Costa","Central do Futebol","Como o elenco chega para este compromisso: "+event.detail+"?",["Estamos concentrados e confiantes.","Respeitamos o adversário e vamos buscar o resultado.","A prioridade é manter a organização."]),
 q("Bruno Martins","Jornal Esportivo","O que será decisivo para conquistar um bom resultado?",["Intensidade e atenção desde o início.","Aproveitar as oportunidades e controlar os espaços.","Disciplina e concentração nas bolas paradas."]),
 q("Camila Rocha","Arquibancada News","Existe preocupação com desgaste ou desfalques?",["A comissão vai avaliar a condição de cada atleta.","Confiamos em todo o elenco.","Vamos preservar quem não estiver em condições."]),
 q("Diego Alves","Radar do Mercado","A pressão desta decisão altera o planejamento?",["Mantemos nossa preparação habitual.","Precisamos controlar a ansiedade.","Vamos ajustar detalhes conforme o adversário."]),
 fans
 ];
 if(event.kind==="signing")return [
 q("Mariana Costa","Central do Futebol","O que a chegada de "+(event.player??"nosso reforço")+" representa?",["Ele chega para elevar o nível do elenco.","É uma contratação importante para o projeto.","Vamos ajudá-lo a se adaptar ao grupo."]),
 q("Bruno Martins","Jornal Esportivo","Em qual função espera aproveitar o novo atleta?",["Na função em que ele tiver o melhor rendimento.","Vamos avaliar possibilidades durante os treinos.","A necessidade coletiva vai orientar a decisão."]),
 q("Camila Rocha","Arquibancada News","Ele já tem lugar garantido entre os titulares?",["Todos precisam conquistar seu espaço.","A escalação dependerá da preparação.","A concorrência saudável é positiva."]),
 q("Diego Alves","Radar do Mercado","O clube ainda procura outras contratações?",["O mercado continua sendo avaliado.","Só faremos negócios que façam sentido.","Estamos satisfeitos com o planejamento atual."]),
 fans
 ];
 if(event.kind==="sale")return [
 q("Mariana Costa","Central do Futebol","Como o clube vai lidar com a saída de "+(event.player??"um atleta")+"?",["Agradecemos sua contribuição.","Vamos trabalhar para repor a qualidade.","A decisão faz parte do planejamento."]),
 q("Bruno Martins","Jornal Esportivo","Haverá reposição imediata?",["Vamos avaliar o mercado.","O elenco oferece alternativas.","Só haverá contratação se for adequada ao orçamento."]),
 q("Camila Rocha","Arquibancada News","Qual o impacto da transferência no projeto?",["O planejamento segue normalmente.","O grupo terá novas oportunidades.","Vamos ajustar o projeto com responsabilidade."]),
 fans
 ];return [];
}
export function MomentScene({career,event,onDone}:{career:CareerV2;event:CareerMoment;onDone:(answer?:string)=>void}){
 const [arrival,setArrival]=useState(event.kind==="intro"),[arrivalStage,setArrivalStage]=useState(0),[answers,setAnswers]=useState<string[]>([]),[selected,setSelected]=useState<string|null>(null),[presentation,setPresentation]=useState(event.kind==="signing"||event.kind==="sale");
 const celebrate=event.kind==="champion"||event.kind==="advance",qs=pressQuestions(career,event),question=qs[answers.length],club=careerClub(career,career.clubId);
 const job=roleOf(career),role=job==="both"?"PRESIDENTE E TREINADOR":job==="president"?"PRESIDENTE":"TÉCNICO",welcome=welcomeProfile(club,career.clubLife);
 useEffect(()=>{if(!arrival)return;const timer=window.setTimeout(()=>{if(arrivalStage<3)setArrivalStage(s=>s+1);else setArrival(false);},[5200,2900,job==="both"?8000:5400,3300][arrivalStage]??3300);return()=>window.clearTimeout(timer);},[arrival,arrivalStage,job]);
 useEffect(()=>{if(!presentation)return;const timer=window.setTimeout(()=>setPresentation(false),5500);return()=>window.clearTimeout(timer);},[presentation]);
 const finish=()=>onDone(answers.length||selected?[...answers,...(selected?[selected]:[])].map((a,i)=>qs[i]?.question+" — "+a).join("\n\n"):undefined);
 if(arrival)return <div className="cc-moment-overlay ae-moment-overlay" role="dialog" aria-modal="true" aria-label="Chegada ao clube"><section className="cc-moment cc-arrival cc-cinematic-shell sg-moment sg-arrival"><header><small>CLUB CHAMPIONS · BASTIDORES</small><h2>Chegada ao clube</h2><p>{career.manager} · {club.name}</p></header><CareerCinematic career={career} scene="arrival" stage={arrivalStage}/><div className="cc-arrival-story" aria-live="polite"><span>{["01 / 04 · PRIMEIRO DIA","02 / 04 · BOAS-VINDAS","03 / 04 · ENCONTRO COM A TORCIDA","04 / 04 · APRESENTAÇÃO"][arrivalStage]}</span><b>{[welcome.level==="strong"?"A torcida prepara uma festa de boas-vindas ao novo comandante.":"O novo comandante chega ao centro de treinamento.","A diretoria recebe o novo integrante do clube.","O representante da torcida cumprimenta "+career.manager+" em nome dos torcedores.","Os jornalistas aguardam a primeira coletiva."][arrivalStage]}</b>{arrivalStage===2&&<div className="cc-supporter-dialogue"><p><strong>Representante fictício · {welcome.name}</strong><span>{job==="both"?"Você assume o futebol e a administração. A torcida espera trabalho, diálogo e respeito à história do clube.":job==="president"?"Esperamos uma gestão transparente e que respeite o torcedor.":"Estamos com o time. Esperamos dedicação e respeito à camisa."}</span></p><p><strong>{career.manager} · {role}</strong><span>{job==="both"?"Vamos trabalhar dentro e fora de campo, com responsabilidade e diálogo com a torcida.":job==="president"?"Vamos manter o diálogo e cuidar do futuro do clube.":"Vamos trabalhar juntos e dar o nosso melhor em campo."}</span></p></div>}</div><footer><button onClick={()=>setArrival(false)}>IR PARA COLETIVA <ArrowRight size={16}/></button><button className="cc-secondary-action" onClick={()=>onDone()}>PULAR CENA</button></footer></section></div>;
 if(presentation)return <div className="cc-moment-overlay ae-moment-overlay" role="dialog" aria-modal="true" aria-label={event.title}><section className="cc-moment cc-cinematic-shell sg-moment sg-transfer-presentation"><header><small>CLUB CHAMPIONS · MERCADO</small><h2>{event.title}</h2><p>{event.player} · {club.name}</p></header><SportCinematic career={career} scene={event.kind==="signing"?"signing":"farewell"} player={event.player}/><footer><button onClick={()=>setPresentation(false)}>IR PARA COLETIVA <ArrowRight size={16}/></button><button className="cc-secondary-action" onClick={()=>onDone()}>PULAR CENA</button></footer></section></div>;
 if(event.kind==="awards"&&event.awards)return <AwardGala career={career} awards={event.awards} done={()=>onDone()}/>;
 return <div className="cc-moment-overlay ae-moment-overlay" role="dialog" aria-modal="true" aria-label={event.title}><section className={"cc-moment sg-moment "+(celebrate?"cc-moment-celebration cc-cinematic-shell":"cc-moment-press cc-cinematic-shell")}>
 {celebrate&&<div className="cc-confetti" aria-hidden="true">{Array.from({length:32},(_,i)=><i key={i} style={{left:(i*37%100)+"%",animationDelay:(i%11)*.14+"s",background:["#edc56d","#fff","#a7a7aa"][i%3]}}/>)}</div>}
 <header><small>{celebrate?"CLUB CHAMPIONS · TEMPORADA "+career.season:"CENTRAL DE IMPRENSA · "+event.date.split("-").reverse().join("/")}</small><h2>{event.title}</h2><p>{event.detail}</p></header>
 {celebrate?<SportCinematic career={career} scene={event.kind==="champion"?"champion":"advance"} competition={event.competition}/>:<div className="sg-press-desk"><div className="sg-press-stage">
 <CareerCinematic career={career} scene="press" speaking={!!selected} reporter={answers.length} player={event.kind==="signing"?event.player:undefined}/>
 <div className="cc-press-identity"><div><b>{career.manager}</b><small>{role} · {club.name}</small></div>{event.kind==="signing"&&<div><b>{event.player}</b><small>NOVO REFORÇO</small></div>}<span>{answers.length}/{qs.length} PERGUNTAS</span></div>
 </div><div className="sg-press-answer"><div className="cc-interview-progress" role="progressbar" aria-label="Progresso da coletiva" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={answers.length}>{qs.map((_,i)=><i key={i} data-complete={i<answers.length} data-current={i===answers.length}/>)}</div>
 {question?<div className="cc-press-question cc-interview-question">{selected?<><small><Mic size={14}/> {career.manager} · RESPOSTA</small><h3>{selected}</h3><button className="cc-next-question" onClick={()=>{setAnswers(a=>[...a,selected]);setSelected(null);}}>{answers.length+1===qs.length?"CONCLUIR ENTREVISTA":"PRÓXIMA PERGUNTA"} <ArrowRight size={15}/></button></>:<><small><Camera size={14}/> {question.reporter} · {question.outlet} · {answers.length+1}/{qs.length}</small><h3>{question.question}</h3><div className="cc-interview-options">{question.answers.map(a=><button key={a} onClick={()=>setSelected(a)}>{a}</button>)}</div></>}</div>:<div className="cc-press-question cc-interview-question"><h3><Check size={16}/> Coletiva encerrada</h3>{event.kind==="signing"&&<p>{event.player}: “Estou feliz com esta oportunidade. Quero contribuir com o grupo.”</p>}<p>{answers.length} declarações respondidas. A entrevista será registrada nas notícias da carreira.</p><details><summary>Rever declarações</summary>{answers.map((a,i)=><p key={i}><b>{qs[i]?.question}</b><br/>{a}</p>)}</details></div>}</div></div>}
 <footer><button onClick={finish}>{celebrate?"CONTINUAR":question?"PULAR COLETIVA":"ENCERRAR COLETIVA"} <ArrowRight size={17}/></button></footer></section></div>;
}

function AwardGala({career,awards,done}:{career:CareerV2;awards:AnnualAwards;done:()=>void}){
 const [step,setStep]=useState(0);
 const categories=[{title:"BOLA DE OURO",winner:awards.ball,description:"Melhor jogador da temporada"},{title:"CHUTEIRA DE OURO",winner:awards.boot,description:"Maior número de gols"},{title:"GOLEIRO DO ANO",winner:awards.keeper,description:"Jogos sem sofrer gols e desempenho registrado"},{title:"TIME DO ANO",winner:undefined,description:"Seleção 4–3–3"}];
 const current=categories[step]!;
 const card=(p:AwardPlayer)=><><Crest club={careerClub(career,p.clubId)} size={48}/><strong>{p.name}</strong><small>{careerClub(career,p.clubId).name} · {p.role??p.pos} · {p.goals} G · {p.assists} A{p.pos==="GOL"?" · "+p.cleanSheets+" sem sofrer gol":""}</small></>;
 return <div role="dialog" aria-modal="true" aria-label="Gala anual do futebol" className="cc-moment-overlay ae-moment-overlay"><section className="cc-moment cc-awards cc-cinematic-shell sg-moment sg-awards"><header><small>CLUBE CAMPEÃO WORLD · GALA {awards.year}</small><h2>{current.title}</h2><p>{current.description} · {step+1}/4</p></header><div className="sg-award-steps" aria-label="Etapas da cerimônia">{categories.map((category,i)=><span key={category.title} aria-current={step===i?"step":undefined} data-complete={i<step}>{category.title}</span>)}</div><div key={step} className="cc-award-reveal">{step===3?<div className="cc-award-team">{awards.team.map(p=><article key={p.id}><span>{p.slot}</span>{card(p)}</article>)}</div>:<>{current.winner?<div className="sg-award-winner"><SportCinematic career={career} scene="award" player={current.winner.name} awardClubId={current.winner.clubId} awardKind={step===0?"ball":step===1?"boot":"keeper"}/><div className="cc-moment-stage">{card(current.winner)}<div className="sg-award-metrics"><span><b>{current.winner.apps}</b> Jogos</span><span><b>{current.winner.goals}</b> Gols</span><span><b>{current.winner.assists}</b> Assistências</span></div></div></div>:<div className="cc-moment-stage"><Trophy size={66}/><strong>Dados insuficientes nesta temporada</strong></div>}</>}</div><p className="cc-award-note">{awards.scope} · {awards.matches} partidas com participação registrada. Resultados do jogo, não prêmios oficiais.</p><footer><button onClick={()=>step===3?done():setStep(step+1)}>{step===3?"ENCERRAR CERIMÔNIA":"PRÓXIMO PRÊMIO"} <ArrowRight size={16}/></button></footer></section></div>;
}
