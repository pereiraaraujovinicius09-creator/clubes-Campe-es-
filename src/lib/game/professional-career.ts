import {recruitmentPhilosophyScore} from "./club-planning";
import {transferPlayer,askingFee} from "./transfers";
import {registrationBlocked} from "./financial-compliance";
import type {CareerV2} from "./career";
import {addDays,aiSquad,refreshMarket,createCareer,seeded} from "./career";
import {allFixtures,careerClub} from "./seasons";
import {worldCoach,coachTactics,type AiCoach,type CoachStyle} from "./world-coaches";
import {worldState} from "./world-life";
import {storeWorldCondition,moveWorldCondition} from "./world-condition";
import {book,payroll,finance,payInstallments,transferRemaining} from "./finance";
import {worldCommerce} from "./world-commercial";
import {tickProperty} from "./property-office";
import {tickInstitution} from "./institution";
export type CareerRole="president"|"coach"|"both";
export const ROLE_LABEL:Record<CareerRole,string>={president:"Presidente",coach:"Treinador",both:"Presidente e treinador"};
export type JobOffer={id:string;clubId:string;role:CareerRole;date:string;expires:string;reason:string};
const keys=["debt","finance","stadium","sponsors","sponsorAccounts","sponsorOffers","propertyOffice","membership","academy","staff","ledger","clubLife","dressingRoom","clubPlan","medicalPlans","trainingFocus","trainingIntensity","formation","teamTactics","lineupIds","lineupPositions"] as const;
type ClubArchive=Pick<CareerV2,typeof keys[number]>&{left:string;lastEconomicDate?:string};
export type ProfessionalCareer={unemployedSince?:string;role:CareerRole;since:string;coachRep:number;presidentRep:number;offers:JobOffer[];history:{clubId:string;role:CareerRole;from:string;until:string;reason:string}[];archives:Record<string,ClubArchive>;lastReview?:string;delegatedCoach?:AiCoach;requests?:{date:string;text:string;status:"pending"|"accepted"|"rejected";result?:string}[]};
export function profession(c:CareerV2):ProfessionalCareer{return c.profession??{role:c.managerProfile?.role??"both",since:c.date,coachRep:40,presidentRep:40,offers:[],history:[],archives:{}};}
export const roleOf=(c:CareerV2)=>profession(c).role;
export const isUnemployed=(c:CareerV2)=>!!c.profession?.unemployedSince;
export const canCoach=(c:CareerV2)=>!isUnemployed(c)&&roleOf(c)!=="president";
export const canPreside=(c:CareerV2)=>!isUnemployed(c)&&roleOf(c)!=="coach"&&c.institutions?.[c.clubId]?.status!=="removed";
function store(c:CareerV2){return c.profession??=profession(c);}
const clamp=(n:number)=>Math.max(0,Math.min(100,n));
function announce(c:CareerV2,id:string,title:string,body:string){c.news.unshift({id,date:c.date,kind:"info",title,body:body+" · Evento simulado."});}
export function applyDelegatedCoach(c:CareerV2){if(canCoach(c))return;const p=store(c),coach=p.delegatedCoach??=worldCoach(c,c.clubId);(worldState(c).coaches??={})[c.clubId]=coach;c.formation=coach.formation;c.teamTactics=coachTactics(c,c.clubId);delete c.lineupIds;delete c.lineupPositions;}
export function initializeProfession(c:CareerV2){store(c);applyDelegatedCoach(c);}
export function hireDelegatedCoach(c:CareerV2,style:CoachStyle){if(roleOf(c)!=="president"||!canPreside(c))return{career:c,error:"A função exige mandato presidencial ativo."};const n=structuredClone(c),p=store(n),old=p.delegatedCoach??worldCoach(n,n.clubId);const cost=500000;if(n.balance<cost)return{career:c,error:"Caixa insuficiente."};const available=Object.values(n.worldLife?.coachCareers??{}).filter(x=>!x.activeClub&&x.style===style&&(!x.availableSince||x.availableSince<=n.date)).sort((a,b)=>b.points/Math.max(1,b.matches)-a.points/Math.max(1,a.matches))[0];const generation=old.generation+1;const forms:Record<CoachStyle,CareerV2["formation"]>={press:"4-3-3",possession:"4-2-3-1",counter:"5-3-2",balanced:"4-4-2"};p.delegatedCoach={identity:available?.identity??"delegate:"+n.clubId+":"+generation,name:available?.name??"Técnico fictício "+["Duarte","Valente","Moraes","Campos"][generation%4],style,formation:available?.formation??forms[style],since:n.date,generation,recent:[],matches:0,pressure:0};const careers=worldState(n).coachCareers??={};if(old.identity&&careers[old.identity])careers[old.identity]={...careers[old.identity]!,activeClub:undefined,availableSince:n.date};if(available)careers[available.identity]={...available,activeClub:n.clubId,availableSince:undefined};book(n,"multas","Troca de comando técnico (simulada)",-cost);applyDelegatedCoach(n);return{career:n};}
export function changeOwnRole(c:CareerV2,role:CareerRole){if(isUnemployed(c)||roleOf(c)!=="both"||role==="both")return{career:c,error:"Só é possível renunciar a um dos dois cargos."};const n=structuredClone(c),p=store(n);p.history.push({clubId:n.clubId,role:p.role,from:p.since,until:n.date,reason:"Renúncia parcial"});p.role=role;p.since=n.date;applyDelegatedCoach(n);return{career:n};}
export function submitBoardRequest(c:CareerV2,text:string){if(isUnemployed(c)||roleOf(c)!=="coach")return{career:c,error:"Apenas treinador contratado pode solicitar à diretoria."};if(profession(c).requests?.some(x=>x.status==="pending"))return{career:c,error:"Já há pedido em análise."};const n=structuredClone(c);(store(n).requests??=[]).unshift({date:n.date,text:text.slice(0,120),status:"pending"});return{career:n};}
export function recordProfessionalMatch(c:CareerV2,win:boolean,draw:boolean){const p=store(c);if(canCoach(c))p.coachRep=clamp(p.coachRep+(win?.4:draw?.05:-.2));if(roleOf(c)==="president"&&p.delegatedCoach){const coach=p.delegatedCoach;coach.matches++;coach.recent=[...coach.recent,win?3:draw?1:0].slice(-6);coach.pressure=clamp(coach.pressure+(win?-8:draw?1:10));}}
export function tickProfession(c:CareerV2){let p=store(c);applyDelegatedCoach(c);p.offers=p.offers.filter(o=>o.expires>=c.date);
 if(!canPreside(c)){const req=p.requests?.find(x=>x.status==="pending");if(req&&c.date>=addDays(req.date,7)){const response=resolveBoardRecruitment(c);p=store(c);const saved=p.requests?.find(x=>x.date===req.date);if(saved){saved.status=response.signed?"accepted":"rejected";saved.result=response.message;}announce(c,"board-request-"+req.date,"Diretoria responde ao treinador",response.message);}const offer=c.sponsorOffers.find(o=>o.expires>=c.date&&!c.sponsors.some(s=>s.slot===o.slot&&s.until>=c.date));if(offer){c.sponsors.push({id:offer.id,company:offer.company,slot:offer.slot,weekly:offer.weekly,until:addDays(c.date,offer.weeks*7),bonusWin:offer.bonusWin,startedAt:c.date,brandStatus:"simulado"});c.sponsorOffers=c.sponsorOffers.filter(x=>x.id!==offer.id);}}
 if(!c.date.endsWith("-01")||p.lastReview===c.date)return;p.lastReview=c.date;
 if(canPreside(c))p.presidentRep=clamp(p.presidentRep+(c.balance>0?.45:-.5)-(c.financialClaims?.[c.clubId]?.some(x=>x.remaining>0)?.3:0));
 if(p.offers.length>=3||(!isUnemployed(c)&&Math.max(p.coachRep,p.presidentRep)<43))return;
 const ids=[...new Set(allFixtures(c).filter(f=>f.hg==null&&f.date>=c.date).flatMap(f=>[f.home,f.away]))].filter(id=>id!==c.clubId&&id!=="BYE"&&!p.offers.some(o=>o.clubId===id)&&careerClub(c,id).rating<=Math.max(65,Math.max(p.coachRep,p.presidentRep)+25));if(!ids.length)return;const r=seeded("job:"+c.manager+":"+c.date);if(!isUnemployed(c)&&r()>.4)return;const role:CareerRole=r()<.5?"coach":"president",clubId=ids[Math.floor(r()*ids.length)]!;p.offers.push({id:"job-"+c.date+"-"+clubId,clubId,role,date:c.date,expires:addDays(c.date,21),reason:role==="coach"?"Convite da direção":"Convite para nomeação administrativa simulada"});announce(c,"job-"+c.date,"Nova oportunidade profissional",careerClub(c,clubId).name+" · "+ROLE_LABEL[role]);}
