import {addDays,computeTable,type Fixture} from "./career";
import {formatFinished} from "./matchday-formats";
import type {DataPackCompetition} from "./datapack";
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function countryLeagueTier(comp:DataPackCompetition):number{
 if(comp.type!=="league")return 0;
 const code=String(comp.raw["code"]??"").match(/^D([1-9][0-9]*)$/i);if(code)return Number(code[1]);
 const n=norm(comp.name);
 if(/brasileir.*serie a|^premier league$|^bundesliga$|^laliga$|^serie a$|^ligue 1$|^j1 league$|^saudi pro league$|^thai league 1$|^chinese super league$|^persian gulf pro league$/.test(n))return 1;
 if(/brasileir.*serie b|championship|2 bundesliga|laliga hypermotion|^serie b$|^ligue 2$|^j2 league$|^yelo league$|^thai league 2$|^china league one$|^azadegan league$/.test(n))return 2;
 return 0;
}
const continentalPriority=(name:string)=>{const n=norm(name);if(/libertadores/.test(n)&&!/recopa/.test(n))return 0;if(/sul americana|sudamericana/.test(n)&&!/recopa/.test(n))return 1;if(/champions league|champions cup/.test(n)&&!/super|two/.test(n))return 0;if(/europa league|confederation cup|champions league two/.test(n))return 1;if(/conference league|challenge league/.test(n))return 2;return -1;};
export function championOf(rows:Fixture[]):string|undefined{
 const fs=rows.filter(f=>f.competition==="cup"&&f.away!=="BYE");if(!fs.length||rows.some(f=>f.hg==null||f.ag==null))return;
 const annual=fs.filter(f=>f.formatPhase==="Final anual");if(annual.length)return annual.find(f=>f.id?.endsWith("-volta"))?.winner??annual[0]?.winner;
 const final=fs.filter(f=>f.formatPhase==="Final");if(final.length)return final.find(f=>f.id?.endsWith("-volta"))?.winner??(final.length===1?final[0]?.winner:undefined);
 if(fs.some(f=>f.formatPhase))return;
 const last=fs.filter(f=>f.round===Math.max(...fs.map(x=>x.round)));
 return last.find(f=>f.id?.endsWith("-volta"))?.winner??(last.length===1?last[0]?.winner:undefined);
}
export function rankedLeague(comp:DataPackCompetition,rows:Fixture[]):string[]{
 const league=rows.filter(f=>f.competition!=="cup");
 const final=league.filter(f=>f.formatPhase==="Fase decisiva");
 const title=final.filter(f=>f.formatGroup==="Título"),stay=final.filter(f=>f.formatGroup==="Permanência");
 if(title.length&&stay.length){
  const groups=[title,stay].map(fs=>[...new Set(fs.flatMap(f=>[f.home,f.away]))]);
  return groups.flatMap(ids=>computeTable(league,comp.teamIds,comp.rules).filter(r=>ids.includes(r.clubId)).map(r=>r.clubId));
 }
 return computeTable(league,comp.teamIds,comp.rules).map(r=>r.clubId);
}
// The guide does not provide full country coefficient/access lists. Keep the
// installed pack's quota for each country and replace its clubs by earned places.
// Only completed domestic leagues qualify; other countries retain their entrants.
export function renewContinentalPlaces(meta:DataPackCompetition[],oldMeta:DataPackCompetition[],fixtures:Record<string,Fixture[]>,clubCountry:Map<string,string>):void{
 const internationals=meta.filter(x=>x.type==="international"&&continentalPriority(x.name)>=0&&!/super|recopa|leagues cup/i.test(x.name)).sort((a,b)=>continentalPriority(a.name)-continentalPriority(b.name));
 const domestic=oldMeta.filter(x=>countryLeagueTier(x)===1&&x.country);
 const chosenByCountry=new Map<string,Set<string>>();
 for(const league of domestic){
  const rows=fixtures[league.id]??[];if(!rows.length||rows.some(f=>f.hg==null||f.ag==null))continue;
  const country=norm(league.country!),rank=rankedLeague(league,rows);
  const cup=oldMeta.find(x=>x.type==="cup"&&norm(x.country??"")===country&&/^(copa do brasil|copa argentina|fa cup|dfb pokal|copa del rey|coppa italia|coupe de france|taca de portugal|emperor s cup|kings cup|king s cup)$/.test(norm(x.name)));
  const cupWinner=cup?championOf(fixtures[cup.id]??[]):undefined;
  const used=chosenByCountry.get(country)??new Set<string>();chosenByCountry.set(country,used);
  for(const comp of internationals){
   const original=comp.teamIds.slice(),slots=original.filter(id=>norm(clubCountry.get(id)??"")===country);
   if(!slots.length)continue;
   const priority=continentalPriority(comp.name);
   const title=championOf(fixtures[comp.id]??[]);
   const entrants=[...new Set([...(title&&norm(clubCountry.get(title)??"")===country?[title]:[]),...rank.slice(0,priority===0?Math.max(0,slots.length-1):0),...(priority===0&&cupWinner?[cupWinner]:[]),...rank])].filter(id=>!used.has(id)&&norm(clubCountry.get(id)??"")===country).slice(0,slots.length);
   if(entrants.length!==slots.length){slots.forEach(id=>used.add(id));continue;}
   let i=0;const replaced=original.map(id=>slots.includes(id)?entrants[i++]!:id);
   if(new Set(replaced).size!==original.length){slots.forEach(id=>used.add(id));continue;}
   comp.teamIds=replaced;entrants.forEach(id=>used.add(id));
  }
 }
}
export function directExchangeCount(upper:DataPackCompetition,lower:DataPackCompetition):number{
 const n=norm(upper.name),c=norm(upper.country??""),l=norm(lower.name);
 if(/england|inglaterra/.test(c)){
  if(n==="premier league"||/^(efl )?championship$/.test(n))return 3;
  if(/^(efl )?league one$/.test(n))return 4;
  if(/^(efl )?league two$/.test(n))return 2;
 }
 if(/spain|espanha/.test(c)&&n==="laliga")return 3;
 if(/italy|italia/.test(c)&&n==="serie a")return 3;
 if(/^(j1 league|saudi pro league|thai league 1)$/.test(n))return 3;
 if(/^(chinese super league|persian gulf pro league)$/.test(n))return 2;
 if(n==="hnl"&&/prva nl/.test(l))return 1;
 if(n==="austrian bundesliga"&&/2 liga/.test(l))return 1;
 if(/indian super league/.test(n)&&/indian football league/.test(l))return 1;
 return 0;
}

