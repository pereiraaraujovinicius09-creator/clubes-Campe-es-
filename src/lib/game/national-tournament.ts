import type {NationalCountry} from "./national-career";
import {seeded} from "./player-traits";
export type NationalStage="group"|"semi"|"final";
export type NationalCupFixture={id:string;date:string;home:NationalCountry;away:NationalCountry;stage:NationalStage;group?:number;status:"scheduled"|"played"|"unavailable";score?:[number,number];winner?:NationalCountry;attempts?:number};
export type NationalTournament={id:string;year:string;name:string;groups:NationalCountry[][];fixtures:NationalCupFixture[];stage:NationalStage|"completed"|"incomplete";champion?:NationalCountry;runnerUp?:NationalCountry};
const roundDates=["03-24","06-12","09-10"];
export function createNationalTournament(year:string,managed:NationalCountry,eligible:NationalCountry[],name="Copa internacional simulada"):NationalTournament|undefined{
 const candidates=[...new Set(eligible)].filter(x=>x!==managed);if(!eligible.includes(managed)||candidates.length<3)return;
 const rng=seeded("national-cup:"+year+":"+managed+":"+name);for(let i=candidates.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[candidates[i],candidates[j]]=[candidates[j]!,candidates[i]!];}
 const teams=[managed,...candidates.slice(0,candidates.length>=7?7:3)],groups=teams.length===8?[teams.slice(0,4),teams.slice(4)]:[teams],id="national-cup-"+year+"-"+managed;
 const fixtures:NationalCupFixture[]=[];const pairs=[[[0,3],[1,2]],[[0,2],[3,1]],[[0,1],[2,3]]];
 groups.forEach((g,k)=>pairs.forEach((round,r)=>round.forEach(([a,b],m)=>fixtures.push({id:id+"-g"+k+"-"+r+"-"+m,date:year+"-"+roundDates[r],home:g[a!]!,away:g[b!]!,stage:"group",group:k,status:"scheduled"}))));
 return {id,year,name,groups,fixtures,stage:"group"};
}
export function nationalStandings(t:NationalTournament,group:number){
 const rows=(t.groups[group]??[]).map(country=>({country,played:0,points:0,gf:0,ga:0,wins:0}));
 for(const f of t.fixtures){if(f.group!==group||f.status!=="played"||!f.score)continue;const h=rows.find(x=>x.country===f.home)!,a=rows.find(x=>x.country===f.away)!,[hg,ag]=f.score;h.played++;a.played++;h.gf+=hg;h.ga+=ag;a.gf+=ag;a.ga+=hg;if(hg>ag){h.points+=3;h.wins++;}else if(ag>hg){a.points+=3;a.wins++;}else{h.points++;a.points++;}}
 return rows.sort((a,b)=>b.points-a.points||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf||a.country.localeCompare(b.country));
}
export function advanceNationalBracket(t:NationalTournament){
 if(t.stage==="completed"||t.stage==="incomplete")return;
 const rows=t.fixtures.filter(f=>f.stage===t.stage);if(!rows.length||rows.some(f=>f.status==="scheduled"))return;
 if(rows.some(f=>f.status!=="played"||!f.score)){t.stage="incomplete";return;}
 const fixture=(stage:NationalStage,date:string,home:NationalCountry,away:NationalCountry,i:number):NationalCupFixture=>({id:t.id+"-"+stage+"-"+i,date:t.year+"-"+date,home,away,stage,status:"scheduled"});
 if(t.stage==="group"){const a=nationalStandings(t,0);if(t.groups.length===1){t.stage="final";t.fixtures.push(fixture("final","11-22",a[0]!.country,a[1]!.country,0));return;}
 const b=nationalStandings(t,1);t.stage="semi";t.fixtures.push(fixture("semi","11-12",a[0]!.country,b[1]!.country,0),fixture("semi","11-12",b[0]!.country,a[1]!.country,1));return;}
 if(rows.some(f=>!f.winner)){t.stage="incomplete";return;}
 if(t.stage==="semi"){t.stage="final";t.fixtures.push(fixture("final","11-22",rows[0]!.winner!,rows[1]!.winner!,0));return;}
 const final=rows[0]!;t.champion=final.winner;t.runnerUp=final.winner===final.home?final.away:final.home;t.stage="completed";
}
export function finishNationalCupFixture(f:NationalCupFixture,score:[number,number],tieWinner?:NationalCountry){if(f.status!=="scheduled")return;const [h,a]=score;if(f.stage!=="group"&&h===a&&tieWinner!==f.home&&tieWinner!==f.away)return;f.score=score;f.status="played";if(f.stage!=="group")f.winner=h>a?f.home:a>h?f.away:tieWinner;}