export function acceptCareerOffer(c:CareerV2,id:string){const o=profession(c).offers.find(x=>x.id===id);if(!o||o.expires<c.date||o.clubId===c.clubId)return{career:c,error:"Proposta indisponível."};if(!allFixtures(c).some(f=>f.hg==null&&f.date>=c.date&&(f.home===o.clubId||f.away===o.clubId)))return{career:c,error:"Clube sem calendário ativo."};const n=structuredClone(c),state=store(n),from=n.clubId,to=o.clubId,roster=aiSquad(n,to);if(roster.length<11)return{career:c,error:"Elenco indisponível."};const archived={left:n.date,lastEconomicDate:n.date} as ClubArchive;for(const k of keys)Object.assign(archived,{[k]:structuredClone(n[k])});state.archives[from]=archived;if(!state.unemployedSince)state.history.push({clubId:from,role:state.role,from:state.since,until:n.date,reason:"Nova oportunidade"});delete state.unemployedSince;(n.otherSquads??={})[from]=n.squad;for(const player of n.squad)storeWorldCondition(n,player);(n.aiBalances??={})[from]=n.balance;handoverCommerce(n,from);const fresh=createCareer(n.manager,to),saved=state.archives[to];for(const k of keys)Object.assign(n,{[k]:structuredClone(saved?saved[k]:fresh[k])});n.clubId=to;n.squad=roster;n.balance=n.aiBalances[to]??careerClub(n,to).budget;delete n.otherSquads[to];delete n.aiBalances[to];for(const player of roster)moveWorldCondition(n,player,to);const ai=n.worldLife?.clubs[to],commerce=n.worldLife?.commerce?.[to];if(ai){n.sponsors=[{id:"world-master-"+to,company:ai.sponsor.name,slot:"Máster",weekly:ai.sponsor.weekly,until:ai.sponsor.until,startedAt:ai.sponsor.start,brandStatus:"simulado"},...(commerce?.slots??[]).filter(x=>x.until>=n.date).map((x,i)=>({id:"world-slot-"+to+"-"+i,company:x.name,slot:x.slot as CareerV2["sponsors"][number]["slot"],weekly:x.weekly,until:x.until,brandStatus:"simulado" as const}))];delete n.sponsorAccounts;}if(commerce)n.membership={...n.membership,price:commerce.price,discount:commerce.discount,members:commerce.members,lastDate:n.date};delete state.archives[to];if(n.worldLife?.clubs)delete n.worldLife.clubs[to];delete n.lineupIds;delete n.lineupPositions;n.negotiations=[];n.offers=[];n.marketSaleList=[];n.marketWatchlist=[];n.transferredIn=roster.map(p=>p.id);n.transferredOut=[];n.moments={initialized:true,pending:[],seen:n.moments?.seen??[]};state.role=o.role;state.since=n.date;if(o.role!=="coach"&&n.institutions?.[to]){n.institutions[to]!.status="active";n.institutions[to]!.termUntil=addDays(n.date,1095);}delete state.delegatedCoach;state.offers=[];state.requests=[];n.profession=state;applyDelegatedCoach(n);n.market=refreshMarket(n,n.date);announce(n,"new-job-"+n.date+"-"+to,"Novo capítulo profissional",careerClub(n,to).name+" · "+ROLE_LABEL[o.role]);return{career:n};}
const footballTabs=new Set(["elenco","escalacao","condicao","tatica","treino","desempenho","plantel"]);
const administrativeTabs=new Set(["mercado","financas","clube","gestao","estadio","planejamento","equipe"]);
export function allowedManualUpdate(c:CareerV2,next:CareerV2,tab:string){if(isUnemployed(c))return false;if(canPreside(c)&&canCoach(c))return true;if(!canCoach(c)&&footballTabs.has(tab))return false;if(!canPreside(c)&&administrativeTabs.has(tab))return false;if(!canPreside(c)){const compact=(x:CareerV2)=>JSON.stringify([x.balance,x.debt,x.finance,x.sponsors,x.stadium,x.propertyOffice,x.membership,x.staff,x.squad.map(p=>[p.id,p.wage,p.contractUntil])]);if(compact(c)!==compact(next))return false;}return true;}

