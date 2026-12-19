import {createNationalTournament,advanceNationalBracket,finishNationalCupFixture,nationalStageLabel,type NationalTournament,type NationalCupFixture} from "./national-tournament";
import type {CareerV2,Player,Pos} from "./career";
import {addDays,aiSquad,bestEleven,teamRating,seeded} from "./career";
import {dataPackClubDirectory} from "./datapack";
import {CLUBS} from "./clubs";
import {allFixtures} from "./seasons";
import {simulateMatch} from "@/lib/career/simulation";
import {profession} from "./professional-career";
import {matchLoad,quickMatchEnergy} from "./manager-systems";
import {storeWorldCondition,conditionAt} from "./world-condition";
export const COUNTRIES=["Brasil","Argentina","Uruguai","Colômbia","Bolívia","Chile","Equador","Paraguai","Peru","Venezuela","Portugal","Espanha","França","Inglaterra","Alemanha","Itália"] as const;
export type NationalCountry=typeof COUNTRIES[number];
const normalize=(x:string)=>x.normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim().toLowerCase();
const aliases:Record<NationalCountry,string[]>={Brasil:["brasil","brazil","br","bra"],Argentina:["argentina","ar","arg"],Uruguai:["uruguai","uruguay","uy","uru"],"Colômbia":["colombia","co","col"],"Bolívia":["bolivia","bo","bol"],Chile:["chile","cl","chi"],Equador:["equador","ecuador","ec","ecu"],Paraguai:["paraguai","paraguay","py","par"],Peru:["peru","pe","per"],Venezuela:["venezuela","ve","ven"],Portugal:["portugal","pt","por"],Espanha:["espanha","spain","espana","es","esp"],"França":["franca","france","fr","fra"],Inglaterra:["inglaterra","england","eng"],Alemanha:["alemanha","germany","deutschland","de","ger"],"Itália":["italia","italy","it","ita"]};
export const nationalityMatches=(v:string|undefined,country:NationalCountry)=>!!v&&aliases[country].includes(normalize(v));
export type NationalJob={tournament?:NationalTournament;tournamentHistory?:{year:string;name:string;champion?:NationalCountry;stage:NationalTournament["stage"]}[];cupAttemptYear?:string;country:NationalCountry;since:string;until:string;selected:string[];formation:"4-3-3"|"4-4-2"|"4-2-3-1";fixtures:{date:string;opponent:NationalCountry;status:"scheduled"|"played"|"unavailable";score?:[number,number]}[];lastYear?:string;history:{date:string;opponent:NationalCountry;score:[number,number]}[]};
export type NationalCareer={offer?:{country:NationalCountry;expires:string};job?:NationalJob;lastReview?:string;past:{country:NationalCountry;since:string;until:string;matches:number}[]};
export function nationalCareer(c:CareerV2):NationalCareer{return c.nationalCareer??{past:[]};}
function store(c:CareerV2){return c.nationalCareer??=nationalCareer(c);}
export function nationalPool(c:CareerV2,country:NationalCountry){
 const dir=dataPackClubDirectory(),ids=dir.filter(x=>nationalityMatches(x.country,country)).sort((a,b)=>b.club.rating-a.club.rating).slice(0,24).map(x=>x.id);
 if(country==="Brasil"&&!ids.length)ids.push(...CLUBS.slice(0,24).map(x=>x.id));
 const players=[...c.squad,...Object.values(c.otherSquads??{}).flat(),...c.market,...ids.filter(id=>id!==c.clubId).flatMap(id=>aiSquad(c,id))];
 const known=new Map<string,Player>();for(const p of players){if(!p||!nationalityMatches(p.nationality,country)||p.clubId==="livre")continue;if(p.clubId!==c.clubId&&c.otherSquads?.[p.clubId]&&!c.otherSquads[p.clubId]!.some(x=>x.id===p.id))continue;known.set(p.id,p);}
 return [...known.values()].map(p=>p.clubId===c.clubId?c.squad.find(x=>x.id===p.id)??p:conditionAt(c,p)).filter(p=>!p.injured).sort((a,b)=>b.rating-a.rating);
}
function choose(pool:Player[]){const quota:Record<Pos,number>={GOL:3,DEF:8,MEI:7,ATA:5};return (Object.keys(quota) as Pos[]).flatMap(pos=>pool.filter(p=>p.pos===pos).slice(0,quota[pos])).map(p=>p.id);}
export function acceptNationalOffer(c:CareerV2){const offer=nationalCareer(c).offer;if(!offer||offer.expires<c.date||nationalCareer(c).job)return{career:c,error:"Convite indisponível."};const pool=nationalPool(c,offer.country);if(bestEleven(pool).length!==11)return{career:c,error:"Não há atletas suficientes com nacionalidade identificada."};const n=structuredClone(c),s=store(n);s.job={country:offer.country,since:c.date,until:addDays(c.date,1460),selected:choose(pool),formation:"4-3-3",fixtures:[],history:[]};delete s.offer;planNational(n,s.job);return{career:n};}
export function setCallup(c:CareerV2,id:string){const job=nationalCareer(c).job;if(!job)return{career:c,error:"Nenhuma seleção ativa."};const included=job.selected.includes(id);if(!included&&(job.selected.length>=23||!nationalPool(c,job.country).some(p=>p.id===id)))return{career:c,error:"Atleta inelegível ou limite de 23 convocados."};const n=structuredClone(c),j=store(n).job!;j.selected=included?j.selected.filter(x=>x!==id):[...j.selected,id];return{career:n};}
export function autoCallup(c:CareerV2){const j=nationalCareer(c).job;if(!j)return{career:c,error:"Nenhuma seleção ativa."};const n=structuredClone(c);store(n).job!.selected=choose(nationalPool(c,j.country));return{career:n};}
export function nationalFormation(c:CareerV2,formation:NationalJob["formation"]){if(!nationalCareer(c).job)return{career:c,error:"Nenhuma seleção ativa."};const n=structuredClone(c);store(n).job!.formation=formation;return{career:n};}
export function resignNational(c:CareerV2){const j=nationalCareer(c).job;if(!j)return{career:c,error:"Nenhuma seleção ativa."};const n=structuredClone(c),s=store(n);s.past.push({country:j.country,since:j.since,until:c.date,matches:j.history.length});delete s.job;return{career:n};}
function planNational(c:CareerV2,j:NationalJob){const year=c.date.slice(0,4);if(j.lastYear===year)return;j.lastYear=year;const rng=seeded("national-calendar:"+j.country+":"+year),opponents=COUNTRIES.filter(x=>x!==j.country),dates=["03-24","06-12","09-10","11-15"];j.fixtures=[...j.fixtures.filter(f=>f.status==="scheduled"&&f.date>=c.date),...dates.map(d=>year+"-"+d).filter(d=>d>c.date).map(date=>({date,opponent:opponents[Math.floor(rng()*opponents.length)]!,status:"scheduled" as const}))];}
export function tickNationalCareer(c:CareerV2){
 const s=store(c),job=s.job;if(s.offer&&s.offer.expires<c.date)delete s.offer;
 if(!job){if(!s.offer&&c.date.endsWith("-01")&&s.lastReview!==c.date){s.lastReview=c.date;const rep=profession(c).coachRep;if(rep>=55&&seeded("national-offer:"+c.manager+":"+c.date)()<.25){const r=seeded("national-country:"+c.date+":"+c.manager),country=COUNTRIES[Math.floor(r()*COUNTRIES.length)]!;if(bestEleven(nationalPool(c,country)).length===11){s.offer={country,expires:addDays(c.date,30)};c.news.unshift({id:"national-offer-"+c.date,date:c.date,kind:"info",title:"Convite de seleção nacional",body:country+" · Proposta de trabalho fictícia, compatível com o cargo de clube nesta fase."});}}}return;}
 if(c.date>job.until){s.past.push({country:job.country,since:job.since,until:c.date,matches:job.history.length});delete s.job;return;}
 planNational(c,job);
 tickNationalTournament(c,job);
 const match=job.fixtures.find(f=>f.status==="scheduled"&&f.date<=c.date);if(!match)return;
 const busy=new Set(allFixtures(c).filter(f=>f.date===c.date).flatMap(f=>[f.home,f.away]));
 const own=nationalPool(c,job.country).filter(p=>job.selected.includes(p.id)&&!busy.has(p.clubId)),opponents=nationalPool(c,match.opponent).filter(p=>!busy.has(p.clubId));
 const xi=bestEleven(own,job.formation),rival=bestEleven(opponents,"4-3-3");
 if(xi.length<11||rival.length<11){match.status="unavailable";c.news.unshift({id:"national-cancel-"+match.date,date:c.date,kind:"info",title:"Amistoso não realizado",body:"Atletas com nacionalidade identificada ou calendário livre insuficientes. Nenhum resultado inventado."});return;}
 const result=simulateMatch(teamRating(xi,job.formation),teamRating(rival,"4-3-3"),"national:"+match.date+":"+job.country+":"+match.opponent);match.score=[result.homeGoals,result.awayGoals];match.status="played";job.history.push({date:match.date,opponent:match.opponent,score:match.score});
 for(const p of [...xi,...rival]){const updated={...p,energy:quickMatchEnergy(p,90),fatigue:matchLoad(p,90)};if(p.clubId===c.clubId)c.squad=c.squad.map(x=>x.id===p.id?updated:x);else storeWorldCondition(c,updated,c.date);}
 const p=c.profession??=profession(c);p.coachRep=Math.max(0,Math.min(100,p.coachRep+(result.homeGoals>result.awayGoals?.8:result.homeGoals===result.awayGoals?.1:-.3)));
 c.news.unshift({id:"national-result-"+match.date,date:c.date,kind:"result",title:job.country+" "+match.score.join(" x ")+" "+match.opponent,body:"Amistoso internacional fictício · resultado da carreira."});
}

