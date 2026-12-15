import type {CareerV2,Fixture} from "./career";
import {dressingRoom} from "./dressing-room";
import {clubMatches} from "./club-heart";
export type RecordedMatch=ReturnType<typeof clubMatches>[number];
const won=(c:CareerV2,m:RecordedMatch)=>m.f.winner?m.f.winner===c.clubId:m.mine>m.other;
const decisive=(f:Fixture)=>f.competition==="cup"&&/quartas|semi|final|decis/i.test(f.formatPhase??"");
const years=(a:string,b:string)=>Math.max(0,Number(a)-Number(b));
export function storyRivals(c:CareerV2,rows=clubMatches(c)){
 const rivals=new Map<string,{id:string;score:number;games:number;wins:number;draws:number;losses:number;decisions:number;last:string}>();
 for(const m of rows){
  if(years(c.season,m.year)>4)continue;
  const r=rivals.get(m.opponent)??{id:m.opponent,score:0,games:0,wins:0,draws:0,losses:0,decisions:0,last:""};
  r.games++;if(won(c,m))r.wins++;else if(m.mine===m.other&&!m.f.winner)r.draws++;else r.losses++;
  const big=decisive(m.f);if(big)r.decisions++;
  r.score+=(2+(Math.abs(m.mine-m.other)<=1?3:0)+(big?12:0)+(m.f.penalties?5:0))*Math.pow(.8,years(c.season,m.year));r.last=m.f.date;rivals.set(m.opponent,r);
 }
 return [...rivals.values()].filter(r=>r.games>=3||r.decisions>=2).map(r=>({...r,score:Math.min(100,Math.round(r.score)),level:r.score>=65?"Rivalidade intensa":r.score>=30?"Rivalidade crescente":"Confronto recorrente"})).sort((a,b)=>b.score-a.score||a.id.localeCompare(b.id)).slice(0,20);
}
export function seasonStories(c:CareerV2,rows=clubMatches(c)){
 const map=new Map<string,{year:string;games:number;wins:number;draws:number;losses:number;gf:number;ga:number;best?:RecordedMatch}>();
 for(const m of rows){const a=map.get(m.year)??{year:m.year,games:0,wins:0,draws:0,losses:0,gf:0,ga:0};a.games++;a.gf+=m.mine;a.ga+=m.other;if(won(c,m))a.wins++;else if(m.mine===m.other&&!m.f.winner)a.draws++;else a.losses++;
 if(!a.best||m.mine-m.other>a.best.mine-a.best.other)a.best=m;map.set(m.year,a);}
 return [...map.values()].sort((a,b)=>b.year.localeCompare(a.year));
}
export function historicMatches(c:CareerV2,rows=clubMatches(c)){
 return rows.flatMap(m=>{const late=(m.f.goals??[]).some(g=>g.clubId===c.clubId&&g.minute>=85),big=decisive(m.f),penalty=!!m.f.penalties,margin=Math.abs(m.mine-m.other);
 const saved=(c.historicalClips??[]).some(clip=>clip.key===m.key);
 const reasons=[...(saved?["Trecho ao vivo gravado"]:[]),...(big?["Mata-mata decisivo"]:[]),...(penalty?["Disputa de pênaltis"]:[]),...(margin>=3?["Placar marcante"]:[]),...(late&&won(c,m)&&m.mine===m.other+1?["Gol na reta final"]:[])];
 return reasons.length?[{...m,reasons,weight:(saved?7:0)+(big?5:0)+(penalty?3:0)+(margin>=3?2:0)+(late&&won(c,m)?1:0)}]:[];
 }).sort((a,b)=>b.weight-a.weight||b.f.date.localeCompare(a.f.date)).slice(0,80);
}
export function storyHeroes(c:CareerV2,rows=clubMatches(c)){
 // Only use recorded goals and current player rating, not fabricated past attributes.
 const squad=new Map(c.squad.map(p=>[p.id,p])),heroes=new Map<string,{id:string;name:string;decisiveGoals:number;academy:boolean;rating:number;last:string}>();
 const currentRatings=c.squad.map(p=>p.rating).sort((a,b)=>a-b),median=currentRatings[Math.floor(currentRatings.length/2)]??0;
 for(const m of rows){if(m.year!==c.season||!won(c,m)||m.mine!==m.other+1)continue;
 const goals=(m.f.goals??[]).filter(g=>g.clubId===c.clubId).sort((a,b)=>a.minute-b.minute),last=goals.at(-1);if(!last||goals.length!==m.mine||last.minute<85&&!decisive(m.f))continue;
 const p=squad.get(last.playerId);if(!p||p.rating>median&&!p.academy)continue;
 const old=heroes.get(p.id)??{id:p.id,name:p.name,decisiveGoals:0,academy:!!p.academy,rating:p.rating,last:""};old.decisiveGoals++;old.last=m.f.date;heroes.set(p.id,old);}
 return [...heroes.values()].sort((a,b)=>b.decisiveGoals-a.decisiveGoals||a.name.localeCompare(b.name)).slice(0,20);
}
export function storyTrophies(c:CareerV2){
 // Only archived verified cup winner fields and completed regular division tables.
 // Do not infer a title from a group or incomplete league table.
 return (c.seasonState?.history??[]).filter(h=>h.cupWinner===c.clubId).map(h=>({year:h.year,label:"Copa registrada na temporada"})).reverse();
}
export function playerJourney(c:CareerV2){
 const promises=dressingRoom(c).promises;
 const own=c.squad.map(p=>{const records=(c.transferHistory??[]).filter(t=>t.playerId===p.id&&(t.from===c.clubId||t.to===c.clubId)).sort((a,b)=>b.date.localeCompare(a.date));return {id:p.id,name:p.name,academy:!!p.academy,records,minutes:p.minutesPlayed??0,morale:p.traits?.morale,adaptation:p.traits?.adaptation,chemistry:p.traits?.chemistry,promises:promises.filter(x=>x.playerId===p.id)};});
 return own.filter(p=>p.records.length||p.promises.length||p.academy||p.minutes>0||p.morale!=null).sort((a,b)=>b.minutes-a.minutes).slice(0,60);
}
