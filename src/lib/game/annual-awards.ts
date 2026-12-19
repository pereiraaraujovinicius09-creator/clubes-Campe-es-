import type {CareerV2,Fixture,Player,Pos} from "./career";
import type {Role} from "./player-positions";
import {formationSlots,roleFit} from "./player-positions";
export type AnnualStat={id:string;name:string;clubId:string;pos:Pos;role?:Role;rating:number;apps:number;minutes:number;wins:number;goals:number;assists:number;cleanSheets:number;conceded:number};
export type AwardPlayer=AnnualStat&{score:number;slot?:Role};
export type AnnualAwards={year:string;scope:string;ball?:AwardPlayer;boot?:AwardPlayer;keeper?:AwardPlayer;team:AwardPlayer[];matches:number};
export type Participant={player:Player;minutes:number};
export function trackAnnualMatch(c:CareerV2,f:Fixture,home:Participant[],away:Participant[]){
 if(f.hg==null||f.ag==null||f.home==="BYE"||f.away==="BYE")return;
 const state=c.annualStats??{year:c.season,matches:0,players:{}};
 if(state.year!==c.season){state.year=c.season;state.matches=0;state.players={};}
 state.matches++;
 for(const [side,players] of [["home",home],["away",away]] as const){
  const clubId=f[side],gf=side==="home"?f.hg:f.ag,ga=side==="home"?f.ag:f.hg;
  for(const {player:p,minutes} of players){
   if(minutes<=0)continue;
   const stat=state.players[p.id]??{id:p.id,name:p.name,clubId,pos:p.pos,...(p.role?{role:p.role}:{}),rating:p.rating,apps:0,minutes:0,wins:0,goals:0,assists:0,cleanSheets:0,conceded:0};
   stat.clubId=clubId;stat.rating=p.rating;stat.pos=p.pos;if(p.role)stat.role=p.role;else delete stat.role;stat.apps++;stat.minutes+=Math.min(90,minutes);if(gf>ga)stat.wins++;
   if(p.pos==="GOL"&&minutes>=60){stat.conceded+=ga;if(ga===0)stat.cleanSheets++;}
   if(p.pos==="DEF"&&minutes>=60&&ga===0)stat.cleanSheets++;
   state.players[p.id]=stat;
  }
 }
 for(const goal of f.goals??[]){
  if(state.players[goal.playerId])state.players[goal.playerId]!.goals++;
  if(goal.assistId&&state.players[goal.assistId])state.players[goal.assistId]!.assists++;
 }
 c.annualStats=state;
}
export function calculateAwards(c:CareerV2,fixtures:Fixture[]):AnnualAwards{
 const stats=Object.values(c.annualStats?.year===c.season?c.annualStats.players:{});
 // Use only recorded participation. Previous saves lacking lineup records may
 // still have goal/assist totals, but no invented appearances or clean sheets.
 const statsById=new Map(stats.map(p=>[p.id,{...p}]));
 for(const f of fixtures)for(const g of f.goals??[]){
  const existing=statsById.get(g.playerId);
  if(!existing){const p=[...c.squad,...(c.otherSquads?.[g.clubId]??[])].find(x=>x.id===g.playerId);if(p)statsById.set(g.playerId,{id:p.id,name:p.name,clubId:g.clubId,pos:p.pos,...(p.role?{role:p.role}:{}),rating:p.rating,apps:0,minutes:0,wins:0,goals:0,assists:0,cleanSheets:0,conceded:0});}
 }
 const recorded=new Map<string,{goals:number;assists:number}>();
 for(const f of fixtures)for(const g of f.goals??[]){const a=recorded.get(g.playerId)??{goals:0,assists:0};a.goals++;recorded.set(g.playerId,a);if(g.assistId){const b=recorded.get(g.assistId)??{goals:0,assists:0};b.assists++;recorded.set(g.assistId,b);}}
 const candidates=[...statsById.values()].map(p=>({...p,goals:Math.max(p.goals,recorded.get(p.id)?.goals??0),assists:Math.max(p.assists,recorded.get(p.id)?.assists??0)}));
 const score=(p:AnnualStat)=>{const matches=Math.max(1,p.minutes/90),performance=p.pos==="GOL"?p.cleanSheets*4-p.conceded*.25:p.goals*(p.pos==="DEF"?5:3)+p.assists*2.5+p.cleanSheets*1.5;return performance+p.wins*.65+Math.min(45,matches)*.35+p.rating*.045;};
 const ranked=candidates.filter(p=>p.apps>0||p.goals>0||p.assists>0).map(p=>({...p,score:Math.round(score(p)*10)/10})).sort((a,b)=>b.score-a.score||b.goals-a.goals||a.id.localeCompare(b.id));
 const ball=ranked[0],boot=ranked.filter(p=>p.goals>0).sort((a,b)=>b.goals-a.goals||a.minutes-b.minutes||b.assists-a.assists||a.id.localeCompare(b.id))[0];
 const keeper=ranked.filter(p=>p.pos==="GOL"&&p.minutes>=60).sort((a,b)=>b.cleanSheets-a.cleanSheets||a.conceded/Math.max(1,a.minutes)-b.conceded/Math.max(1,b.minutes)||b.minutes-a.minutes||a.id.localeCompare(b.id))[0];
 const used=new Set<string>(),team:AwardPlayer[]=[];
 for(const slot of formationSlots("4-3-3")){
  const options=ranked.filter(p=>p.apps>0&&p.pos===slot.group&&!used.has(p.id)).sort((a,b)=>roleFit(a,slot)-roleFit(b,slot)||b.score-a.score||a.id.localeCompare(b.id));
  const winner=slot.group==="GOL"&&keeper&&!used.has(keeper.id)?keeper:options[0];if(winner){team.push({...winner,slot:slot.role});used.add(winner.id);}
 }
 return {year:c.season,scope:"Competições simuladas nesta carreira",...(ball?{ball}:{}),...(boot?{boot}:{}),...(keeper?{keeper}:{}),team,matches:c.annualStats?.matches??0};
}
