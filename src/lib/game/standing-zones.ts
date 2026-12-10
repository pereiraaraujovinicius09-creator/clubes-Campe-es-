import type {CareerV2,Fixture,Row} from "./career";
import type {DataPackCompetition} from "./datapack";
import {championOf,countryLeagueTier,directExchangeCount,relegationPlayoffRule} from "./competition-qualification";
import {formatFinished,isLibertadores,isSudamericana,libSeeds,matchdayFormat} from "./matchday-formats";
export type Zone="champion"|"lib"|"pre"|"sul"|"reb"|"promotion"|"playoff"|"uefa"|"europa"|"conference"|"qualify";
export const ZONE_LABEL:Record<Zone,string>={champion:"Campeão",lib:"Libertadores",pre:"Pré-Libertadores",sul:"Sul-Americana",reb:"Rebaixamento",promotion:"Acesso direto",playoff:"Playoff",uefa:"Champions League",europa:"Europa League",conference:"Conference League",qualify:"Classificação à próxima fase"};
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export const fixtureCompetition=(f:Fixture)=>f.competitionId??(f.competition==="cup"?"cup":f.division??"A");
export function confirmedCompetitionGroups(c:CareerV2,fixtures:Fixture[],historical=false):[string,Fixture[]][]{
 const groups=new Map<string,Fixture[]>();
 for(const f of fixtures){const id=fixtureCompetition(f);const rows=groups.get(id)??[];rows.push(f);groups.set(id,rows);}
 if(!historical)for(const comp of c.seasonState?.competitionMeta??[])if(comp.type!=="national"&&comp.teamIds.includes(c.clubId)&&!groups.has(comp.id))groups.set(comp.id,[]);
 return [...groups].filter(([id,rows])=>{
  if(rows.some(f=>f.home===c.clubId||f.away===c.clubId))return true;
  if(historical)return false;
  const meta=c.seasonState?.competitionMeta?.find(x=>x.id===id);
  // Current-season membership includes seeded clubs awaiting their entry phase.
  // Never use the original DataPack directory, which may be stale after rollover.
  return (c.seasonState?.divisions[id]?.includes(c.clubId)??false)||!!meta?.teamIds.includes(c.clubId);
 });
}
export type ZoneMark={zone:Zone;label:string};
export function standingZones(c:CareerV2,id:string,table:Row[],rows:Fixture[],group?:string,phase?:string,historical=false):Record<string,ZoneMark[]>{
 const result:Record<string,ZoneMark[]>={};
 if(!table.length)return result;
 const meta=c.seasonState?.competitionMeta??[],comp=meta.find(x=>x.id===id),name=norm(comp?.name??rows[0]?.competitionName??"");
 const mark=(pos:number,zone:Zone)=>{const club=table[pos-1]?.clubId;if(!club)return;const list=result[club]??=[];if(!list.some(x=>x.zone===zone))list.push({zone,label:ZONE_LABEL[zone]});};
 const completed=rows.length>0&&rows.every(f=>f.hg!=null&&f.ag!=null)&&(!comp||formatFinished(comp,rows));
 const winner=completed?championOf(rows):undefined;
 const isBrazilA=/brasileir.*serie a|serie a.*brasileir/.test(name)||id==="1410"||(!comp&&id==="A");
 const isBrazilB=/brasileir.*serie b|serie b.*brasileir/.test(name)||id==="1420";
 const isBrazilC=/brasileir.*serie c|serie c.*brasileir/.test(name)||id==="1424";
 const isBrazilD=/brasileir.*serie d|serie d.*brasileir/.test(name)||id==="13200";
 const p=comp?matchdayFormat(comp):undefined;
 // Never label a group leader a competition champion while a final is still required.
 if(completed&&!group&&(!comp||comp.type==="league")&&!p?.seasonal&&!p?.split&&!p?.groups&&!p?.advance&&!p?.swiss&&!p?.mls)mark(1,"champion");
 if(completed&&group==="Título")mark(1,"champion");
 if(winner&&table.some(r=>r.clubId===winner))mark(table.findIndex(r=>r.clubId===winner)+1,"champion");
 if(group){
  if(isBrazilC&&phase==="Fase decisiva"){mark(1,"promotion");mark(2,"promotion");}
  else if(isBrazilC&&phase==="Fase regular"){/* regular stage has one table */}
  else if(group!=="Título"&&group!=="Permanência"&&group!=="Intermediário"){
   if(p?.advance&&!p.mls)for(let i=1;i<=p.advance;i++)mark(i,"qualify");
   if(p?.mls&&group!=="Interconferência")for(let i=1;i<=8;i++)mark(i,"qualify");
  }
  if(group!=="Permanência")return result;
 }
 if(!group&&(p?.groups||p?.split)&&!(isBrazilC&&phase==="Fase regular"))return result;
 if(isBrazilA&&table.length===20&&!group){
  // Base projection: the document does not state national quotas. Prefer the
  // installed pack's confirmed slots; use the simulation's 4+2+6 default when absent.
  const domestic=new Set(comp?.teamIds??table.map(r=>r.clubId));
  const countryIds=new Set(meta.filter(x=>x.type==="league"&&x.country===comp?.country).flatMap(x=>x.teamIds));domestic.forEach(x=>countryIds.add(x));
  const lib=meta.find(isLibertadores),sul=meta.find(isSudamericana);
  const libCount=lib?.teamIds.filter(x=>countryIds.has(x)).length??0;
  const directCount=lib?.teamIds.length===47?libSeeds(lib).direct.filter(x=>countryIds.has(x)).length:0;
  const direct=libCount?Math.min(libCount,directCount||Math.max(0,libCount-2)):4;
  const total=libCount||6;
  const sulCount=sul?.teamIds.filter(x=>countryIds.has(x)).length||6;
  for(let i=1;i<=direct;i++)mark(i,"lib");
  for(let i=direct+1;i<=total;i++)mark(i,"pre");
  for(let i=total+1;i<=Math.min(total+sulCount,table.length-4);i++)mark(i,"sul");
  for(let i=table.length-3;i<=table.length;i++)mark(i,"reb");
  return result;
 }
 if(isBrazilB&&!group&&table.length===20){for(let i=1;i<=2;i++)mark(i,"promotion");for(let i=3;i<=6;i++)mark(i,"playoff");for(let i=17;i<=20;i++)mark(i,"reb");return result;}
 if(isBrazilC&&!group&&table.length===24){for(let i=1;i<=8;i++)mark(i,"qualify");for(let i=19;i<=24;i++)mark(i,"reb");return result;}
 if(isBrazilD)return result;
 if(!comp){if(id==="B"&&table.length===20)for(let i=1;i<=4;i++)mark(i,"promotion");return result;}
 if(comp.type==="international"){
  if(p?.swiss&&!p.regionalSwiss){for(let i=1;i<=8;i++)mark(i,"qualify");for(let i=9;i<=24;i++)mark(i,"playoff");}
  return result;
 }
 if(comp.type!=="league")return result;
 const tier=countryLeagueTier(comp),same=meta.filter(x=>x.type==="league"&&x.country===comp.country&&x.id!==id);
 const upper=same.find(x=>countryLeagueTier(x)===tier-1),lower=same.find(x=>countryLeagueTier(x)===tier+1);
 if(!historical&&lower){
  const access=relegationPlayoffRule(comp,lower),count=access?.direct??(directExchangeCount(comp,lower)||comp.rules?.relegation||0);
  for(let i=table.length-count+1;i<=table.length;i++)mark(i,"reb");
  if(access)mark(group==="Permanência"?table.length-access.direct:access.upperRank,"playoff");
 }else if(comp.rules?.relegation&&tier>0)for(let i=table.length-comp.rules.relegation+1;i<=table.length;i++)mark(i,"reb");
 if(!group&&upper&&tier>1){
  const access=relegationPlayoffRule(upper,comp),count=access?.direct??(directExchangeCount(upper,comp)||comp.rules?.promotion||0);
  const direct=p?.promotionPairs?p.direct??0:count;
  for(let i=1;i<=direct;i++)mark(i,"promotion");
  if(p?.promotionPairs){for(const pos of new Set([...(p.preliminary??[]).flat(),...p.promotionPairs.flat()]))if(pos>direct)mark(pos,"playoff");}
  else if(access)mark(access.lowerRank,"playoff");
 }
 if(!group&&tier===1&&comp.country){
  const local=new Set(comp.teamIds);
  const european=meta.filter(x=>x.type==="international"&&!/afc|caf|concacaf|ofc|super/.test(norm(x.name))).map(x=>({comp:x,zone:/conference league/.test(norm(x.name))?"conference":/europa league/.test(norm(x.name))?"europa":/champions league/.test(norm(x.name))?"uefa":undefined})).filter(x=>x.zone).sort((a,b)=>["uefa","europa","conference"].indexOf(a.zone!)-["uefa","europa","conference"].indexOf(b.zone!));
  let cursor=1;for(const x of european){const slots=x.comp.teamIds.filter(id=>local.has(id)).length;for(let i=0;i<slots&&cursor<=table.length;i++)mark(cursor++,x.zone as Zone);}
 }
 return result;
}
