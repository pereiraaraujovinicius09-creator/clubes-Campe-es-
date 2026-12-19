import {supporterIdentity,supporterReaction} from "./supporters";
import {fatigue} from "./manager-systems";
import type {CareerV2,Player} from "./career";
import {ensureTraits} from "./player-traits";
import {book} from "./finance";

export type ResultMark="V"|"E"|"D";
export type LifeKind="crisis"|"streak"|"fatigue"|"youth"|"fans"|"deadline"|"locker";
export type LifeChoice={id:string;label:string;detail:string;morale?:number;energy?:number;trust?:number;fans?:number;chemistry?:number;youth?:boolean;cost?:number};
export type LifeEvent={id:string;kind:LifeKind;date:string;expires:string;title:string;detail:string;choices:LifeChoice[]};
export type LifeLog={id:string;date:string;title:string;detail:string};
type Challenge={remaining:number;points:number;goal:number;status:"active"|"success"|"failed"};
export type ClubLife={version:1;season:string;trust:number;fans:number;reputation:number;matches:number;points:number;cleanSheets:number;youthMinutes:number;targetPPG:number;recent:ResultMark[];pending:LifeEvent[];history:LifeLog[];lastEvent:Partial<Record<LifeKind,string>>;challenge?:Challenge;past:{season:string;matches:number;points:number;trust:number;fans:number}[]};
const clamp=(n:number,min=0,max=100)=>Math.min(max,Math.max(min,n));
const datePlus=(d:string,n:number)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const targetFor=(rating:number)=>rating>=78?1.9:rating>=72?1.5:1.15;
export function clubLife(c:CareerV2,rating=70):ClubLife{
 const old=c.clubLife;if(old?.season===c.season)return old;
 return {version:1,season:c.season,trust:old?Math.round(old.trust*.55+65*.45):65,fans:old?.fans??65,reputation:old?.reputation??40,matches:0,points:0,cleanSheets:0,youthMinutes:0,targetPPG:targetFor(rating),recent:[],pending:[],history:old?.history??[],lastEvent:{},past:old?[...old.past,{season:old.season,matches:old.matches,points:old.points,trust:old.trust,fans:old.fans}].slice(-12):[]};
}
function append(state:ClubLife,entry:LifeLog){state.history=[entry,...state.history].slice(0,40);}
function pushNews(c:CareerV2,id:string,title:string,body:string){c.news=[{id:"life-"+id,date:c.date,kind:"info" as const,title,body},...(c.news??[])].slice(0,40);}
function event(c:CareerV2,state:ClubLife,kind:LifeKind,title:string,detail:string,choices:LifeChoice[]){
 const last=state.lastEvent[kind];
 if(state.pending.some(e=>e.kind===kind)||state.pending.length>=3||last&&c.date<datePlus(last,21))return;
 const id=c.season+"-"+kind+"-"+c.date;state.pending.push({id,kind,date:c.date,expires:datePlus(c.date,7),title,detail,choices});state.lastEvent[kind]=c.date;
 pushNews(c,id,title,"Nova decisão disponível na Central do técnico.");
}
export function tickClubLife(c:CareerV2,rating:number){
 if(!c.clubLife)return;
 const state=clubLife(c,rating);c.clubLife=state;
 const expired=state.pending.filter(e=>e.expires<c.date);
 for(const e of expired)append(state,{id:e.id,date:c.date,title:e.title,detail:"Prazo encerrado sem decisão. Nenhuma despesa foi feita."});
 if(expired.length)state.pending=state.pending.filter(e=>e.expires>=c.date);
 const closing=[...(c.offers??[]).filter(o=>o.expires===c.date),...(c.negotiations??[]).filter(d=>d.expires===c.date&&["pending","counter","accepted"].includes(d.status))];
 if(closing.length){const id="deadline-"+c.date;if(!c.news.some(n=>n.id===id))pushNews(c,id,"Dia decisivo no mercado",closing.length+" negociações expiram hoje. Revise propostas antes de avançar o calendário.");}
}
export function recordClubLife(c:CareerV2,my:number,opp:number,minutes:Record<string,number>,rating:number,opponentRating:number){
 const state=clubLife(c,rating);c.clubLife=state;
 const mark:ResultMark=my>opp?"V":my===opp?"E":"D",pts=mark==="V"?3:mark==="E"?1:0;
 state.matches++;state.points+=pts;state.cleanSheets+=opp===0?1:0;
 const youthMinutes=c.squad.filter(p=>p.age<=21).reduce((sum,p)=>sum+clamp(minutes[p.id]??0,0,90),0);state.youthMinutes+=youthMinutes;
 state.recent=[...state.recent,mark].slice(-10);
 const expectation=clamp((rating-opponentRating)/9,-1,1);
 state.trust=clamp(Math.round(state.trust+(mark==="V"?4-expectation:mark==="E"?-expectation:-5-expectation)));
 state.fans=clamp(state.fans+(mark==="V"?5:mark==="E"?-1:-6)+(my-opp>=3?2:my-opp<=-3?-2:0)+supporterReaction(supporterIdentity(c.clubId),my,opp,youthMinutes));
 state.reputation=clamp(state.reputation+(mark==="V"?1:mark==="D"&&state.matches%3===0?-1:0));
 if(state.challenge?.status==="active"){
   const ch=state.challenge;ch.remaining--;ch.points+=pts;
   if(ch.remaining<=0){ch.status=ch.points>=ch.goal?"success":"failed";state.trust=clamp(state.trust+(ch.status==="success"?12:-9));state.reputation=clamp(state.reputation+(ch.status==="success"?4:-2));const title=ch.status==="success"?"Diretoria recupera a confiança":"Meta da diretoria não alcançada";const detail=ch.points+" de "+ch.goal+" pontos exigidos em três jogos.";append(state,{id:c.season+"-challenge-"+state.matches,date:c.date,title,detail});pushNews(c,c.season+"-challenge-"+state.matches,title,detail);}
 }
 const last3=state.recent.slice(-3);
 if(last3.length===3&&last3.every(x=>x==="D")&&state.challenge?.status!=="active"){
   state.challenge={remaining:3,points:0,goal:4,status:"active"};
   event(c,state,"crisis","Reunião de emergência","Três derrotas seguidas. A diretoria exige quatro pontos nos próximos três jogos.",[
     {id:"shield",label:"Proteger o elenco",detail:"+5 de moral · +2 de apoio da torcida",morale:5,fans:2},
     {id:"plan",label:"Assumir a responsabilidade",detail:"+6 de confiança da diretoria · +2 de entrosamento",trust:6,chemistry:2},
     {id:"pressure",label:"Cobrar uma reação",detail:"+4 de confiança · −3 de moral",trust:4,morale:-3}]);
 }
 if(last3.length===3&&last3.every(x=>x==="V")){
   const cost=Math.max(10000,Math.min(180000,Math.round(Math.max(0,c.balance)*.004/1000)*1000));
   event(c,state,"streak","O elenco está em alta","Três vitórias consecutivas! Escolha como aproveitar o bom momento.",[
     {id:"bonus",label:"Premiar o elenco",detail:"R$ "+cost.toLocaleString("pt-BR")+" do caixa · +8 de moral · +3 de entrosamento",cost,morale:8,chemistry:3},
     {id:"rest",label:"Dar uma folga programada",detail:"+6 de energia · +3 de moral",energy:6,morale:3},
     {id:"focus",label:"Manter os pés no chão",detail:"+4 de confiança · +2 de entrosamento",trust:4,chemistry:2}]);
 }
 const tired=c.squad.filter(p=>!p.injured&&((p.energy??100)<65||fatigue(p)>=65)).length;
 if(tired>=4)event(c,state,"fatigue","Comissão alerta para o desgaste",tired+" jogadores apresentam energia baixa ou fadiga acumulada elevada.",[
   {id:"recover",label:"Sessão de recuperação",detail:"+8 de energia · treino em modo recuperação",energy:8},
   {id:"team",label:"Trabalho coletivo leve",detail:"+4 de energia · +2 de entrosamento",energy:4,chemistry:2},
   {id:"maintain",label:"Manter o planejamento",detail:"+2 de confiança · nenhum bônus físico",trust:2}]);
 const unhappy=c.squad.filter(p=>(p.traits?.morale??70)<45);if(unhappy.length>=3)event(c,state,"locker","Vestiário sob pressão",unhappy.length+" atletas demonstram insatisfação. Converse com o grupo ou preserve a rotina.",[{id:"dialogue",label:"Reunião com o grupo",detail:"+4 de moral · +2 de entrosamento",morale:4,chemistry:2},{id:"captains",label:"Ouvir as lideranças",detail:"+3 de entrosamento · +2 de confiança",chemistry:3,trust:2},{id:"wait",label:"Manter rotina",detail:"Sem alteração imediata"}]);
 const young=c.squad.filter(p=>p.age<=21&&!p.injured);
 if(state.matches%6===0&&young.length&&state.youthMinutes/state.matches<60)event(c,state,"youth","Base pede espaço","A comissão quer desenvolver os jovens que já fazem parte do elenco principal.",[
   {id:"mentor",label:"Mentoria dos veteranos",detail:"+6 de moral e +3 de entrosamento para os jovens",youth:true,morale:6,chemistry:3},
   {id:"promise",label:"Apoiar o desenvolvimento",detail:"+4 de moral para os jovens · +3 de confiança",youth:true,morale:4,trust:3},
   {id:"wait",label:"Não mudar o plano",detail:"Nenhuma mudança nos atributos",}]);
 if(state.matches%8===0&&state.fans<45)event(c,state,"fans","Torcida cobra respostas","O apoio das arquibancadas diminuiu após os resultados recentes.",[
   {id:"open",label:"Abrir um treino à torcida",detail:"+8 de apoio · +2 de moral",fans:8,morale:2},
   {id:"talk",label:"Dar uma coletiva transparente",detail:"+5 de apoio · +3 de confiança",fans:5,trust:3},
   {id:"field",label:"Responder em campo",detail:"Sem alteração imediata"}]);
}
export function resolveLifeEvent(c:CareerV2,id:string,choiceId:string):{career:CareerV2;error?:string}{
 const current=c.clubLife;if(!current)return {career:c,error:"Nenhuma decisão disponível."};
 const event=current.pending.find(e=>e.id===id),choice=event?.choices.find(x=>x.id===choiceId);
 if(!event||!choice||event.expires<c.date)return {career:c,error:"Esta decisão não está mais disponível."};
 if(choice.cost&&c.balance<choice.cost)return {career:c,error:"O caixa não tem saldo para esta opção."};
 const next=structuredClone(c),state=next.clubLife!;
 if(choice.cost)book(next,"salarios_jogadores","Premiação especial do elenco", -choice.cost);
 state.trust=clamp(state.trust+(choice.trust??0));state.fans=clamp(state.fans+(choice.fans??0));
 next.squad=next.squad.map((p:Player)=>{if(choice.youth&&p.age>21)return p;if(!choice.morale&&!choice.energy&&!choice.chemistry)return p;const withTraits=ensureTraits(p);return {...withTraits,...(!p.injured?{energy:clamp((p.energy??100)+(choice.energy??0))}:{}),traits:{...withTraits.traits!,morale:clamp(withTraits.traits!.morale+(choice.morale??0)),chemistry:clamp(withTraits.traits!.chemistry+(choice.chemistry??0))}};});
 if(event.kind==="fatigue"&&choice.id==="recover")next.trainingIntensity="recovery";
 state.pending=state.pending.filter(e=>e.id!==id);append(state,{id,date:c.date,title:event.title,detail:choice.label+" · "+choice.detail});pushNews(next,id+"-resolved",event.title,choice.label+". "+choice.detail);
 return {career:next};
}
export function supporterDemand(c:CareerV2){return c.clubLife?clamp((c.clubLife.fans-65)*.003,-.15,.12):0;}
export function lifeGoals(state:ClubLife){const n=Math.max(1,state.matches);return [{title:"Regularidade de resultados",value:state.points/n,target:state.targetPPG,unit:"pts/jogo"},{title:"Aproveitar os jovens",value:state.youthMinutes/n,target:60,unit:"min/jogo"},{title:"Solidez defensiva",value:state.cleanSheets/n*100,target:25,unit:"% sem sofrer gol"}];}
