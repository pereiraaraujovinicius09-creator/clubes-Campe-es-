import {addDays,computeTable,type Fixture} from "./career";
import type {DataPackCompetition} from "./datapack";
import {roundRobin} from "./seasons";
// Profiles from the supplied MATCHDAY 2026/27 guide. Match counts gate activation;
// incomplete memberships retain their existing calendar instead of inventing clubs.
type Format={turns:number;groups?:number;split?:number[];splitTurns?:number;qualify?:number;swiss?:number;advance?:number;legs?:number;finalLegs?:number;promotionPairs?:number[][]};
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function matchdayFormat(comp:DataPackCompetition,ids=comp.teamIds):Format|undefined{
 const n=norm(comp.name),country=norm(comp.country??""),size=ids.length;
 if(comp.type==="league"){
  if(size===24&&/brasileir.*serie c|serie c.*brasileir/.test(n))return {turns:1,split:[4,4],splitTurns:2,qualify:8};
  if(size===20&&/brasileir.*serie b|serie b.*brasileir/.test(n))return {turns:2,promotionPairs:[[3,6],[4,5]],legs:2};
  if(size===96&&/brasileir.*serie d|serie d.*brasileir/.test(n))return {turns:2,groups:16,advance:4,legs:2,finalLegs:1};
  if(size===12&&/scottish premiership|swiss super league/.test(n))return {turns:3,split:[6,6],splitTurns:1};
  if(size===12&&/austrian bundesliga|danish superliga|nike liga/.test(n))return {turns:2,split:[6,6],splitTurns:2};
  if(size===12&&/besta deild karla/.test(n))return {turns:2,split:[6,6],splitTurns:1};
  if(size===10&&/primera divisio|armenian premier league|meistaradeildin|ykkosliiga/.test(n))return {turns:3};
  if(size===12&&/^(nb i|nb1)$|misli premyer liqasi/.test(n))return {turns:3};
  if(size===10&&/hnl|prvaliga|meistriliiga|erovnuli liga$|latvijas virsliga|a lyga|montenegrin first league|scottish championship|scottish league one|swiss challenge league/.test(n))return {turns:4};
  if(size===10&&/premier division|first division/.test(n)&&/ireland|irlanda/.test(country))return {turns:4};
  if(size===10&&/wwin league|first league/.test(n)&&/bosnia|macedonia/.test(country))return {turns:4};
  if(size===48&&/national league north|national league south/.test(n))return {turns:2,groups:2};
  if(size===40&&/primera federacion/.test(n))return {turns:2,groups:2};
  if(size===90&&/segunda federacion/.test(n))return {turns:2,groups:5};
  if(size===60&&/serie c/.test(n)&&/italy|italia/.test(country))return {turns:2,groups:3};
  if(size===162&&/serie d/.test(n)&&/italy|italia/.test(country))return {turns:2,groups:9};
  if(size===28&&/postnord/.test(n))return {turns:2,groups:2};
  if(size===32&&/^ettan/.test(n))return {turns:2,groups:2};
  if(size===36&&/2 lig/.test(n)&&/turkey|turquia/.test(country))return {turns:2,groups:2};
  if(size===20&&/liga 3/.test(n)&&/portugal/.test(country))return {turns:2,groups:2};
 }
 if(comp.type==="international"){
  if(size===36&&/champions league|europa league|conference league/.test(n)&&!/afc|caf|concacaf|ofc|asia|africa/.test(n))return {turns:1,swiss:/conference/.test(n)?6:8,legs:2,finalLegs:1};
  if(size===32&&/libertadores/.test(n))return {turns:2,groups:8,advance:2,legs:2,finalLegs:1};
  if(size===32&&/afc.*champions league two/.test(n))return {turns:2,groups:8,advance:2,legs:2,finalLegs:1};
  if(size===8&&/ofc.*champions league/.test(n))return {turns:1,groups:2,advance:2,legs:1,finalLegs:1};
 }
 if(comp.type==="cup"&&size===16&&/copa pacena|copa de la liga/.test(n)&&/bolivia|equador|ecuador/.test(country))return {turns:1,groups:4,advance:2,legs:1,finalLegs:1};
 return undefined;
}
export function repeatedLeague(ids:string[],year:string,id:string,start:string,turns:number):Fixture[]{
 const span=ids.length-1+ids.length%2,one=roundRobin(ids,year,id,start).filter(f=>f.round<=span);
 return Array.from({length:turns},(_,t)=>one.map(f=>({...f,round:f.round+t*span,date:addDays(start,(f.round-1+t*span)*7),...(t%2?{home:f.away,away:f.home}:{})}))).flat();
}
export function leaguePhase(ids:string[],id:string,start:string,games:number):Fixture[]{
 if(ids.length%2||games%2||games>=ids.length)return [];
 // Balanced cyclic draw: distinct opponents, equal home and away counts.
 return Array.from({length:games/2},(_,k)=>ids.map((home,i):Fixture=>({home,away:ids[(i+k+1)%ids.length]!,round:k+1,date:addDays(start,k*7),division:id,competition:"league",scheduleSource:"simulated"}))).flat();
}
function tag(rows:Fixture[],comp:DataPackCompetition,phase:string,group?:string):Fixture[]{return rows.map((f,i)=>({...f,id:comp.id+"-"+phase+"-"+(group??"all")+"-"+i,competitionId:comp.id,competitionName:comp.name,division:comp.id,formatPhase:phase,...(group?{formatGroup:group}:{})}));}
export function initialFormat(comp:DataPackCompetition,ids:string[],year:string,start:string):Fixture[]|undefined{
 const p=matchdayFormat(comp,ids);if(!p)return;
 if(p.swiss)return tag(leaguePhase(ids,comp.id,start,p.swiss),comp,"Fase de liga");
 const groups=p.groups??1;
 // Use actual stage memberships where the pack supplies a complete nonoverlapping partition.
 const staged=(comp.stages??[]).map(x=>[...new Set(x.teamIds)].filter(id=>ids.includes(id))).filter(x=>x.length===ids.length/groups);
 const partition=staged.length===groups&&new Set(staged.flat()).size===ids.length?staged:Array.from({length:groups},(_,i)=>ids.filter((_,j)=>j%groups===i));
 return partition.flatMap((group,i)=>tag(repeatedLeague(group,year,comp.id,start,p.turns),comp,"Fase regular",groups>1?"Grupo "+String.fromCharCode(65+i):undefined));
}
const rank=(rows:Fixture[],ids:string[],comp:DataPackCompetition)=>computeTable(rows,ids,comp.rules).map(x=>x.clubId);
const winners=(rows:Fixture[])=>rows.filter(f=>!f.id?.endsWith("-ida")).flatMap(f=>f.winner?[f.winner]:[]);
const pair=(ids:string[]):[string,string][]=>Array.from({length:Math.floor(ids.length/2)},(_,i)=>[ids[ids.length-1-i]!,ids[i]!]);
function knockout(comp:DataPackCompetition,pairs:[string,string][],phase:string,round:number,start:string,legs:number):Fixture[]{
 return pairs.flatMap(([home,away],i)=>{const id=comp.id+"-"+phase+"-"+i;const base:Fixture={id,home,away,round,date:start,competition:"cup",competitionId:comp.id,competitionName:comp.name,formatPhase:phase,scheduleSource:"simulated"};return legs===2?[{...base,id:id+"-ida"},{...base,id:id+"-volta",round:round+1,date:addDays(start,7),home:away,away:home}]:[base];});
}
export function formatFinished(comp:DataPackCompetition,rows:Fixture[]):boolean{
 const p=matchdayFormat(comp),last=rows.at(-1)?.formatPhase;if(!p||!last)return true;
 if(rows.some(f=>f.hg==null||f.ag==null))return false;
 if(p.promotionPairs)return last==="Playoffs de acesso";
 if(p.swiss||p.advance)return last==="Final"&&winners(rows.filter(f=>f.formatPhase==="Final")).length===1;
 if(p.split)return last==="Fase decisiva";
 return true;
}
export function nextFormat(comp:DataPackCompetition,rows:Fixture[],year:string,now:string):Fixture[]{
 const p=matchdayFormat(comp),last=rows.at(-1)?.formatPhase;if(!p||!last||rows.some(f=>f.hg==null||f.ag==null)||formatFinished(comp,rows))return [];
 const stage=rows.filter(f=>f.formatPhase===last),round=Math.max(...rows.map(f=>f.round))+1,start=addDays([now,...rows.map(f=>f.date)].sort().at(-1)??now,3);
 const table=rank(rows.filter(f=>f.competition!=="cup"),comp.teamIds,comp);
 if(p.split&&last==="Fase regular"){
  const entrants=p.qualify?table.slice(0,p.qualify):table;let offset=0;
  return p.split.flatMap((count,i)=>{const ids=p.qualify?entrants.filter((_,j)=>j%p.split!.length===i):entrants.slice(offset,offset+=count);return tag(repeatedLeague(ids,year,comp.id,start,p.splitTurns??1).map(f=>({...f,round:f.round+round-1})),comp,"Fase decisiva",p.qualify?"Grupo "+String.fromCharCode(65+i):i===0?"Título":"Permanência");});
 }
 if(p.promotionPairs)return knockout(comp,p.promotionPairs.map(([a,b])=>[table[b-1]!,table[a-1]!]),"Playoffs de acesso",round,start,p.legs??2);
 if(p.swiss&&last==="Fase de liga")return knockout(comp,pair(table.slice(8,24)),"Playoffs",round,start,2);
 if(p.swiss&&last==="Playoffs"){const won=winners(stage);if(won.length!==8)return [];return knockout(comp,table.slice(0,8).map((id,i)=>[won[7-i]!,id]),"Oitavas",round,start,2);}
 let ids:string[]=[];
 if(p.advance&&last==="Fase regular"){
  ids=[...new Set(stage.map(f=>f.formatGroup??"all"))].flatMap(group=>{const fs=stage.filter(f=>(f.formatGroup??"all")===group);return rank(fs,[...new Set(fs.flatMap(f=>[f.home,f.away]))],comp).slice(0,p.advance);});
 }else if(p.swiss||p.advance)ids=winners(stage);
 if(ids.length<2)return [];
 const name=ids.length===2?"Final":ids.length===4?"Semifinais":ids.length===8?"Quartas":ids.length===16?"Oitavas":"Eliminatória "+ids.length;
 return knockout(comp,pair(ids),name,round,start,ids.length===2?p.finalLegs??1:p.legs??1);
}
export function promotedByPlayoff(comp:DataPackCompetition,rows:Fixture[]):string[]{
 if(!matchdayFormat(comp)?.promotionPairs||!formatFinished(comp,rows))return [];
 return [...rank(rows.filter(f=>f.competition!=="cup"),comp.teamIds,comp).slice(0,2),...winners(rows.filter(f=>f.formatPhase==="Playoffs de acesso"))];
}
