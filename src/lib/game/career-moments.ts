import type {CareerV2,Fixture,Player} from "./career";
import {computeTable,nextFixture} from "./career";
import {allFixtures,careerClub,divisionOf,seasonFinished} from "./seasons";
import {calculateAwards,type AnnualAwards} from "./annual-awards";
import {championOf,rankedLeague} from "./competition-qualification";
import {formatFinished,matchdayFormat} from "./matchday-formats";
import {standingZones} from "./standing-zones";
export const STAR_RATING=85;
export const isStar=(p:Pick<Player,"rating">)=>p.rating>=STAR_RATING;
export type CareerMoment={id:string;clubId?:string;kind:"departure"|"intro"|"press"|"signing"|"sale"|"advance"|"champion"|"awards";date:string;title:string;detail:string;player?:string;competition?:string;awards?:AnnualAwards};
const own=(c:CareerV2,f:Fixture)=>f.home===c.clubId||f.away===c.clubId;
const key=(f:Fixture)=>f.competitionId??(f.competition==="cup"?"cup":f.division??"A");
const phase=(f:Fixture)=>f.formatPhase??"Fase "+f.round;
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function fixturesByCompetition(c:CareerV2){const m=new Map<string,Fixture[]>();for(const f of allFixtures(c)){const id=key(f),rows=m.get(id)??[];rows.push(f);m.set(id,rows);}return m;}
function title(c:CareerV2,id:string,rows:Fixture[]){return c.seasonState?.competitionMeta?.find(x=>x.id===id)?.name??rows[0]?.competitionName??(id==="cup"?"Copa":id==="A"?"Série A":"Campeonato");}
function champions(c:CareerV2,groups:Map<string,Fixture[]>){
 const result=new Set<string>();
 for(const [id,rows] of groups){
  if(!rows.length||!rows.some(f=>own(c,f))||rows.some(f=>f.hg==null||f.ag==null))continue;
  const meta=c.seasonState?.competitionMeta?.find(x=>x.id===id),p=meta?matchdayFormat(meta):undefined;
  if(meta&&!formatFinished(meta,rows))continue;
  if(rows.some(f=>f.competition==="cup")){
   if(championOf(rows)===c.clubId&&!p?.promotionPairs)result.add(id);
  }else if((!p?.groups&&!p?.seasonal&&!p?.split&&!p?.advance&&!p?.swiss&&!p?.mls)||p?.split&&!p.qualify){
   const ids=c.seasonState?.divisions[id]??meta?.teamIds??[...new Set(rows.flatMap(f=>[f.home,f.away]))];
   const winner=meta?rankedLeague(meta,rows)[0]:computeTable(rows,ids)[0]?.clubId;
   if(winner===c.clubId)result.add(id);
  }
 }
 return result;
}
export function queueMoments(before:CareerV2|null,next:CareerV2,showScenes=true):CareerV2{
 const state=next.moments??{initialized:false,pending:[],seen:[]};
 const pending=[...state.pending],seen=new Set(state.seen),ids=new Set([...seen,...pending.map(e=>e.id)]);
 const add=(e:CareerMoment)=>{if(!ids.has(e.id)){pending.push(e);ids.add(e.id);}};
 const groups=fixturesByCompetition(next);
 if(!state.initialized&&!allFixtures(next).some(f=>own(next,f)&&f.hg!=null&&f.away!=="BYE"))add({id:"intro",kind:"intro",date:next.date,title:"Apresentação do novo técnico",detail:"Primeira coletiva à frente de "+careerClub(next,next.clubId).name+"."});
 if(before){
   const previous=before.profession?.history.length??0;
   const entries=next.profession?.history??[];
   for(const [i,entry] of entries.slice(previous).entries()){
     if(entry.reason==="Renúncia parcial")continue;
     add({id:"departure-"+entry.clubId+"-"+entry.until+"-"+(previous+i),kind:"departure",clubId:entry.clubId,date:entry.until,title:"Despedida do clube",detail:entry.reason||"Fim de contrato"});
   }
   if(before.clubId!==next.clubId&&state.initialized){
     add({id:"arrival-"+next.clubId+"-"+next.date+"-"+entries.length,kind:"intro",date:next.date,title:"Apresentação no novo clube",detail:careerClub(next,next.clubId).name});
   }
 }
 if(before&&before.season===next.season&&before.clubId===next.clubId){
  const previous=fixturesByCompetition(before),oldChamp=champions(before,previous);
  for(const id of champions(next,groups))if(!oldChamp.has(id)){const name=title(next,id,groups.get(id)!);add({id:next.season+"|champion|"+id,kind:"champion",date:next.date,title:"É CAMPEÃO!",detail:name+" · Temporada "+next.season,competition:name});}
  for(const [id,rows] of groups){
   const old=previous.get(id)??[],oldPhases=new Set(old.filter(f=>own(before,f)).map(phase));
   if(!old.length||!rows.some(f=>f.hg!=null&&f.ag!=null&&f.away!=="BYE"))continue;
   const newStages=[...new Set(rows.filter(f=>own(next,f)&&f.formatPhase&&f.hg==null).map(phase))].filter(p=>!oldPhases.has(p)&&/oitavas|quartas|semi|final|playoff|decisiva|repescagem|fase regular|pre.libertadores [23]|eliminatoria/i.test(norm(p)));
   for(const p of newStages){const name=title(next,id,rows);add({id:next.season+"|advance|"+id+"|"+p,kind:"advance",date:next.date,title:"CLASSIFICADO!",detail:name+" · "+p,competition:name});}
  }
 }
 if(before){
  const oldTransfers=new Set((before.transferHistory??[]).map(t=>t.id));
  const top=[...before.squad].sort((a,b)=>b.rating-a.rating).slice(0,3).map(p=>p.id);
  for(const tr of next.transferHistory??[]){
   if(oldTransfers.has(tr.id)||tr.kind!=="buy")continue;
   const p=next.squad.find(x=>x.id===tr.playerId)??before.squad.find(x=>x.id===tr.playerId);
   if(!p)continue;
   if(tr.to===next.clubId&&isStar(p))add({id:"signing|"+tr.id,kind:"signing",date:next.date,title:"Apresentação de uma estrela",detail:"Reforço confirmado · GER "+p.rating,player:p.name});
   if(tr.from===next.clubId&&(p.rating>=80||top.includes(p.id)))add({id:"sale|"+tr.id,kind:"sale",date:next.date,title:"Saída de jogador importante",detail:p.name+" foi negociado com "+careerClub(next,tr.to).name+".",player:p.name});
  }
 }
 const f=nextFixture(next);
 const awardYear=before&&before.season!==next.season?before.season:!f&&seasonFinished(next)?next.season:undefined;
 if(awardYear&&!ids.has(awardYear+"|awards")){
  const source=awardYear===next.season?next:before!;
  const award=next.annualAwards?.[awardYear]??calculateAwards(source,allFixtures(source));
  if(award.ball||award.keeper||award.boot){
   next={...next,annualAwards:{...next.annualAwards,[awardYear]:award}};
   add({id:awardYear+"|awards",kind:"awards",date:next.date,title:"GALA DO FUTEBOL",detail:"Premiação da temporada "+awardYear,awards:award});
  }
 }
 if(f&&next.date>=f.date){
  const id=key(f),rows=groups.get(id)??[],meta=next.seasonState?.competitionMeta?.find(x=>x.id===id),opponent=f.home===next.clubId?f.away:f.home;
  const name=title(next,id,rows),p=norm(phase(f));let reason="";
  if(f.competition==="cup"&&(/semifinal|^final$|final anual|final de acesso/.test(p)||!f.formatPhase&&rows.filter(x=>x.round===f.round&&x.competition==="cup").length<=2)){
   reason=/semi/.test(p)||!f.formatPhase&&rows.filter(x=>x.round===f.round&&x.competition==="cup").length===2?"Semifinal":"Decisão";
  }
  else if(f.competition!=="cup"&&id===divisionOf(next)){
   const league=rows.filter(x=>x.competition!=="cup"),members=next.seasonState?.divisions[id]??meta?.teamIds??[];
   const table=computeTable(league,members.length?members:[...new Set(league.flatMap(x=>[x.home,x.away]))],meta?.rules),mine=table.find(r=>r.clubId===next.clubId),other=table.find(r=>r.clubId===opponent);
   const remaining=league.filter(x=>own(next,x)&&x.hg==null).length;
   if(mine&&other&&mine.p>=5&&remaining<=8){
    const zones=standingZones(next,id,table,rows);
    const risk=table.filter(r=>zones[r.clubId]?.some(z=>z.zone==="reb"));
    const qual=table.filter(r=>zones[r.clubId]?.some(z=>["lib","pre","sul","promotion","playoff","uefa","europa","conference","qualify"].includes(z.zone)));
    const near=(list:typeof table)=>list.length>0&&Math.abs(mine.pts-list.at(-1)!.pts)<=6&&Math.abs(other.pts-mine.pts)<=6;
    if(risk.length&&Math.abs(mine.pts-risk[0]!.pts)<=6&&Math.abs(other.pts-risk[0]!.pts)<=6)reason="Confronto na luta contra o rebaixamento";
    else if(near(qual))reason="Disputa por vaga ou acesso";
    else if(remaining<=3&&table[0]&&table[0].pts-mine.pts<=3*remaining)reason="Disputa pelo título";
   }
  }
  if(reason)add({id:next.season+"|press|"+id+"|"+(f.id??f.round+"|"+f.home+"|"+f.away),kind:"press",date:next.date,title:reason,detail:name+" · "+careerClub(next,opponent).name,competition:name});
 }
 return {...next,moments:{initialized:true,pending:showScenes?pending:[],seen:[...new Set([...seen,...(showScenes?[]:pending.map(e=>e.id))])]}};
}
export function dismissMoment(c:CareerV2,id:string,answer?:string):CareerV2{
 const state=c.moments;if(!state)return c;
 const e=state.pending.find(x=>x.id===id);if(!e)return c;
 const news=answer?[{id:"press-"+id,date:c.date,kind:"info" as const,title:e.title,body:answer},...(c.news??[])].slice(0,40):c.news;
 return {...c,news,moments:{...state,pending:state.pending.filter(x=>x.id!==id),seen:[...new Set([...state.seen,id])]}};
}
