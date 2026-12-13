import {pitchEffects} from "./facility-management";
import {matchEleven,bestEleven,aiSquad,nextFixture,matchLineStrength,type CareerV2,type Player} from "./career";
import {DEFAULT_TACTICS,tacticalStrength} from "./tactics";
import {coachFormation,coachTactics} from "./world-coaches";
import {simulateDetailedMatch} from "@/lib/career/simulation";
import type {Goal} from "./seasons";
import type {MatchReport} from "./match-report";
import {tacticalAdjustment} from "./sport-operations";
export function simulateUserFixture(career: CareerV2) {
  const nf=nextFixture(career);
  const ownHome=nf?.home===career.clubId;
  const rivalId=ownHome?nf?.away:nf?.home,rivalFormation=rivalId?coachFormation(career,rivalId):"4-4-2";
  const homeFormation=ownHome?career.formation:rivalFormation,awayFormation=ownHome?rivalFormation:career.formation;
  const home=ownHome?matchEleven(career):bestEleven(nf?aiSquad(career,nf.home):[],homeFormation);
  const away=ownHome?bestEleven(nf?aiSquad(career,nf.away):[],awayFormation):matchEleven(career);
  const tactics={...DEFAULT_TACTICS,...career.teamTactics,formation:career.formation};
  const rival=rivalId?coachTactics(career,rivalId):{...DEFAULT_TACTICS,formation:"4-4-2" as const};
  const hT=ownHome?tactics:rival,aT=ownHome?rival:tactics;
  const energy=(players:Player[])=>players.reduce((n,p)=>n+(p.energy??100),0)/Math.max(1,players.length);
  const h=tacticalStrength(matchLineStrength(home,homeFormation),hT,aT,energy(home)),a=tacticalStrength(matchLineStrength(away,awayFormation),aT,hT,energy(away));
  const adj=tacticalAdjustment(career),own=ownHome?h:a;own.attack+=adj;own.defense+=adj;
  const seed=`${career.season}:${nf?.competitionId??nf?.competition}:${nf?.round}:${nf?.home}:${nf?.away}`;
  const result=simulateDetailedMatch(h.overall,a.overall,seed,{home:h,away:a,neutral:!!nf?.venueOverride,pitchFactor:pitchEffects(career,nf).passing});
  const goals:Goal[]=[];
  if(nf)for(const side of ["home","away"] as const){
    const xi=(side==="home"?home:away).filter(p=>p.pos!=="GOL");
    const weighted=xi.flatMap(p=>Array(p.pos==="ATA"?5:p.pos==="MEI"?3:1).fill(p) as Player[]);
    for(const shot of result[side].shots.filter(s=>s.outcome==="goal")){
      const hash=[...seed+":"+side+":"+shot.minute+":"+goals.length].reduce((n,ch)=>(Math.imul(n,31)+ch.charCodeAt(0))>>>0,0);
      const scorer=weighted[hash%weighted.length];if(!scorer)continue;
      const options=xi.filter(p=>p.id!==scorer.id);
      const assist=hash%4!==0?options[(hash>>>8)%options.length]:undefined;
      goals.push({clubId:nf[side],playerId:scorer.id,player:scorer.name,minute:shot.minute,...(assist?{assistId:assist.id,assist:assist.name}:{})});
    }
  }
  const savedReport:MatchReport={version:1,mode:"quick",home:{shots:result.home.shots.length,target:result.home.target,xg:result.homeXg,formation:homeFormation,rating:result.homeRating,expected:result.homeExpected,saves:result.away.target-result.awayGoals},away:{shots:result.away.shots.length,target:result.away.target,xg:result.awayXg,formation:awayFormation,rating:result.awayRating,expected:result.awayExpected,saves:result.home.target-result.homeGoals},shots:[...result.home.shots.map(s=>({...s,side:"home" as const})),...result.away.shots.map(s=>({...s,side:"away" as const}))].sort((a,b)=>a.minute-b.minute)};
  return {...result,homeFormation,awayFormation,savedReport,goals:goals.sort((a,b)=>a.minute-b.minute)};
}
