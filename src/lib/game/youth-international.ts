import {createGroupPhase,completedTables,bestAtPosition,recordQualifierResult,type GroupPhase,type QualifierMatch,type Confederation} from "./international-qualifiers";
type YouthRule={name:string;age:number;period:1|2|4;groups:number[];direct:number;thirds:number;bronze:boolean;mode:"knockout"|"finalGroup"|"placement7"|"leaders";berths:number;playoffBerths?:number;finalGroupSize?:number;normalizeThirds?:boolean;scope:"national"|"club";note?:string};
const rule=(name:string,age:number,period:1|2|4,groups:number[],direct:number,thirds:number,bronze:boolean,berths:number,extra:Partial<YouthRule>={}):YouthRule=>({name,age,period,groups,direct,thirds,bronze,mode:"knockout",berths,scope:"national",...extra});
// Explicit templates; unannounced future access lists must not be treated as official.
export const YOUTH_RULES={
 world20:rule("Mundial Sub-20",20,2,[4,4,4,4,4,4],2,4,true,0),
 world17:rule("Mundial Sub-17",17,1,Array(12).fill(4),2,8,true,0),
 olympic2024:rule("Torneio Olímpico 2024",23,4,[4,4,4,4],2,0,true,0),
 conmebolOlympic:rule("Pré-Olímpico CONMEBOL",23,4,[5,5],2,0,false,2,{mode:"finalGroup",finalGroupSize:4}),
 conmebol20:rule("Sul-Americano Sub-20",20,2,[5,5],3,0,false,4,{mode:"finalGroup",finalGroupSize:6}),
 conmebol17:rule("Sul-Americano Sub-17",17,1,[5,5],2,0,true,7,{mode:"placement7"}),
 conmebol15:rule("Sul-Americano Sub-15",15,2,[5,5],2,0,true,0),
 libertadores20:rule("Libertadores Sub-20",20,1,[4,4,4],1,0,true,0,{scope:"club"}),
 euro21:rule("Euro Sub-21",21,2,[4,4,4,4],2,0,false,3),
 euro19:rule("Euro Sub-19",19,1,[4,4],2,0,false,4),
 euro17:rule("Euro Sub-17",17,1,[4,4],2,0,false,0,{note:"Vagas mundiais também dependem da fase classificatória"}),
 afc23:rule("Copa da Ásia Sub-23",23,2,[4,4,4,4],2,0,true,2),
 afc20:rule("Copa da Ásia Sub-20",20,2,[4,4,4,4],2,0,false,4),
 afc17:rule("Copa da Ásia Sub-17",17,1,[4,4,4,4],2,0,false,8),
 caf23:rule("CAN Sub-23",23,4,[4,4],2,0,true,2),
 caf20:rule("CAN Sub-20 (modelo 12)",20,2,[4,4,4],2,2,true,4),
 caf20_2025:rule("CAN Sub-20 2025",20,2,[5,4,4],2,2,true,4,{normalizeThirds:true}),
 caf17:rule("CAN Sub-17",17,1,[4,4,4,4],2,0,false,8,{playoffBerths:2,note:"Dois classificados adicionais via play-offs entre terceiros"}),
 concacaf20:rule("CONCACAF Sub-20",20,2,[4,4,4],2,2,false,4),
 concacaf17:rule("CONCACAF Sub-17 (modelo de 32)",17,1,Array(8).fill(4),1,0,false,8,{mode:"leaders"}),
 ofcOlympic:rule("Pré-Olímpico OFC",23,4,[4,4],2,0,false,1),
 ofc19:rule("OFC Sub-19",19,2,[4,4],2,0,true,2),
 ofc16:rule("OFC Sub-16",16,1,[4,4],2,0,true,3)
} satisfies Record<string,YouthRule>;
export type YouthRuleId=keyof typeof YOUTH_RULES;
export const YOUTH_ACCESS={
 world20SingleHost:{UEFA:5,CONMEBOL:4,CAF:4,AFC:4,CONCACAF:4,OFC:2,hosts:1},
 world20_2027:{teams:24,hosts:["Azerbaijão","Uzbequistão"],known:{UEFA:4,CONCACAF:4,OFC:2},start:"2027-09-17",end:"2027-10-09"},
 world17_2026:{UEFA:11,CONMEBOL:7,CAF:10,AFC:8,CONCACAF:8,OFC:3,hosts:1},
 olympic2024:{UEFA:3,CONMEBOL:2,CAF:3,AFC:3,CONCACAF:2,OFC:1,hosts:1,intercontinental:1},
 olympic2028:{UEFA:3,CONMEBOL:2,CAF:2,AFC:2,CONCACAF:1,OFC:1,hosts:1,intercontinental:0}
} as const;
export const YOUTH_PRELIMINARY={
 euro21:{groups:9,leaders:9,bestSeconds:3,playoffTeams:6,playoffBerths:3,hosts:1},
 euro19:{eliteGroups:7,groupSize:4,leaders:7,hosts:1},
 euro17:{eliteGroups:7,groupSize:4,leaders:7,hosts:1,worldBerths:11},
 afc20:{groups:10,leaders:10,bestSeconds:5,hosts:1},
 afc17:{groups:10,leaders:10,bestSeconds:5,hosts:1},
 caf20:{zones:["UNAF","WAFU A","WAFU B","UNIFFAC","CECAFA","COSAFA"]},
 caf17:{zones:["UNAF","WAFU A","WAFU B","UNIFFAC","CECAFA","COSAFA"]},
 concacaf20:{direct:6,qualifying:6},
 ofc19:{direct:7,preliminary:4,qualifying:1},ofc16:{direct:7,preliminary:4,qualifying:1},
 youthLeague:{leagueTeams:36,leagueMatches:6,leagueBerths:22,championsRounds:3,championsBerths:10}
} as const;
export type YouthEntrant={id:string;birthYear:number};
export function youthRosterValid(players:YouthEntrant[],minimumBirthYear:number,overage=0){
 return Number.isInteger(minimumBirthYear)&&Number.isInteger(overage)&&overage>=0&&players.length>=11&&new Set(players.map(p=>p.id)).size===players.length&&players.every(p=>p.id&&Number.isInteger(p.birthYear)&&p.birthYear>=1900)&&players.filter(p=>p.birthYear<minimumBirthYear).length<=overage;
}
export type YouthCup={id:string;rule:YouthRuleId;year:number;groups:GroupPhase;finalGroup?:GroupPhase;rounds:{name:string;matches:QualifierMatch[]}[];ranked?:string[];qualified?:string[];champion?:string};
const match=(id:string,home:string,away:string,round:number):QualifierMatch=>({id,home,away,round,group:0});
const loser=(m:QualifierMatch)=>m.winner===m.home?m.away:m.home;
const uniq=(ids:string[])=>ids.every(Boolean)&&new Set(ids).size===ids.length;
export function createYouthCup(id:string,key:YouthRuleId,year:number,groups:string[][]):YouthCup{
 const r=YOUTH_RULES[key];if(groups.length!==r.groups.length||groups.some((g,i)=>g.length!==r.groups[i]))throw Error("Formato de grupos incompatível");
 if((key==="olympic2024"&&year!==2024)||(key==="caf20_2025"&&year!==2025))throw Error("Edição histórica incompatível");
 if(key==="world20"&&year%2!==1)throw Error("Mundial Sub-20 fora do ciclo");
 return {id,rule:key,year,groups:createGroupPhase(id+"-groups",groups,1),rounds:[]};
}
function finishCup(c:YouthCup,ranked:string[],hostIds:string[]=[]){
 const r=YOUTH_RULES[c.rule];if(!uniq(ranked))throw Error("Classificação duplicada");
 c.ranked=ranked;if(r.mode==="leaders"||!ranked[0])delete c.champion;else c.champion=ranked[0];c.qualified=ranked.filter(id=>!hostIds.includes(id)).slice(0,r.berths);
}
function addRound(c:YouthCup,name:string,pairs:string[][]){
 if(!uniq(pairs.flat())||pairs.some(p=>p.length!==2))throw Error("Chave inválida");
 c.rounds.push({name,matches:pairs.map(([a,b],i)=>match(c.id+"-"+name+"-"+i,a!,b!,c.rounds.length+1))});
}
const pair=(ids:string[])=>ids.slice(0,ids.length/2).map((id,i)=>[id,ids[ids.length-1-i]!]);
function groupPairs(t:string[][],ids:string[]){
 const first=ids.slice(0,ids.length/2),second=ids.slice(ids.length/2),owner=(id:string)=>t.findIndex(g=>g.includes(id));
 const map=new Map<string,string>();
 function assign(a:string,seen:Set<string>):boolean{for(const b of second){if(owner(a)===owner(b)||seen.has(b))continue;seen.add(b);const old=map.get(b);if(!old||assign(old,seen)){map.set(b,a);return true;}}return false;}
 if(first.some(a=>!assign(a,new Set())))throw Error("Sem chave válida");
 return first.map(a=>[a,[...map].find(([,v])=>v===a)![0]]);
}
export function advanceYouthCup(c:YouthCup,hostIds:string[]=[]){
 if(c.ranked)return;const r=YOUTH_RULES[c.rule] as YouthRule,t=completedTables(c.groups);if(!t)return;
 const tables=t.map(g=>g.map(x=>x.id));
 if(r.mode==="leaders"){finishCup(c,tables.map(g=>g[0]!),hostIds);return;}
 if(r.mode==="finalGroup"){
  if(!c.finalGroup){const ids=tables.flatMap(g=>g.slice(0,r.direct));c.finalGroup=createGroupPhase(c.id+"-finalgroup",[ids],1);return;}
  const table=completedTables(c.finalGroup);if(table)finishCup(c,table[0]!.map(x=>x.id),hostIds);return;
 }
 const last=c.rounds.at(-1);
 if(!last){
  const ids=Array.from({length:r.direct},(_,i)=>tables.map(g=>g[i]!)).flat();
  if(c.rule==="libertadores20")ids.push(...bestAtPosition(c.groups,2,1)!);
  if(r.thirds)ids.push(...bestAtPosition(c.groups,3,r.thirds,r.normalizeThirds)!);
  if(r.mode==="placement7"){addRound(c,"placement",[[tables[0]![2]!,tables[1]![3]!],[tables[1]![2]!,tables[0]![3]!],[tables[0]![0]!,tables[1]![1]!],[tables[1]![0]!,tables[0]![1]!]]);return;}
  const name=ids.length===32?"round32":ids.length===16?"round16":ids.length===8?"quarter":"semi";
  addRound(c,name,groupPairs(tables,ids));return;
 }
 if(last.matches.some(m=>!m.score||!m.winner))return;
 const w=last.matches.map(m=>m.winner!);
 if(last.name==="placement"){
  const [a,b,s1,s2]=last.matches;
  addRound(c,"placementFinal",[[s1!.winner!,s2!.winner!],[loser(s1!),loser(s2!)],[a!.winner!,b!.winner!],[loser(a!),loser(b!)]]);return;
 }
 if(last.name==="placementFinal"){finishCup(c,last.matches.flatMap(m=>[m.winner!,loser(m)]),hostIds);return;}
 if(last.name==="final"){
  const earlier=c.rounds.filter(x=>x.name!=="final").reverse();const bronze=last.matches[1];
  const ranks=[w[0]!,loser(last.matches[0]!)];
  if(bronze)ranks.push(bronze.winner!,loser(bronze));
  for(const p of earlier)for(const m of p.matches){const id=loser(m);if(!ranks.includes(id))ranks.push(id);}
  if(c.rule==="caf17"){
   const third=bestAtPosition(c.groups,3,4)!;addRound(c,"worldPlayoff",pair(third));return;
  }
  finishCup(c,ranks,hostIds);return;
 }
 if(last.name==="worldPlayoff"){
  const final=c.rounds.find(x=>x.name==="final")!,ranks=[final.matches[0]!.winner!,loser(final.matches[0]!)];
  for(const p of c.rounds.filter(x=>x.name!=="final"&&x.name!=="worldPlayoff").reverse())for(const m of p.matches){const id=loser(m);if(!ranks.includes(id))ranks.push(id);}
  finishCup(c,ranks,hostIds);c.qualified=[...c.qualified!,...w.filter(id=>!hostIds.includes(id))];return;
 }
 if(last.name==="semi"){addRound(c,"final",[w,...(r.bronze?[last.matches.map(loser)]:[])]);return;}
 addRound(c,w.length===16?"round16":w.length===8?"quarter":"semi",pair(w));
}
// The league path copies the first six senior matchdays, never invents extra opponents.
export function youthLeagueSchedule(rows:{home:string;away:string;round:number}[]){
 const selected=rows.filter(f=>f.round>=1&&f.round<=6);const ids=[...new Set(selected.flatMap(f=>[f.home,f.away]))];
 if(ids.length!==36||selected.length!==108||[1,2,3,4,5,6].some(r=>new Set(selected.filter(f=>f.round===r).flatMap(f=>[f.home,f.away])).size!==36))throw Error("Fase de liga principal incompleta");
 return selected.map((f,i)=>match("youth-league-"+i,f.home,f.away,f.round));
}
export function youthLeagueRound32(leagueRank:string[],champions:string[]){
 if(leagueRank.length!==36||champions.length!==10||!uniq([...leagueRank,...champions]))throw Error("Participantes da Youth League inválidos");
 return [...leagueRank.slice(0,6).map((id,i)=>[id,leagueRank[21-i]!]),...leagueRank.slice(6,16).map((id,i)=>[champions[i]!,id])];
}
export function collectYouthEntrants(quotas:Record<Confederation,number>,regions:Record<Confederation,string[]>,hosts:string[],total:number){
 const keys=Object.keys(quotas) as Confederation[];if(keys.some(k=>regions[k]?.length!==quotas[k]))return;
 const all=[...hosts,...keys.flatMap(k=>regions[k])];return all.length===total&&uniq(all)?all:undefined;
}
export {recordQualifierResult};
