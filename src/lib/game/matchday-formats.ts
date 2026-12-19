import {addDays,computeTable,type Fixture} from "./career";
import {dataPackClubDirectory,dataPackClubCatalog,type DataPackCompetition} from "./datapack";
import {balancedGroupDraw,drawRandom,shuffled} from "./competition-draw";
import {roundRobin} from "./seasons";
import {brazilCupName} from "./south-american-catalog";
// Profiles from the supplied MATCHDAY 2026/27 guide. Match counts gate activation;
// incomplete memberships retain their existing calendar instead of inventing clubs.
type Format={turns:number;intercontinental?:boolean;clubWorld?:boolean;groups?:number;split?:number[];splitTurns?:number;qualify?:number;swiss?:number;advance?:number;legs?:number;finalLegs?:number;promotionPairs?:[number,number][];direct?:number;singleAccess?:boolean;preliminary?:[number,number][];sixAccess?:boolean;regionalSwiss?:boolean;prelimCup?:boolean;finalGroupLegs?:number;seasonal?:"argentina"|"colombia"|"paraguay"|"peru"|"mexico"|"costa-rica"|"guatemala"|"uruguay";playoffTop?:number;semifinalLegs?:number;quarterLegs?:number;plainCup?:boolean;entryByes?:number;mls?:boolean;splitHalf?:boolean};
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function matchdayFormat(comp:DataPackCompetition,ids=comp.teamIds):Format|undefined{
 const n=norm(comp.name),country=norm(comp.country??""),size=ids.length;
 if(comp.type==="league"){
  if(size===30&&/^(mls|major league soccer)$/.test(n))return {turns:1,mls:true,advance:8,legs:1,finalLegs:1};
  if(size===16&&/chance liga/.test(n)&&/czech|chequia/.test(country))return {turns:2,split:[6,4,6],splitTurns:1};
  if(size===12&&/maltese premier league/.test(n))return {turns:2,split:[6,6],splitTurns:1};
  if(size===12&&/veikkausliiga/.test(n))return {turns:2,split:[6,6],splitTurns:1};
  if(size===64&&/regionalliga/.test(n)&&/austria/.test(country))return {turns:2,groups:4};
  if(size===32&&/second division/.test(n)&&/saudi|arabia/.test(country))return {turns:2,groups:2};
  if(size===20&&/championship/.test(n)&&/indonesia/.test(country))return {turns:2,groups:2};
  if(size===15&&/challenger pro league/.test(n))return {turns:2,promotionPairs:[[2,5],[3,4]],direct:1,legs:2};
  if(size===30&&/argentina/.test(country)&&/primera division|liga profesional/.test(n))return {turns:1,groups:2,seasonal:"argentina",playoffTop:8,legs:1};
  if(size===20&&/colombia/.test(country)&&/primera a|liga betplay/.test(n))return {turns:1,seasonal:"colombia",playoffTop:8,legs:2};
  if(size===16&&/uruguay|uruguai/.test(country)&&/uruguay|primera division|liga auf/.test(n))return {turns:1,seasonal:"uruguay"};
  if(size===12&&/paraguay|paraguai/.test(country)&&/primera division|division de honor/.test(n))return {turns:2,seasonal:"paraguay"};
  if(size===18&&/peru/.test(country)&&/liga 1|primera division/.test(n))return {turns:1,seasonal:"peru"};
  if(size===18&&/liga mx/.test(n)&&!/expansion/.test(n))return {turns:1,seasonal:"mexico",playoffTop:8,legs:2};
  if(size===10&&/costa rica/.test(country)&&/liga promerica|primera division/.test(n))return {turns:2,seasonal:"costa-rica",playoffTop:4,legs:2};
  if(size===12&&/guatemala/.test(country)&&/liga nacional/.test(n))return {turns:2,seasonal:"guatemala",playoffTop:8,legs:2};
  if(size===12&&/k league 1/.test(n))return {turns:2,split:[6,6],splitTurns:2}; // an additional fixture is scheduled separately below.
  if(size===14&&/ligat ha al|cyprus league|serbian superliga/.test(n))return {turns:2,split:[6,8],splitTurns:2};
  if(size===24&&/brasileir.*serie c|serie c.*brasileir/.test(n))return {turns:1,split:[4,4],splitTurns:2,qualify:8};
  if(size===20&&/brasileir.*serie b|serie b.*brasileir/.test(n))return {turns:2,promotionPairs:[[3,6],[4,5]],legs:2,direct:2,singleAccess:true};
  if(size===96&&/brasileir.*serie d|serie d.*brasileir/.test(n))return {turns:2,groups:16,advance:4,legs:2,finalLegs:1,sixAccess:true};
  if(size===24&&/^(england|inglaterra)$/.test(country)){
   if(/^(championship|efl championship|league one|efl league one)$/.test(n))return {turns:2,promotionPairs:[[3,6],[4,5]],legs:2,direct:2};
   if(/^(league two|efl league two)$/.test(n))return {turns:2,promotionPairs:[[4,7],[5,6]],legs:2,direct:3};
   if(/^(national league|vanarama national league)$/.test(n))return {turns:2,promotionPairs:[[2,0],[3,0]],preliminary:[[4,7],[5,6]],legs:1,direct:1};
  }
  if(size===22&&/spain|espanha/.test(country)&&/laliga hypermotion|segunda division/.test(n))return {turns:2,promotionPairs:[[3,6],[4,5]],legs:2,direct:2};
  if(size===20&&/italy|italia/.test(country)&&/^serie b$/.test(n))return {turns:2,promotionPairs:[[3,0],[4,0]],preliminary:[[5,8],[6,7]],legs:2,direct:2};
  if(size===20&&/j2 league/.test(n))return {turns:2,promotionPairs:[[3,6],[4,5]],legs:1,direct:2};
  if(size===18&&/yelo league|thai league 2/.test(n))return {turns:2,promotionPairs:[[3,6],[4,5]],legs:2,direct:2};
  if(size===8&&/canadian premier league/.test(n))return {turns:4,advance:4,legs:2,finalLegs:1};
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
  if(size===32&&/mundial de clubes|club world cup|copa do mundo de clubes/.test(n))return {turns:1,groups:8,advance:2,legs:1,finalLegs:1,clubWorld:true};
  if(size===6&&/intercontinental/.test(n))return {turns:1,intercontinental:true,legs:1,finalLegs:1};
  if(size===47&&isLibertadores(comp))return {turns:2,groups:8,advance:2,legs:2,finalLegs:1};
  if(size===44&&isSudamericana(comp))return {turns:2,groups:8,advance:2,legs:2,finalLegs:1};
  if(size===16&&/caf.*champions league|caf.*confederation cup/.test(n))return {turns:2,groups:4,advance:2,legs:2,finalLegs:2};
  if(size===32&&/afc.*champions league elite/.test(n))return {turns:1,groups:2,swiss:8,advance:8,regionalSwiss:true,legs:1,finalLegs:1};
  if(size===20&&/concacaf.*central american cup|copa centroamericana/.test(n))return {turns:1,groups:4,advance:2,legs:2,finalLegs:2};
  if(size===27&&/concacaf.*champions cup|concacaf.*champions league|copa de campeones.*concacaf/.test(n))return {turns:1,prelimCup:true,legs:2,finalLegs:1};
  if(size===36&&/champions league|europa league|conference league/.test(n)&&!/afc|caf|concacaf|ofc|asia|africa/.test(n))return {turns:1,swiss:/conference/.test(n)?6:8,legs:2,finalLegs:1};
  if(size===32&&(isLibertadores(comp)||isSudamericana(comp)))return {turns:2,groups:8,advance:2,legs:2,finalLegs:1};
  if(size===32&&/afc.*champions league two/.test(n))return {turns:2,groups:8,advance:2,legs:2,finalLegs:1};
  if(size===8&&/ofc.*champions league/.test(n))return {turns:1,groups:2,advance:2,legs:1,finalLegs:1};
 }
 if(comp.type==="cup"){
  if(brazilCupName(comp.name)&&size>=2)return {turns:1,plainCup:true,quarterLegs:2,semifinalLegs:2,finalLegs:1};
  if(size===92&&/carabao cup|efl cup/.test(n))return {turns:1,plainCup:true,semifinalLegs:2,finalLegs:1};
  if(/copa del rey|coppa italia|croky cup|danish cup|oddset pokalen|azerbaijan cup|bulgarian cup|logmanssteypid/.test(n)&&size>=4)return {turns:1,plainCup:true,semifinalLegs:2,finalLegs:1};
  if(/kupa e shqiperise|kup bosne i hercegovine/.test(n)&&size>=4)return {turns:1,plainCup:true,quarterLegs:2,semifinalLegs:2,finalLegs:1};
  if(size===32&&/svenska cupen/.test(n))return {turns:1,groups:8,advance:1,legs:1,finalLegs:1};
  if(size===32&&/scottish league cup/.test(n))return undefined; // group size is five, not four; pack stages needed.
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
 // A regular graph built from distinct round-robin matchdays; orient Euler
 // circuits so every club has exactly half its fixtures at home.
 const fixtures=repeatedLeague(ids,start.slice(0,4),id,start,1).filter(f=>f.round<=games);
 const incident=new Map(ids.map(id=>[id,[] as number[]]));
 fixtures.forEach((f,i)=>{incident.get(f.home)!.push(i);incident.get(f.away)!.push(i);});
 const used=new Set<number>();
 for(const id of ids){
  let cursor=id;
  while(true){
   const edge=incident.get(cursor)?.find(i=>!used.has(i));if(edge===undefined)break;
   used.add(edge);const f=fixtures[edge]!,other=f.home===cursor?f.away:f.home;f.home=cursor;f.away=other;cursor=other;
  }
 }
 return fixtures;
}
function tag(rows:Fixture[],comp:DataPackCompetition,phase:string,group?:string):Fixture[]{return rows.map((f,i)=>({...f,id:comp.id+"-"+phase+"-"+(group??"all")+"-"+i,competitionId:comp.id,competitionName:comp.name,division:comp.id,formatPhase:phase,...(group?{formatGroup:group}:{})}));}
export const isLibertadores=(comp:DataPackCompetition)=>comp.type==="international"&&/libertadores/.test(norm(comp.name))&&!/sub 20|feminin/.test(norm(comp.name));
export const isSudamericana=(comp:DataPackCompetition)=>comp.type==="international"&&/sul americana|sudamericana/.test(norm(comp.name))&&!/recopa|feminin/.test(norm(comp.name));
export const linkedSouthAmerica=(scope:DataPackCompetition[])=>{const lib=scope.find(x=>isLibertadores(x)&&x.teamIds.length===47),sul=scope.find(x=>isSudamericana(x)&&x.teamIds.length===44);return !!lib&&!!sul&&!sul.teamIds.some(id=>lib.teamIds.includes(id));};
function phaseMembers(comp:DataPackCompetition,ids:string[],size:number,pattern:RegExp):string[]|undefined{
 return (comp.stages??[]).map(s=>({name:norm(s.name),ids:[...new Set(s.teamIds)].filter(id=>ids.includes(id))})).find(s=>s.ids.length===size&&pattern.test(s.name))?.ids;
}
export function libSeeds(comp:DataPackCompetition,ids=comp.teamIds){
 const first=phaseMembers(comp,ids,6,/primeira|first|fase 1|phase 1|qualif.*1/)??ids.slice(-6);
 const pool=ids.filter(id=>!first.includes(id));
 const second=phaseMembers(comp,pool,13,/segunda|second|fase 2|phase 2|qualif.*2/)??pool.slice(-13);
 return {first,second,direct:pool.filter(id=>!second.includes(id))};
}
function sulSeeds(comp:DataPackCompetition,ids=comp.teamIds){
 const countries=new Map(dataPackClubDirectory().map(x=>[x.id,norm(x.country)]));
 const direct=ids.filter(id=>/^(brasil|brazil|argentina)$/.test(countries.get(id)??""));
 const prelim=phaseMembers(comp,ids,32,/primeira|first|fase 1|phase 1|prelim/)??(direct.length===12?ids.filter(id=>!direct.includes(id)):ids.slice(12));
 const byCountry=new Map<string,string[]>();
 for(const id of prelim){const k=countries.get(id)??"";const list=byCountry.get(k)??[];list.push(id);byCountry.set(k,list);}
 const national=[...byCountry.entries()].every(([key,list])=>key&&list.length%2===0);
 return {direct:ids.filter(id=>!prelim.includes(id)),prelim,pairs:national?[...byCountry.values()].flatMap(pair):pair(prelim)};
}
function drawPartition(comp:DataPackCompetition,ids:string[],count:number,year:string,phase:string):string[][]{
 const staged=(comp.stages??[]).map(x=>[...new Set(x.teamIds)].filter(id=>ids.includes(id))).filter(x=>x.length===ids.length/count);
 if(staged.length===count&&new Set(staged.flat()).size===ids.length)return staged;
 if(count<2)return [ids];
 // Fixed regional domestic divisions retain the pack's ordering when no
 // geographical membership is supplied. Actual drawn competitions use pots.
 const n=norm(comp.name),drawn=comp.type!=="league"||/brasileir.*serie d|serie d.*brasileir|primera division|liga profesional/.test(n);
 if(!drawn)return Array.from({length:count},(_,i)=>ids.filter((_,j)=>j%count===i));
 const clubs=new Map(dataPackClubCatalog().map(c=>[c.id,c])),countries=new Map(dataPackClubDirectory().map(x=>[x.id,x.country]));
 return balancedGroupDraw(ids.map(id=>({id,rating:clubs.get(id)?.rating??50,city:clubs.get(id)?.city??"",country:countries.get(id)??""})),count,year+"|"+comp.id+"|"+phase,comp.type==="international");
}
function drawGroups(comp:DataPackCompetition,ids:string[],count:number,year:string,start:string,round=1,turns=2,phase="Fase regular"):Fixture[]{
 const groups=drawPartition(comp,ids,count,year,phase);
 return groups.flatMap((group,i)=>tag(repeatedLeague(group,year,comp.id,start,turns).map(f=>({...f,round:f.round+round-1})),comp,phase,"Grupo "+String.fromCharCode(65+i)));
}
function groupRanks(comp:DataPackCompetition,rows:Fixture[]):string[][]{
 const groups=[...new Set(rows.map(f=>f.formatGroup??"all"))];
 return groups.map(g=>{const fs=rows.filter(f=>(f.formatGroup??"all")===g);return rank(fs,[...new Set(fs.flatMap(f=>[f.home,f.away]))],comp);});
}
function crossGroups(tables:string[][]):[string,string][]{return tables.map((g,i)=>[tables[(i+1)%tables.length]![1]!,g[0]!]);}
function losers(rows:Fixture[]):string[]{return rows.filter(f=>!f.id?.endsWith("-ida")).flatMap(f=>f.winner?[f.winner===f.home?f.away:f.home]:[]);}
export function initialFormat(comp:DataPackCompetition,ids:string[],year:string,start:string,linked=false):Fixture[]|undefined{
 const name=norm(comp.name),world=comp.type==="international"&&/mundial de clubes|club world cup|copa do mundo de clubes/.test(name),inter=comp.type==="international"&&/intercontinental/.test(name);
 if(world&&(ids.length!==32||Number(year)%4!==1))return [];
 if(inter&&ids.length!==6)return [];
 const p=matchdayFormat(comp,ids);if(!p)return;
 if(p.intercontinental){
  const roles=comp.raw["intercontinentalSlots"] as {afc?:string;caf?:string;ofc?:string;conmebol?:string;concacaf?:string;uefa?:string}|undefined;
  if(!roles||new Set(Object.values(roles)).size!==6||Object.values(roles).some(id=>!ids.includes(id)))return [];
  const first=Number(year)%2===0?roles.afc!:roles.caf!;
  return knockout(comp,[[first,roles.ofc!]],"Playoff África-Ásia-Pacífico",1,start,1);
 }
 if(p.seasonal)return seasonalRegular(comp,p,ids,year,start,1,"Apertura");
 if(p.plainCup)return cupOpening(comp,ids,start,year);
 if(p.mls){
  const staged=(comp.stages??[]).map(x=>[...new Set(x.teamIds)].filter(id=>ids.includes(id))).filter(x=>x.length===15);
  const groups=staged.length===2&&new Set(staged.flat()).size===30?staged:[ids.slice(0,15),ids.slice(15)];
  // 28 conference games + 6 interconference games. The guide does not specify playoff bracket details.
  const regular=groups.flatMap((g,i)=>tag(repeatedLeague(g,year,comp.id,start,2),comp,"Fase regular",i===0?"Leste":"Oeste"));
  const cross:Fixture[]=[];
  for(let r=0;r<6;r++)for(let i=0;i<15;i++){const a=groups[0]![i]!,b=groups[1]![(i+r)%15]!;cross.push({home:r%2?b:a,away:r%2?a:b,round:31+r,date:addDays(start,(30+r)*7),competition:"league",division:comp.id,scheduleSource:"simulated"});}
  return [...regular,...tag(cross,comp,"Fase regular","Interconferência")];
 }
 if(isLibertadores(comp)&&ids.length===47)return knockout(comp,pair(libSeeds(comp,ids).first),"Pré-Libertadores 1",1,start,2);
 if(isSudamericana(comp)&&ids.length===44){if(!linked)return;return knockout(comp,sulSeeds(comp,ids).pairs,"Fase nacional",1,start,1);}
 if(p.prelimCup)return knockout(comp,pair(ids.slice(5)),"Primeira fase",1,start,2);
 if(p.regionalSwiss){
  const staged=(comp.stages??[]).map(x=>[...new Set(x.teamIds)].filter(id=>ids.includes(id))).filter(x=>x.length===16);
  const regions=staged.length===2&&new Set(staged.flat()).size===32?staged:[ids.slice(0,16),ids.slice(16)];
  return regions.flatMap((region,i)=>tag(leaguePhase(region,comp.id,start,p.swiss!),comp,"Fase de liga",i===0?"Oeste":"Leste"));
 }
 if(p.swiss)return tag(leaguePhase(shuffled(ids,drawRandom(year+"|"+comp.id+"|league")),comp.id,start,p.swiss),comp,"Fase de liga");
 const groups=p.groups??1;
 // Use actual stage memberships where the pack supplies a complete nonoverlapping partition.
 const partition=drawPartition(comp,ids,groups,year,"Fase regular");
 return partition.flatMap((group,i)=>tag(repeatedLeague(group,year,comp.id,start,p.turns),comp,"Fase regular",groups>1?"Grupo "+String.fromCharCode(65+i):undefined));
}
const rank=(rows:Fixture[],ids:string[],comp:DataPackCompetition)=>computeTable(rows,ids,comp.rules).map(x=>x.clubId);
const winners=(rows:Fixture[])=>rows.filter(f=>!f.id?.endsWith("-ida")).flatMap(f=>f.winner?[f.winner]:[]);
const pair=(ids:string[]):[string,string][]=>Array.from({length:Math.floor(ids.length/2)},(_,i)=>[ids[ids.length-1-i]!,ids[i]!]);
function knockout(comp:DataPackCompetition,pairs:[string,string][],phase:string,round:number,start:string,legs:number):Fixture[]{
 return pairs.flatMap(([home,away],i)=>{const id=comp.id+"-"+phase+"-"+i;const base:Fixture={id,home,away,round,date:start,competition:"cup",competitionId:comp.id,competitionName:comp.name,formatPhase:phase,scheduleSource:"simulated"};return legs===2?[{...base,id:id+"-ida"},{...base,id:id+"-volta",round:round+1,date:addDays(start,7),home:away,away:home}]:[base];});
}
function seasonalRegular(comp:DataPackCompetition,p:Format,ids:string[],year:string,start:string,round:number,half:string):Fixture[]{
 if(p.seasonal==="argentina")return drawGroups(comp,ids,2,year,start,round,p.turns,half+" · Liga");
 return tag(repeatedLeague(ids,year,comp.id,start,p.turns).map(f=>({...f,round:f.round+round-1})),comp,half+" · Liga");
}
function seasonalNext(comp:DataPackCompetition,p:Format,rows:Fixture[],year:string,now:string):Fixture[]{
 const last=rows.at(-1)?.formatPhase??"",stage=rows.filter(f=>f.formatPhase===last);
 const round=Math.max(...rows.map(f=>f.round))+1,start=addDays([now,...rows.map(f=>f.date)].sort().at(-1)??now,3);
 const half=last.startsWith("Clausura")?"Clausura":"Apertura";
 const endHalf=()=>half==="Apertura"?seasonalRegular(comp,p,comp.teamIds,year,start,round,"Clausura"):[];
 if(p.seasonal==="uruguay"){
  if(last==="Apertura · Liga")return drawGroups(comp,comp.teamIds,2,year,start,round,1,"Intermedio · Liga");
  if(last==="Intermedio · Liga"){const ids=groupRanks(comp,stage).map(g=>g[0]!);return knockout(comp,pair(ids),"Intermedio · Final",round,start,1);}
  if(last==="Intermedio · Final")return seasonalRegular(comp,p,comp.teamIds,year,start,round,"Clausura");
  if(last==="Clausura · Liga"){
   const ap=rank(rows.filter(f=>f.formatPhase==="Apertura · Liga"),comp.teamIds,comp)[0]!;
   const cl=rank(stage,comp.teamIds,comp)[0]!;
   const annual=rank(rows.filter(f=>f.competition!=="cup"),comp.teamIds,comp)[0]!;
   // Guide gives annual table and finals, not a complete final decision tree.
   if(ap!==cl)return knockout(comp,[[ap,cl]],"Decisão dos torneios",round,start,1);
   return annual!==ap?knockout(comp,[[ap,annual]],"Final anual",round,start,2):[];
  }
  if(last==="Decisão dos torneios"){const win=winners(stage)[0]!,annual=rank(rows.filter(f=>f.competition!=="cup"),comp.teamIds,comp)[0]!;return win!==annual?knockout(comp,[[win,annual]],"Final anual",round,start,2):[];}
  return [];
 }
 if(last.endsWith(" · Final"))return endHalf();
 if(last.endsWith(" · Liga")){
  if(!p.playoffTop)return endHalf();
  if(p.seasonal==="colombia"){
   const ids=rank(stage,comp.teamIds,comp).slice(0,8);
   return drawGroups(comp,ids,2,year,start,round,2,half+" · Quadrangulares");
  }
  if(p.seasonal==="argentina"){
   const groups=groupRanks(comp,stage);
   const [first,second]=groups;
   if(!first||!second||first.length<8||second.length<8)return [];
   const pairs=first.slice(0,8).map((id,i)=>[second[7-i]!,id] as [string,string]);
   return knockout(comp,pairs,half+" · Oitavas",round,start,1);
  }
  const ids=rank(stage,comp.teamIds,comp).slice(0,p.playoffTop);
  return knockout(comp,pair(ids),half+(ids.length===4?" · Semifinais":" · Quartas"),round,start,p.legs??1);
 }
 if(last.endsWith(" · Quadrangulares"))return knockout(comp,pair(groupRanks(comp,stage).map(g=>g[0]!)),half+" · Final",round,start,p.legs??2);
 const ids=winners(stage);if(ids.length<2)return [];
 return knockout(comp,pair(ids),half+(ids.length===2?" · Final":ids.length===4?" · Semifinais":" · Quartas"),round,start,ids.length===2&&p.seasonal==="argentina"?1:p.legs??1);
}
function seasonalFinished(comp:DataPackCompetition,p:Format,rows:Fixture[]):boolean{
 if(rows.some(f=>f.hg==null||f.ag==null))return false;
 const last=rows.at(-1)?.formatPhase;
 if(p.seasonal==="uruguay"){
  if(last==="Final anual")return winners(rows.filter(f=>f.formatPhase===last)).length===1;
  const annual=rank(rows.filter(f=>f.competition!=="cup"),comp.teamIds,comp)[0];
  if(last==="Decisão dos torneios")return winners(rows.filter(f=>f.formatPhase===last))[0]===annual;
  if(last==="Clausura · Liga"){const ap=rank(rows.filter(f=>f.formatPhase==="Apertura · Liga"),comp.teamIds,comp)[0];const cl=rank(rows.filter(f=>f.formatPhase===last),comp.teamIds,comp)[0];return ap===cl&&ap===annual;}
  return false;
 }
 return p.playoffTop?last==="Clausura · Final":last==="Clausura · Liga";
}
function cupOpening(comp:DataPackCompetition,ids:string[],start:string,year:string):Fixture[]{
 const target=2**Math.floor(Math.log2(ids.length)),ties=ids.length-target;
 if(!ties)return knockout(comp,pair(shuffled(ids,drawRandom(year+"|"+comp.id+"|opening"))),ids.length===2?"Final":ids.length===4?"Semifinais":ids.length===8?"Quartas":"Eliminatória "+ids.length,1,start,ids.length===4?matchdayFormat(comp)?.semifinalLegs??1:ids.length===8?matchdayFormat(comp)?.quarterLegs??1:1);
 const entrants=ids.slice(-2*ties);
 return knockout(comp,pair(shuffled(entrants,drawRandom(year+"|"+comp.id+"|preliminar"))),"Preliminar",1,start,1);
}
export function formatFinished(comp:DataPackCompetition,rows:Fixture[]):boolean{
 const p=matchdayFormat(comp),last=rows.at(-1)?.formatPhase;if(!p||!last)return true;
 if(rows.some(f=>f.hg==null||f.ag==null))return false;
 if(p.seasonal)return seasonalFinished(comp,p,rows);
 if(p.promotionPairs)return p.singleAccess?last==="Playoffs de acesso":last==="Final de acesso";
 if(p.swiss||p.advance||p.prelimCup||p.plainCup||p.mls||p.intercontinental)return last==="Final"&&winners(rows.filter(f=>f.formatPhase==="Final")).length===1;
 if(p.split)return last==="Fase decisiva";
 return true;
}
export function nextFormat(comp:DataPackCompetition,rows:Fixture[],year:string,now:string,libRows:Fixture[]=[]):Fixture[]{
 const p=matchdayFormat(comp),last=rows.at(-1)?.formatPhase;if(!p||!last||rows.some(f=>f.hg==null||f.ag==null)||formatFinished(comp,rows))return [];
 if(p.seasonal)return seasonalNext(comp,p,rows,year,now);
 const stage=rows.filter(f=>f.formatPhase===last),round=Math.max(...rows.map(f=>f.round))+1,start=addDays([now,...rows.map(f=>f.date)].sort().at(-1)??now,3);
 const table=rank(rows.filter(f=>f.competition!=="cup"),comp.teamIds,comp);
 if(p.intercontinental){
  const r=comp.raw["intercontinentalSlots"] as {afc:string;caf:string;ofc:string;conmebol:string;concacaf:string;uefa:string}|undefined;
  const won=winners(stage)[0];if(!r||!won)return [];
  if(last==="Playoff África-Ásia-Pacífico")return knockout(comp,[[Number(year)%2===0?r.caf:r.afc,won]],"Copa África-Ásia-Pacífico",round,start,1);
  if(last==="Copa África-Ásia-Pacífico")return knockout(comp,[[r.conmebol,r.concacaf]],"Dérbi das Américas",round,start,1);
  if(last==="Dérbi das Américas"){const champion=winners(rows.filter(f=>f.formatPhase==="Copa África-Ásia-Pacífico"))[0];return champion?knockout(comp,[[champion,won]],"Copa Challenger",round,start,1):[];}
  if(last==="Copa Challenger")return knockout(comp,[[won,r.uefa]],"Final",round,start,1);
  return [];
 }
 if(p.clubWorld&&last==="Fase regular"){const g=groupRanks(comp,stage);return g.length===8?knockout(comp,g.flatMap((x,i)=>i%2===0?[[x[0]!,g[i+1]![1]!],[g[i+1]![0]!,x[1]!]] as [string,string][]:[]),"Oitavas",round,start,1):[];}
 if(p.plainCup){
  const ids=last==="Preliminar"?[...comp.teamIds.slice(0,comp.teamIds.length-2*stage.length),...winners(stage)]:winners(stage);
  if(ids.length<2)return [];
  return knockout(comp,pair(ids.length>2?shuffled(ids,drawRandom(year+"|"+comp.id+"|"+round+"|"+ids.length)):ids),ids.length===2?"Final":ids.length===4?"Semifinais":ids.length===8?"Quartas":"Eliminatória "+ids.length,round,start,ids.length===4?p.semifinalLegs??1:ids.length===8?p.quarterLegs??1:1);
 }
 if(p.mls&&last==="Fase regular"){
  const conferences=["Leste","Oeste"].map(g=>{const ids=[...new Set(stage.filter(x=>x.formatGroup===g).flatMap(x=>[x.home,x.away]))];return table.filter(id=>ids.includes(id)).slice(0,8);});
  return knockout(comp,conferences.flatMap(pair),"Oitavas",round,start,1);
 }
 if(isLibertadores(comp)&&comp.teamIds.length===47){
  const seed=libSeeds(comp);
  if(last==="Pré-Libertadores 1"){const won=winners(stage);return won.length===3?knockout(comp,pair([...seed.second,...won]),"Pré-Libertadores 2",round,start,2):[];}
  if(last==="Pré-Libertadores 2"){const won=winners(stage);return won.length===8?knockout(comp,pair(won),"Pré-Libertadores 3",round,start,2):[];}
  if(last==="Pré-Libertadores 3"){const won=winners(stage);return won.length===4?drawGroups(comp,[...seed.direct,...won],8,year,start,round):[];}
 }
 if(isSudamericana(comp)&&comp.teamIds.length===44){
  if(last==="Fase nacional"){
   const peer=libRows.filter(f=>f.formatPhase==="Pré-Libertadores 3");
   if(peer.length!==8||peer.some(f=>!f.winner||f.hg==null))return [];
   const ids=[...sulSeeds(comp).direct,...winners(stage),...losers(peer)];
   return ids.length===32&&new Set(ids).size===32?drawGroups(comp,ids,8,year,start,round):[];
  }
  if(last==="Fase regular"){
   const peer=libRows.filter(f=>f.formatPhase==="Fase regular");
   if(peer.length!==96||peer.some(f=>f.hg==null||f.ag==null))return [];
   const second=groupRanks(comp,stage).map(g=>g[1]!),third=groupRanks(comp,peer).map(g=>g[2]!);
   return knockout(comp,second.map((id,i)=>[third[i]!,id]),"Playoffs Sul-Americana",round,start,2);
  }
  if(last==="Playoffs Sul-Americana"){const won=winners(stage),direct=groupRanks(comp,rows.filter(f=>f.formatPhase==="Fase regular")).map(g=>g[0]!);return won.length===8?knockout(comp,direct.map((id,i)=>[won[i]!,id]),"Oitavas",round,start,2):[];}
 }
 if(p.prelimCup&&last==="Primeira fase"){const won=winners(stage);return won.length===11?knockout(comp,pair([...comp.teamIds.slice(0,5),...won]),"Oitavas",round,start,2):[];}
 if(p.regionalSwiss&&last==="Fase de liga"){
  const groups=groupRanks(comp,stage);
  return knockout(comp,groups.flatMap(g=>pair(g.slice(0,8))),"Oitavas",round,start,2);
 }
 if(p.split&&last==="Fase regular"){
  const entrants=p.qualify?table.slice(0,p.qualify):table;let offset=0;
  return p.split.flatMap((count,i)=>{const ids=p.qualify?entrants.filter((_,j)=>j%p.split!.length===i):entrants.slice(offset,offset+=count);const base=repeatedLeague(ids,year,comp.id,start,p.splitTurns??1);
  if(/k league 1/.test(norm(comp.name))){const r=Math.max(...base.map(f=>f.round))+1;const extra=roundRobin(ids,year,comp.id,start).filter(f=>f.round===1).map(f=>({...f,round:r,date:addDays(start,(r-1)*7)}));base.push(...extra);}
  return tag(base.map(f=>({...f,round:f.round+round-1})),comp,"Fase decisiva",p.qualify?"Grupo "+String.fromCharCode(65+i):i===0?"Título":p.split!.length===3&&i===1?"Intermediário":"Permanência");});
 }
 if(p.promotionPairs){
  if(last==="Fase regular"&&p.preliminary)return knockout(comp,p.preliminary.map(([a,b])=>[table[b-1]!,table[a-1]!]),"Repescagem de acesso",round,start,1);
  if(last==="Fase regular")return knockout(comp,p.promotionPairs.map(([a,b])=>[table[b-1]!,table[a-1]!]),"Playoffs de acesso",round,start,p.legs??2);
  if(last==="Repescagem de acesso"){const won=winners(stage);if(won.length!==2)return [];return knockout(comp,p.promotionPairs.map(([a],i)=>[won[1-i]!,table[a-1]!]),"Playoffs de acesso",round,start,p.legs??2);}
  if(last==="Playoffs de acesso"){const won=winners(stage);if(won.length!==2)return [];return knockout(comp,[[won[0]!,won[1]!]],"Final de acesso",round,start,1);}
 }
 if(p.swiss&&!p.regionalSwiss&&last==="Fase de liga")return knockout(comp,pair(table.slice(8,24)),"Playoffs",round,start,2);
 if(p.swiss&&last==="Playoffs"){const won=winners(stage);if(won.length!==8)return [];return knockout(comp,table.slice(0,8).map((id,i)=>[won[7-i]!,id]),"Oitavas",round,start,2);}
 let ids:string[]=[];
 if(p.advance&&last==="Fase regular"&&isLibertadores(comp)){
  return knockout(comp,crossGroups(groupRanks(comp,stage)),"Oitavas",round,start,2);
 }
 if(p.advance&&last==="Fase regular"){
  ids=[...new Set(stage.map(f=>f.formatGroup??"all"))].flatMap(group=>{const fs=stage.filter(f=>(f.formatGroup??"all")===group);return rank(fs,[...new Set(fs.flatMap(f=>[f.home,f.away]))],comp).slice(0,p.advance);});
 }else if(p.sixAccess&&last==="Quartas"){
  const won=winners(stage),lost=stage.filter(x=>!x.id?.endsWith("-ida")).flatMap(x=>x.winner?[x.home===x.winner?x.away:x.home]:[]);
  if(won.length!==4||lost.length!==4)return [];
  // The guide specifies six promotions but not the last two places' bracket.
  // Simulation choice: semifinalists qualify; two other places via a separate playoff.
  return [...knockout(comp,pair(won),"Semifinais",round,start,2),...knockout(comp,pair(lost),"Acesso adicional",round,start,2)];
 }else if(p.sixAccess&&last==="Acesso adicional")ids=winners(rows.filter(x=>x.formatPhase==="Semifinais"));
 else if(p.swiss||p.advance||p.prelimCup)ids=winners(stage);
 if(ids.length<2)return [];
 const name=ids.length===2?"Final":ids.length===4?"Semifinais":ids.length===8?"Quartas":ids.length===16?"Oitavas":"Eliminatória "+ids.length;
 return knockout(comp,pair(ids),name,round,start,ids.length===2?p.finalLegs??1:p.legs??1);
}
export function promotedByPlayoff(comp:DataPackCompetition,rows:Fixture[]):string[]{
 const p=matchdayFormat(comp);if(!p||!formatFinished(comp,rows))return [];
 if(p.promotionPairs)return [...rank(rows.filter(f=>f.competition!=="cup"),comp.teamIds,comp).slice(0,p.direct??2),...winners(rows.filter(f=>f.formatPhase===(p.singleAccess?"Playoffs de acesso":"Final de acesso")))];
 if(p.qualify===8&&p.split){const fs=rows.filter(x=>x.formatPhase==="Fase decisiva");return [...new Set(fs.map(x=>x.formatGroup))].flatMap(g=>{const group=fs.filter(x=>x.formatGroup===g);return rank(group,[...new Set(group.flatMap(x=>[x.home,x.away]))],comp).slice(0,2);});}
 if(p.sixAccess)return [...winners(rows.filter(f=>f.formatPhase==="Quartas")),...winners(rows.filter(f=>f.formatPhase==="Acesso adicional"))];
 return [];
}