/** Competition fixtures are independent of club fixtures. No missing roster is
 * replaced by an invented national team; a blocked fixture retries for seven days. */
function tickNationalTournament(c:CareerV2,j:NationalJob){
 const year=c.date.slice(0,4);
 if(j.cupAttemptYear!==year&&c.date>=year+"-02-01"){
  j.cupAttemptYear=year;
  if(j.tournament){const old=j.tournament;(j.tournamentHistory??=[]).push({year:old.year,name:old.name,...(old.champion?{champion:old.champion}:{}),stage:old.stage==="completed"?"completed":"incomplete"});delete j.tournament;}
  if(c.date<=year+"-03-01"){
   const south:NationalCountry[]=["Brasil","Argentina","Uruguai","Colômbia","Bolívia","Chile","Equador","Paraguai","Peru","Venezuela"],regional=south.includes(j.country)?south:COUNTRIES.filter(x=>!south.includes(x));
   const global=Number(year)%4===2, candidates=global?[...COUNTRIES]:regional;
   const eligible=candidates.filter(country=>bestEleven(nationalPool(c,country)).length===11);
   const upcoming=createNationalTournament(year,j.country,eligible,global?"Copa mundial simulada":"Copa continental simulada");if(upcoming)j.tournament=upcoming;
   if(j.tournament)j.fixtures=j.fixtures.filter(f=>f.status!=="scheduled"||!f.date.startsWith(year));
  }
 }
 const t=j.tournament;if(!t||t.stage==="completed"||t.stage==="incomplete")return;
 const due=t.fixtures.filter(f=>f.status==="scheduled"&&f.date<=c.date);if(!due.length){advanceNationalBracket(t);return;}
 const busy=new Set(allFixtures(c).filter(f=>f.date===c.date).flatMap(f=>[f.home,f.away]));
 const cache=new Map<NationalCountry,Player[]>(),lineup=(country:NationalCountry)=>{
  if(!cache.has(country)){const pool=nationalPool(c,country).filter(p=>!busy.has(p.clubId)&&(country!==j.country||j.selected.includes(p.id)));cache.set(country,bestEleven(pool,country===j.country?j.formation:"4-3-3"));}
  return cache.get(country)!;
 };
 for(const f of due){
  const h=lineup(f.home),a=lineup(f.away);
  if(h.length!==11||a.length!==11){f.attempts=(f.attempts??0)+1;if(f.attempts>=7)f.status="unavailable";else f.date=addDays(c.date,1);continue;}
  const result=simulateMatch(teamRating(h,f.home===j.country?j.formation:"4-3-3"),teamRating(a,f.away===j.country?j.formation:"4-3-3"),f.id);
  const score:[number,number]=[result.homeGoals,result.awayGoals],winner=seeded(f.id+":tiebreak")()<.5?f.home:f.away;
  finishNationalCupFixture(f,score,winner);
  for(const p of [...h,...a]){const updated={...p,energy:quickMatchEnergy(p,90),fatigue:matchLoad(p,90)};if(p.clubId===c.clubId)c.squad=c.squad.map(x=>x.id===p.id?updated:x);else storeWorldCondition(c,updated,c.date);}
  if(f.home===j.country||f.away===j.country){const own=f.home===j.country?score:[score[1],score[0]] as [number,number],opp=f.home===j.country?f.away:f.home;j.history.push({date:c.date,opponent:opp,score:own});const p=c.profession??=profession(c);p.coachRep=Math.max(0,Math.min(100,p.coachRep+(own[0]>own[1]?.8:own[0]===own[1]?.1:-.3)));c.news.unshift({id:f.id,date:c.date,kind:"result",title:f.home+" "+score.join(" x ")+" "+f.away,body:t.name+" · "+nationalStageLabel[f.stage]+(score[0]===score[1]&&f.winner?" · Desempate: "+f.winner:"")});}
 }
 advanceNationalBracket(t);
 if(j.tournament?.stage==="completed")c.news.unshift({id:t.id+"-champion",date:c.date,kind:"result",title:"Campeão internacional: "+t.champion,body:t.name+" · Competição fictícia da carreira."});
}
