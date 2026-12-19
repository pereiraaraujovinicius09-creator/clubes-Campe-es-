import type {NationalCountry} from "./national-career";
import {seeded} from "./player-traits";
export type NationalStage="group"|"round32"|"round16"|"quarter"|"semi"|"third"|"final";
export const nationalStageLabel:Record<NationalStage,string>={group:"Fase de grupos",round32:"Dezesseis-avos",round16:"Oitavas",quarter:"Quartas",semi:"Semifinal",third:"Terceiro lugar",final:"Final"};
export type NationalFormat={name:string;groups:number;size:number;direct:number;thirds:number;bronze:boolean};
export const NATIONAL_FORMATS={
 world:{name:"Copa do Mundo",groups:12,size:4,direct:2,thirds:8,bronze:true},
 euro:{name:"Eurocopa",groups:6,size:4,direct:2,thirds:4,bronze:false},
 america:{name:"Copa América",groups:4,size:4,direct:2,thirds:0,bronze:true},
 africa:{name:"Copa Africana de Nações",groups:6,size:4,direct:2,thirds:4,bronze:true},
 asia:{name:"Copa da Ásia",groups:6,size:4,direct:2,thirds:4,bronze:false},
 gold:{name:"Copa Ouro",groups:4,size:4,direct:2,thirds:0,bronze:false},
 oceania:{name:"Copa das Nações da OFC",groups:2,size:4,direct:2,thirds:0,bronze:true},
 u20:{name:"Mundial Sub-20",groups:6,size:4,direct:2,thirds:4,bronze:true},
 u17:{name:"Mundial Sub-17",groups:12,size:4,direct:2,thirds:8,bronze:true},
 olympic:{name:"Torneio Olímpico",groups:4,size:4,direct:2,thirds:0,bronze:true}
} satisfies Record<string,NationalFormat>;
export type NationalCupFixture={id:string;date:string;home:NationalCountry;away:NationalCountry;stage:NationalStage;group?:number;status:"scheduled"|"played"|"unavailable";score?:[number,number];winner?:NationalCountry;attempts?:number};
export type NationalTournament={id:string;year:string;name:string;groups:NationalCountry[][];fixtures:NationalCupFixture[];stage:NationalStage|"completed"|"incomplete";champion?:NationalCountry;runnerUp?:NationalCountry;thirdPlace?:NationalCountry;format?:NationalFormat};
const roundDates=["03-24","06-12","09-10"];
export function createNationalTournament(year:string,managed:NationalCountry,eligible:NationalCountry[],name="Copa internacional simulada",format?:NationalFormat):NationalTournament|undefined{
 const candidates=[...new Set(eligible)].filter(x=>x!==managed);if(!eligible.includes(managed)||candidates.length<3)return;
 if(format&&(format.size!==4||candidates.length+1!==format.groups*format.size))return;
 const rng=seeded("national-cup:"+year+":"+managed+":"+name);for(let i=candidates.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[candidates[i],candidates[j]]=[candidates[j]!,candidates[i]!];}
 const teams=[managed,...candidates.slice(0,format?candidates.length:candidates.length>=7?7:3)],groups=Array.from({length:teams.length/4},(_,i)=>teams.slice(i*4,i*4+4)),id="national-cup-"+year+"-"+managed;
 const fixtures:NationalCupFixture[]=[];const pairs=[[[0,3],[1,2]],[[0,2],[3,1]],[[0,1],[2,3]]];const dates=format?["06-12","06-17","06-22"]:roundDates;
 groups.forEach((g,k)=>pairs.forEach((round,r)=>round.forEach(([a,b],m)=>fixtures.push({id:id+"-g"+k+"-"+r+"-"+m,date:year+"-"+dates[r],home:g[a!]!,away:g[b!]!,stage:"group",group:k,status:"scheduled"}))));
 return {id,year,name,groups,fixtures,stage:"group",...(format?{format}:{})};
}
export function nationalStandings(t:NationalTournament,group:number){
 const rows=(t.groups[group]??[]).map(country=>({country,played:0,points:0,gf:0,ga:0,wins:0}));
 for(const f of t.fixtures){if(f.group!==group||f.status!=="played"||!f.score)continue;const h=rows.find(x=>x.country===f.home)!,a=rows.find(x=>x.country===f.away)!,[hg,ag]=f.score;h.played++;a.played++;h.gf+=hg;h.ga+=ag;a.gf+=ag;a.ga+=hg;if(hg>ag){h.points+=3;h.wins++;}else if(ag>hg){a.points+=3;a.wins++;}else{h.points++;a.points++;}}
 return rows.sort(compare);
}
function compare(a:{points:number;gf:number;ga:number;country:string},b:{points:number;gf:number;ga:number;country:string}){return b.points-a.points||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.country.localeCompare(b.country);}
export function euroThirdAssignment(groups:string):string|undefined{
 const matrix:Record<string,string>={ABCD:"ADBC",ABCE:"AEBC",ABCF:"AFBC",ABDE:"DEAB",ABDF:"DFAB",ABEF:"EFBA",ACDE:"EDCA",ACDF:"FDCA",ACEF:"EFCA",ADEF:"EFDA",BCDE:"EDBC",BCDF:"FDCB",BCEF:"FECB",BDEF:"FEDB",CDEF:"FEDC"};
 return matrix[groups.split("").sort().join("")];
}
const stages:Record<number,NationalStage>={32:"round32",16:"round16",8:"quarter",4:"semi",2:"final"};
const dates:Partial<Record<NationalStage,string>>={round32:"06-27",round16:"07-02",quarter:"07-07",semi:"07-12",third:"07-16",final:"07-17"};
export function advanceNationalBracket(t:NationalTournament){
 if(t.stage==="completed"||t.stage==="incomplete")return;
 const rows=t.fixtures.filter(f=>f.stage===t.stage);if(!rows.length||rows.some(f=>f.status==="scheduled"))return;
 if(rows.some(f=>f.status!=="played"||!f.score)){t.stage="incomplete";return;}
 const fixture=(stage:NationalStage,date:string,home:NationalCountry,away:NationalCountry,i:number):NationalCupFixture=>({id:t.id+"-"+stage+"-"+i,date:t.year+"-"+date,home,away,stage,status:"scheduled"});
 const add=(stage:NationalStage,pairs:NationalCountry[][])=>{t.stage=stage;t.fixtures.push(...pairs.map(([a,b],i)=>fixture(stage,t.format?dates[stage]!:stage==="semi"?"11-12":"11-22",a!,b!,i)));};
 if(t.stage==="group"){
  const tables=t.groups.map((_,i)=>nationalStandings(t,i));if(!t.format){if(tables.length===1)add("final",[[tables[0]![0]!.country,tables[0]![1]!.country]]);else add("semi",[[tables[0]![0]!.country,tables[1]![1]!.country],[tables[1]![0]!.country,tables[0]![1]!.country]]);return;}
  const winners=tables.map(g=>g[0]!.country),seconds=tables.map(g=>g[1]!.country),thirds=tables.map(g=>g[2]!).sort(compare).slice(0,t.format.thirds).map(r=>r.country);
  if(t.format.name===NATIONAL_FORMATS.euro.name&&tables.length===6){
   const letters=thirds.map(id=>String.fromCharCode(65+tables.findIndex(g=>g[2]!.country===id))).sort().join("");
   const allocation=euroThirdAssignment(letters);if(!allocation){t.stage="incomplete";return;}
   const third=(i:number)=>tables[allocation.charCodeAt(i)-65]![2]!.country;
   add("round16",[[winners[1]!,third(0)],[winners[0]!,seconds[2]!],[winners[5]!,third(3)],[seconds[3]!,seconds[4]!],[winners[4]!,third(2)],[winners[3]!,seconds[5]!],[winners[2]!,third(1)],[seconds[0]!,seconds[1]!]]);return;
  }
  // Generic seeded bracket; edition-specific third-place assignment remains a separate rule.
  const qualified=[...winners,...seconds,...thirds],stage=stages[qualified.length];if(!stage){t.stage="incomplete";return;}
  const groupOf=(id:NationalCountry)=>t.groups.findIndex(g=>g.includes(id));const upper=qualified.slice(0,qualified.length/2),lower=qualified.slice(qualified.length/2).reverse();const match=new Map<NationalCountry,NationalCountry>();
  const assign=(a:NationalCountry,seen:Set<NationalCountry>):boolean=>{for(const b of lower){if(groupOf(a)===groupOf(b)||seen.has(b))continue;seen.add(b);const prior=match.get(b);if(!prior||assign(prior,seen)){match.set(b,a);return true;}}return false;};
  if(upper.some(a=>!assign(a,new Set()))){t.stage="incomplete";return;}
  add(stage,upper.map(a=>[a,[...match].find(([,v])=>v===a)![0]]));return;
 }
 if(!rows.length||rows.some(f=>!f.winner)){t.stage="incomplete";return;}
 if(t.stage==="third"){t.thirdPlace=rows[0]!.winner!;const semis=t.fixtures.filter(f=>f.stage==="semi");add("final",[[semis[0]!.winner!,semis[1]!.winner!]]);return;}
 if(t.stage==="final"){const final=rows[0]!;t.champion=final.winner!;t.runnerUp=final.winner===final.home?final.away:final.home;t.stage="completed";return;}
 if(t.stage==="semi"&&t.format?.bronze){const losers=rows.map(f=>f.winner===f.home?f.away:f.home);add("third",[losers]);return;}
 const ids=rows.map(f=>f.winner!),stage=stages[ids.length];if(!stage){t.stage="incomplete";return;}add(stage,Array.from({length:ids.length/2},(_,i)=>ids.slice(i*2,i*2+2)));
}
export function finishNationalCupFixture(f:NationalCupFixture,score:[number,number],tieWinner?:NationalCountry){if(f.status!=="scheduled")return;const [h,a]=score;if(f.stage!=="group"&&h===a&&tieWinner!==f.home&&tieWinner!==f.away)return;f.score=score;f.status="played";if(f.stage!=="group")f.winner=h>a?f.home:a>h?f.away:tieWinner!;}