export function relegationPlayoffRule(upper:DataPackCompetition,lower:DataPackCompetition):{direct:number;upperRank:number;lowerRank:number;legs:number}|undefined{
 const n=norm(upper.name),c=norm(upper.country??""),l=norm(lower.name);
 if(/germany|alemanha/.test(c)&&/^(bundesliga|1 bundesliga|2 bundesliga)$/.test(n)&&upper.teamIds.length===18&&/2 bundesliga|3 liga/.test(l))return {direct:2,upperRank:16,lowerRank:3,legs:2};
 if(n==="allsvenskan"&&l==="superettan"&&upper.teamIds.length===16)return {direct:2,upperRank:14,lowerRank:3,legs:2};
 if(n==="primeira liga"&&/liga portugal 2|segunda liga/.test(l)&&upper.teamIds.length===18)return {direct:2,upperRank:16,lowerRank:3,legs:2};
 if(/eliteserien/.test(n)&&/obos ligaen/.test(l)&&upper.teamIds.length===16)return {direct:2,upperRank:14,lowerRank:3,legs:2}; // lower playoff finalist not specified in guide; excluded below
 if(n==="primera divisio"&&/segona divisio/.test(l)&&upper.teamIds.length===10)return {direct:1,upperRank:9,lowerRank:2,legs:2};
 if(n==="qatar stars league"&&/qatari second division/.test(l)&&upper.teamIds.length===12)return {direct:1,upperRank:11,lowerRank:2,legs:1};
 return undefined;
}
export function accessPairs(meta:DataPackCompetition[],fixtures:Record<string,Fixture[]>){
 return meta.filter(x=>countryLeagueTier(x)>0&&x.country).flatMap(upper=>{
  const lower=meta.find(x=>x.country===upper.country&&countryLeagueTier(x)===countryLeagueTier(upper)+1);
  if(!lower||/eliteserien/.test(norm(upper.name)))return [];
  const rule=relegationPlayoffRule(upper,lower);if(!rule)return [];
  const id="access-"+upper.id+"-"+lower.id,ar=fixtures[upper.id]??[],br=fixtures[lower.id]??[];
  if(!ar.length||!br.length)return [];
  const ready=ar.every(f=>f.hg!=null&&f.ag!=null)&&br.every(f=>f.hg!=null&&f.ag!=null)&&formatFinished(upper,ar)&&formatFinished(lower,br);
  const a=rankedLeague(upper,ar),b=rankedLeague(lower,br);
  return [{id,upper,lower,rule,ready,a,b}];
 });
}
export function accessPlayoffFixtures(meta:DataPackCompetition[],fixtures:Record<string,Fixture[]>,date:string):Record<string,Fixture[]>{
 const result:Record<string,Fixture[]>={};
 for(const x of accessPairs(meta,fixtures)){
  if(!x.ready||fixtures[x.id]?.length)continue;
  const home=x.b[x.rule.lowerRank-1],away=x.a[x.rule.upperRank-1];if(!home||!away||home===away)continue;
  const start=addDays([date,...(fixtures[x.upper.id]??[]).map(f=>f.date),...(fixtures[x.lower.id]??[]).map(f=>f.date)].sort().at(-1)??date,3);
  const first:Fixture={id:x.id+(x.rule.legs===2?"-ida":""),home,away,round:1,date:start,competition:"cup",competitionId:x.id,competitionName:"Playoff de permanência · "+x.upper.name,formatPhase:"Acesso/permanência",scheduleSource:"simulated"};
  result[x.id]=x.rule.legs===2?[first,{...first,id:x.id+"-volta",home:away,away:home,round:2,date:addDays(start,7)}]:[first];
 }
 return result;
}
export function accessExchange(pair:ReturnType<typeof accessPairs>[number],rows:Fixture[]):{up:string[];down:string[]}|undefined{
 if(!pair.ready||!rows.length||rows.some(f=>f.hg==null||f.ag==null))return;
 const winner=rows.at(-1)?.winner;if(!winner)return;
 const up=pair.b.slice(0,pair.rule.direct),down=pair.a.slice(-pair.rule.direct);
 const challenger=pair.b[pair.rule.lowerRank-1],incumbent=pair.a[pair.rule.upperRank-1];
 if(winner===challenger){up.push(challenger);down.push(incumbent!);}
 return {up,down};
}