/** Keep the commercial state when a human-controlled club returns to AI control. */
function handoverCommerce(c:CareerV2,id:string){
 const state=worldState(c),master=c.sponsors.find(s=>s.slot==="Máster"&&s.until>=c.date),commerce=worldCommerce(c,id);
 commerce.lastDate=c.date;commerce.lastMonth=c.date.slice(0,7);commerce.fans=c.clubLife?.fans??commerce.fans;commerce.members=c.membership?.members??commerce.members;commerce.price=c.membership?.price??commerce.price;commerce.discount=c.membership?.discount??commerce.discount;
 commerce.slots=c.sponsors.filter(s=>s.slot!=="Máster"&&s.until>=c.date).map(s=>({slot:s.slot,name:s.company,weekly:s.weekly,until:s.until,arrears:0}));
 const payrollWeekly=Math.round(payroll(c)*12/52);
 state.clubs[id]={lastDate:c.date,sponsor:master?{name:master.company,weekly:master.weekly,start:master.startedAt??c.date,until:master.until}:{name:"Sem contrato",weekly:0,start:c.date,until:c.date},payrollWeekly,operatingWeekly:payrollWeekly+Math.round(c.stadium.capacity*9)};
}
/** Existing AI payroll/sponsors continue in world-life. This routine handles
 * former managed clubs' additional debt and property obligations without
 * duplicating those operating costs or mutating the current club's finances. */
