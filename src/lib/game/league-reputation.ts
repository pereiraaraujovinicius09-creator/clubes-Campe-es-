import type {CareerV2} from "./career";
import {allFixtures,careerClub} from "./seasons";
import {facilities} from "./facility-management";
export type LeagueStanding={id:string;name:string;country:string;score:number;previous:number;year:string;history:{year:string;score:number}[]};
export type ReputationState={year:string;leagues:Record<string,LeagueStanding>;countries:Record<string,number>};
const clamp=(x:number,min=0,max=100)=>Math.min(max,Math.max(min,x));
export function leagueScore(c:CareerV2,id:string){const comp=c.seasonState?.competitionMeta?.find(x=>x.type==="league"&&x.teamIds.includes(id));return comp?c.worldLife?.reputation?.leagues[comp.id]?.score??careerClub(c,id).rating:careerClub(c,id).rating;}
export function recordSeasonReputation(c:CareerV2){const old=c.worldLife?.reputation;if(old?.year===c.season)return;const leagues=c.seasonState?.competitionMeta?.filter(x=>x.type==="league"&&x.teamIds.length>=2)??[];const international=new Map<string,{pts:number;games:number}>(),meta=new Map(c.seasonState?.competitionMeta?.map(x=>[x.id,x]));for(const f of allFixtures(c)){if(f.hg==null||f.ag==null||f.home==="BYE"||f.away==="BYE"||meta.get(f.competitionId??"")?.type!=="international")continue;for(const [id,gf,ga] of [[f.home,f.hg,f.ag],[f.away,f.ag,f.hg]] as const){const x=international.get(id)??{pts:0,games:0};x.games++;x.pts+=gf>ga?3:gf===ga?1:0;international.set(id,x);}}
 const scores:Record<string,LeagueStanding>={},countries:Record<string,number[]>={};for(const l of leagues){let quality=0,facility=0,commercial=0,points=0,games=0;for(const id of l.teamIds){const club=careerClub(c,id),squad=id===c.clubId?c.squad:c.otherSquads?.[id];quality+=squad?.length?[...squad].sort((a,b)=>b.rating-a.rating).slice(0,11).reduce((n,p)=>n+p.rating,0)/Math.min(11,squad.length):club.rating;facility+=facilities(c,id).quality.training;commercial+=clamp(50+Math.log10(Math.max(1,id===c.clubId?c.balance:c.aiBalances?.[id]??club.budget)/10000000)*12);const x=international.get(id);if(x){points+=x.pts;games+=x.games;}}
 const count=l.teamIds.length,prior=old?.leagues[l.id],base=prior?.score??quality/count,target=quality/count*.65+facility/count*.15+commercial/count*.1+(games?points/games/3*100:base)*.1,score=Math.round(clamp(base+clamp((target-base)*.35,-3,3))*10)/10,country=l.country??"Não identificado";scores[l.id]={id:l.id,name:l.name,country,score,previous:base,year:c.season,history:[...(prior?.history??[]),{year:c.season,score}].slice(-40)};(countries[country]??=[]).push(score);}
 const state=c.worldLife??={commercialCursor:0,sportCursor:0,localCursor:0,clubs:{},events:[]};state.reputation={year:c.season,leagues:scores,countries:Object.fromEntries(Object.entries(countries).map(([id,v])=>[id,Math.round(Math.max(...v)*10)/10]))};}

/** Starting strengths for the first season only. Never advance the season ledger to render a view. */
export function reputationForDisplay(c: CareerV2) {
  const recorded = c.worldLife?.reputation;
  if (recorded && Object.keys(recorded.leagues).length) return {...recorded,initial:false};
  const leagues: ReputationState["leagues"] = {};
  const countries: ReputationState["countries"] = {};
  const competitions = c.seasonState?.competitionMeta?.filter(m=>m.type==="league"&&m.teamIds.length>=2) ?? [];
  const divisions = c.seasonState?.divisions ?? {
    A: [...new Set(c.fixtures.filter(f=>f.competition==="league").flatMap(f=>[f.home,f.away]))],
  };
  const entries = competitions.length ? competitions : Object.entries(divisions).map(([id,teamIds])=>({
    id,teamIds,name:/^[ABCD]$/.test(id)?"Série "+id:id,country:"Brasil",
  }));
  for (const entry of entries) {
    const ids=entry.teamIds.filter(id=>id&&id!=="BYE");
    if(ids.length<2)continue;
    const sum=ids.reduce((total,id)=>total+careerClub(c,id).rating,0);
    const score=Math.round(10*sum/ids.length)/10;
    if (!Number.isFinite(score)) continue;
    const country=entry.country||"Não identificado";
    leagues[entry.id]={id:entry.id,name:entry.name,country,score,previous:score,year:c.season,history:[]};
    countries[country]=Math.max(countries[country]??0,score);
  }
  return {leagues,countries,year:c.season,initial:true};
}
