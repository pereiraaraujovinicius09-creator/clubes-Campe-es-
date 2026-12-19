// Explicit edition templates. Future editions require an approved configuration.
export type Confederation="CONMEBOL"|"UEFA"|"CAF"|"AFC"|"CONCACAF"|"OFC";
export type QualifierStage={id:string;teams:number;groups?:number;legs:1|2;kind:"groups"|"ties"|"paths";advance?:number;direct?:number;repechage?:number;note?:string};
export const WORLD_2026_QUOTAS={CONMEBOL:{direct:6,repechage:1},UEFA:{direct:16,repechage:0},CAF:{direct:9,repechage:1},AFC:{direct:8,repechage:1},CONCACAF:{direct:6,repechage:2},OFC:{direct:1,repechage:1}} as const;
export const WORLD_2026_STAGES:Record<Confederation,QualifierStage[]>={
 CONMEBOL:[{id:"league",teams:10,groups:1,legs:2,kind:"groups",direct:6,repechage:1}],
 UEFA:[{id:"groups",teams:54,groups:12,legs:2,kind:"groups",direct:12,advance:12,note:"54 entrants in 2026; group runners-up and four Nations League selections"},{id:"paths",teams:16,legs:1,kind:"paths",direct:4}],
 CAF:[{id:"groups",teams:54,groups:9,legs:2,kind:"groups",direct:9,advance:4,note:"Actual withdrawals change cross-group comparison"},{id:"paths",teams:4,legs:1,kind:"paths",repechage:1}],
 AFC:[{id:"prelim",teams:20,legs:2,kind:"ties",advance:10},{id:"groups2",teams:36,groups:9,legs:2,kind:"groups",advance:18},{id:"groups3",teams:18,groups:3,legs:2,kind:"groups",direct:6,advance:6},{id:"groups4",teams:6,groups:2,legs:1,kind:"groups",direct:2,advance:2},{id:"playoff",teams:2,legs:2,kind:"ties",repechage:1}],
 CONCACAF:[{id:"prelim",teams:4,legs:2,kind:"ties",advance:2},{id:"groups2",teams:30,groups:6,legs:1,kind:"groups",advance:12},{id:"groups3",teams:12,groups:3,legs:2,kind:"groups",direct:3,repechage:2,note:"Three hosts fill remaining direct berths in 2026; do not extrapolate to 2030"}],
 OFC:[{id:"prelim",teams:4,legs:1,kind:"paths",advance:1},{id:"groups",teams:8,groups:2,legs:1,kind:"groups",advance:4},{id:"finals",teams:4,legs:1,kind:"paths",direct:1,repechage:1}]
};
export const CONTINENTAL_TEMPLATES={
 euro2024:{groups:10,direct:20,playoffTeams:12,playoffBerths:3,automaticHosts:1},
 euro2028:{groups:12,direct:20,groupWinners:12,bestRunnersUp:8,maxReservedHosts:2,playoffBerths:[2,3,4]},
 uefaNations2026:{leagueSizes:[16,16,16,6],nextLeagueSizes:[18,18,18],quarterfinalLegs:2,finalFourLegs:1},
 concacafNations:{leagueSizes:[16,16,9],leagueAByes:4,leagueAGroups:2,leagueAMatches:4,leagueBGroups:4,leagueCGroups:3},
 america2024:{members:10,guests:6,guestSemifinalists:4,guestPlayInWinners:2},
 gold2025:{direct:8,prelimTeams:14,prelimBerths:7,guest:1},
 africa:{prelimTeams:8,groups:12,groupSize:4,direct:24},
 asia:{jointBerths:18,finalQualifyingGroups:6,finalQualifyingGroupSize:4,direct:24},
 oceania2024:{direct:7,prelimTeams:4,prelimBerths:1},
 fifaSeries:{periodYears:2,groupSize:4,matchesPerTeam:2}
} as const;
export type QualifierMatch={id:string;home:string;away:string;round:number;group:number;score?:[number,number];winner?:string};
export type QualifierRow={id:string;played:number;points:number;gf:number;ga:number};
export type GroupPhase={id:string;groups:string[][];legs:1|2;matches:QualifierMatch[]};
const unique=(ids:string[])=>ids.length===new Set(ids).size&&ids.every(Boolean);
export function createGroupPhase(id:string,groups:string[][],legs:1|2):GroupPhase{
 if(!groups.length||groups.some(g=>g.length<2)||!unique(groups.flat()))throw Error("Participantes inválidos");
 const matches:QualifierMatch[]=[];
 for(const [group,teams] of groups.entries()){
  const ring:(string|null)[]=[...teams];if(ring.length%2)ring.push(null);
  for(let r=0;r<ring.length-1;r++){
   for(let i=0;i<ring.length/2;i++){let a=ring[i],b=ring[ring.length-1-i];if(!a||!b)continue;if((r+i)%2)[a,b]=[b,a];
    const f={id:id+"-"+group+"-"+r+"-"+i,home:a,away:b,round:r+1,group};matches.push(f);
    if(legs===2)matches.push({...f,id:f.id+"-return",home:b,away:a,round:r+ring.length});
   }ring.splice(1,0,ring.pop()!);
  }
 }
 return {id,groups:groups.map(g=>g.slice()),legs,matches:matches.sort((a,b)=>a.round-b.round||a.group-b.group)};
}
export function recordQualifierResult(f:QualifierMatch,score:[number,number],winner?:string){
 if(f.score||score.some(x=>!Number.isInteger(x)||x<0))return false;
 if(winner&&winner!==f.home&&winner!==f.away)return false;
 if(winner&&score[0]!==score[1]&&winner!==(score[0]>score[1]?f.home:f.away))return false;
 f.score=[...score];const victor=score[0]>score[1]?f.home:score[0]<score[1]?f.away:winner;if(victor)f.winner=victor;return true;
}
export function qualifierTable(p:GroupPhase,group:number,exclude:string[]=[]):QualifierRow[]{
 const rows=(p.groups[group]??[]).filter(id=>!exclude.includes(id)).map(id=>({id,played:0,points:0,gf:0,ga:0}));
 for(const f of p.matches){if(f.group!==group||!f.score)continue;const h=rows.find(x=>x.id===f.home),a=rows.find(x=>x.id===f.away);if(!h||!a)continue;const [x,y]=f.score;h.played++;a.played++;h.gf+=x;h.ga+=y;a.gf+=y;a.ga+=x;h.points+=x>y?3:x===y?1:0;a.points+=y>x?3:x===y?1:0;}
 return rows.sort(compareRows);
}
const compareRows=(a:QualifierRow,b:QualifierRow)=>b.points-a.points||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.id.localeCompare(b.id);
export function completedTables(p:GroupPhase):QualifierRow[][]|undefined{return p.matches.length&&p.matches.every(f=>f.score)?p.groups.map((_,i)=>qualifierTable(p,i)):undefined;}
export function bestAtPosition(p:GroupPhase,position:number,count:number,normalize=false):string[]|undefined{
 const tables=completedTables(p);if(!tables||position<1||tables.some(g=>g.length<position))return;
 const min=Math.min(...tables.map(g=>g.length));
 return tables.map((g,i)=>normalize&&g.length>min?qualifierTable(p,i,g.slice(min).map(r=>r.id)).find(r=>r.id===g[position-1]!.id)!:g[position-1]!).filter(Boolean).sort(compareRows).slice(0,count).map(r=>r.id);
}
export function conmebol2026Result(p:GroupPhase){
 const t=completedTables(p);if(!t||p.groups.length!==1||p.groups[0]?.length!==10||p.legs!==2)return;
 return {direct:t[0]!.slice(0,6).map(r=>r.id),repechage:[t[0]![6]!.id]};
}
export type PlayoffPath={id:string;seeds:string[];semis:QualifierMatch[];final?:QualifierMatch};
const tie=(id:string,home:string,away:string,round:number):QualifierMatch=>({id,home,away,round,group:0});
export function createPlayoffPaths(id:string,paths:string[][]):PlayoffPath[]{
 if(!unique(paths.flat())||paths.some(p=>p.length!==4))throw Error("Chaves inválidas");
 return paths.map((p,i)=>({id:id+"-"+i,seeds:[],semis:[tie(id+"-"+i+"-s1",p[0]!,p[3]!,1),tie(id+"-"+i+"-s2",p[1]!,p[2]!,1)]}));
}
export function createWorldRepechage(teams:{id:string;rank:number;confederation:Confederation}[],extra:Confederation="CONCACAF"):PlayoffPath[]{
 const expected:Confederation[]=["CONMEBOL","CAF","AFC","OFC","CONCACAF",extra];
 if(teams.length!==6||!unique(teams.map(t=>t.id))||!unique(teams.map(t=>String(t.rank)))||teams.some(t=>!Number.isInteger(t.rank)||t.rank<1)||expected.some(c=>teams.filter(t=>t.confederation===c).length!==expected.filter(x=>x===c).length))throw Error("Repescagem exige seis vagas válidas");
 const r=teams.slice().sort((a,b)=>a.rank-b.rank);
 return [0,1].map(i=>({id:"world-repechage-"+i,seeds:[r[i]!.id],semis:[tie("world-repechage-"+i+"-semi",r[i+2]!.id,r[5-i]!.id,1)]}));
}
export function advancePlayoffPath(p:PlayoffPath):string|undefined{
 if(!p.final&&p.semis.every(f=>f.score&&f.winner)){const ids=[...p.seeds,...p.semis.map(f=>f.winner!)];if(ids.length===2)p.final=tie(p.id+"-final",ids[0]!,ids[1]!,2);}
 return p.final?.score?p.final.winner:undefined;
}
export function worldFinalEntrants(regions:Record<Confederation,{direct:string[];repechage:string[]}>,paths:PlayoffPath[]){
 const keys=Object.keys(WORLD_2026_QUOTAS) as Confederation[];
 if(keys.some(k=>regions[k]?.direct.length!==WORLD_2026_QUOTAS[k].direct||regions[k]?.repechage.length!==WORLD_2026_QUOTAS[k].repechage))return;
 const direct=keys.flatMap(k=>regions[k].direct),rep=keys.flatMap(k=>regions[k].repechage);
 if(!unique([...direct,...rep])||paths.length!==2)return;
 const pathTeams=paths.flatMap(p=>[...p.seeds,...p.semis.flatMap(f=>[f.home,f.away])]);if(!unique(pathTeams)||pathTeams.length!==6||pathTeams.some(id=>!rep.includes(id)))return;
 const winners=paths.map(advancePlayoffPath);if(winners.some(x=>!x)||!unique([...direct,...winners as string[]]))return;
 return [...direct,...winners as string[]];
}
export function createFifaSeries(id:string,teams:{id:string;confederation:Confederation}[],mode:"knockout"|"partial"){
 if(teams.length!==4||!unique(teams.map(t=>t.id)))throw Error("Série exige quatro seleções");
 const [a,b,c,d]=teams.map(x=>x.id);
 const paths=mode==="knockout"?createPlayoffPaths(id,[[a!,b!,c!,d!]]):undefined;
 return {mode,paths,matches:mode==="partial"?[tie(id+"-1a",a!,b!,1),tie(id+"-1b",c!,d!,1),tie(id+"-2a",a!,c!,2),tie(id+"-2b",b!,d!,2)]:paths![0]!.semis};
}