export function tickArchivedClubs(c:CareerV2){
 const archives=c.profession?.archives;if(!archives)return;
 for(const [id,a] of Object.entries(archives)){
  if(id===c.clubId||a.lastEconomicDate===c.date)continue;
  const start=a.lastEconomicDate??a.left;if(start>=c.date)continue;
  const shadow={...c,...a,clubId:id,date:start,balance:c.aiBalances?.[id]??careerClub(c,id).budget,squad:c.otherSquads?.[id]??[],news:[],ledger:a.ledger??[],finance:a.finance,propertyOffice:a.propertyOffice,facilities:c.facilities} as CareerV2;
  // A daily career tick normally processes one day; old archives catch up in
  // bounded chunks. Keep the checkpoint until all elapsed dates are handled.
  for(let i=0;i<31&&shadow.date<c.date;i++){
   shadow.date=addDays(shadow.date,1);
   if(shadow.date.endsWith("-01"))payInstallments(shadow);
   if(shadow.institutions?.[id])tickInstitution(shadow,true);
   if(shadow.propertyOffice){
    for(const project of shadow.propertyOffice.projects)if(project.stage==="board"){project.stage="permit";project.nextDate=addDays(shadow.date,30);}
    tickProperty(shadow);
   }
  }
  if(shadow.institutions)c.institutions=shadow.institutions;else delete c.institutions;
  a.lastEconomicDate=shadow.date;if(shadow.finance)a.finance=shadow.finance;else delete a.finance;
  a.debt=shadow.debt;a.ledger=shadow.ledger;if(shadow.propertyOffice)a.propertyOffice=shadow.propertyOffice;else delete a.propertyOffice;
  if(shadow.facilities)c.facilities=shadow.facilities;else delete c.facilities;
  (c.aiBalances??={})[id]=shadow.balance;
 }
}

/** The last club remains the observed club, but all sporting and financial
 * decisions belong to its AI until the manager accepts a new job. */
export function leaveProfessionalJobInPlace(c:CareerV2,reason:string){const p=store(c);if(p.unemployedSince)return;p.history.push({clubId:c.clubId,role:p.role,from:p.since,until:c.date,reason});p.unemployedSince=c.date;p.requests=[];delete p.delegatedCoach;applyDelegatedCoach(c);announce(c,"leave-job-"+c.date,"Profissional disponível",reason+"; o calendário continua sob comando da IA.");}
export function resignProfessionalJob(c:CareerV2){if(isUnemployed(c))return{career:c,error:"Nenhum cargo ativo."};const n=structuredClone(c);leaveProfessionalJobInPlace(n,"Renúncia ao cargo");return{career:n};}

/** A coach can request reinforcements, not choose how the board spends. */
export function resolveBoardRecruitment(c:CareerV2):{signed:boolean;message:string}{
 if(registrationBlocked(c)||c.squad.length>=32)return{signed:false,message:"Diretoria recusou: inscrição bloqueada ou elenco completo."};
 const b=finance(c).budget,wageRoom=b.wagesMonthly-payroll(c),feeRoom=Math.min(transferRemaining(c),Math.max(0,c.balance-Math.max(1000000,payroll(c))));
 if(wageRoom<=0||feeRoom<0)return{signed:false,message:"Diretoria recusou: orçamento indisponível."};
 const counts={GOL:2,DEF:7,MEI:6,ATA:4},need=(pos: keyof typeof counts)=>counts[pos]-c.squad.filter(p=>p.pos===pos&&!p.injured).length;
 const pool=c.market.filter(p=>p.clubId!==c.clubId&&p.wage<=wageRoom&&!c.squad.some(x=>x.id===p.id)).map(p=>({p,fee:p.clubId==="livre"?0:askingFee(c,p),score:need(p.pos)*8+p.rating+(p.age<=24?3:0)+recruitmentPhilosophyScore(c,p,p.clubId==="livre"?0:askingFee(c,p))})).filter(x=>x.fee<=feeRoom).sort((a,b)=>b.score-a.score).slice(0,8);
 for(const {p,fee} of pool){const result=transferPlayer(c,p.id,p.clubId,c.clubId,{kind:"buy",fee,wage:p.wage,months:24});if(!result.error){Object.assign(c,result.career);return{signed:true,message:"Diretoria contratou "+p.name+" por decisão administrativa simulada."};}}
 return{signed:false,message:"Diretoria recusou: nenhum acordo elegível dentro do orçamento."};
}
