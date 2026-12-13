import {describe,it,expect} from "vitest";
import {createCareer,addDays,advanceDay,completeRound,nextFixture,type CareerV2} from "./career";
import {initializeSeason,allFixtures,seasonFinished,startNextSeason,careerClub,roundRobin} from "./seasons";
import {initializeProfession,profession,acceptCareerOffer,tickArchivedClubs} from "./professional-career";
import {simulateUserFixture} from "./user-fixture";
import {finance} from "./finance";
import {requestBuild} from "./property-office";
describe("Integrated career continuity",()=>{
 it("continues former club debt and construction without charging the new club",()=>{
  let c=initializeSeason(createCareer("T","corinthians"));c.balance=200000000;c=requestBuild(c,"gym").career;initializeProfession(c);
  const old=c.clubId,target=allFixtures(c).find(f=>f.home!==old&&f.home!=="BYE")!.home;
  profession(c).offers.push({id:"job",clubId:target,role:"both",date:c.date,expires:addDays(c.date,30),reason:"test"});
  const r=acceptCareerOffer(c,"job");expect(r.error).toBeUndefined();c=r.career;const balance=c.balance,archive=c.profession!.archives[old]!,debt=archive.debt;
  const cash=c.aiBalances![old]!,start=c.date;c.date=addDays(start,31);tickArchivedClubs(c);expect(c.balance).toBe(balance);expect(c.aiBalances![old]).toBeLessThan(cash);expect(archive.debt).toBeLessThan(debt);expect(archive.lastEconomicDate).toBe(c.date);
  const snapshot=JSON.stringify(c);tickArchivedClubs(c);expect(JSON.stringify(c)).toBe(snapshot);
 });
 it("runs a reduced two-season career through the real daily and match engines",()=>{
  let c=initializeSeason(createCareer("T","corinthians"));
  const ids=["corinthians","flamengo","santos","bahia","botafogo","gremio","internacional","vasco"];
  const second=["atletico-mg","cruzeiro","coritiba","remo","vitoria","mirassol","chapecoense","athletico-pr"];
  c.seasonState!.competitionMeta=[];c.seasonState!.competitionFixtures={};c.seasonState!.cup=[];c.seasonState!.divisions={A:ids,B:second};
  c.fixtures=[...roundRobin(ids,c.season,"A",addDays(c.date,5)),...roundRobin(second,c.season,"B",addDays(c.date,5))];
  const first=c.season;
  for(let year=0;year<2;year++){
   let count=0;
   while(!seasonFinished(c)&&count++<750){
    const f=nextFixture(c);if(f&&f.date<=c.date){const res=simulateUserFixture(c);c=completeRound(c,res.homeGoals,res.awayGoals,res.goals,undefined,undefined,undefined,res.savedReport);}
    else{const r=advanceDay(c,true);expect(r.blocked).toBeUndefined();c=r.career;}
   }
   expect(seasonFinished(c)).toBe(true);expect(Number.isFinite(c.balance)).toBe(true);expect(c.squad.every(p=>Number.isFinite(p.energy??100)&&(p.energy??100)>=0&&(p.energy??100)<=100)).toBe(true);
   if(year===0){const r=startNextSeason(c);expect(r.error).toBeUndefined();c=r.career;expect(c.season).toBe(String(Number(first)+1));expect(c.seasonState!.history.some(h=>h.year===first)).toBe(true);}
  }
 },180000);
});
import {resignProfessionalJob,isUnemployed,canCoach,canPreside,allowedManualUpdate} from "./professional-career";
it("continues the calendar and automatically plays the observed club during unemployment",()=>{let c=initializeSeason(createCareer("T","corinthians"));c.fixtures=[{home:c.clubId,away:"flamengo",round:1,date:c.date,competition:"league",division:"A"}];c.seasonState!.cup=[];c.seasonState!.competitionFixtures={};c.seasonState!.competitionMeta=[];c=resignProfessionalJob(c).career;expect(isUnemployed(c)).toBe(true);expect(canCoach(c)).toBe(false);expect(canPreside(c)).toBe(false);expect(allowedManualUpdate(c,{...c,balance:123},"financas")).toBe(false);const rep=profession(c).coachRep,day=c.date;const result=advanceDay(c);expect(result.blocked).toBeUndefined();expect(result.career.date).toBe(addDays(day,1));expect(result.career.fixtures[0]?.hg).toBeDefined();expect(profession(result.career).coachRep).toBe(rep);});
import {youthPairOrder} from "./academy";
it("schedules every youth opponent home and away without duplicates",()=>{const clubs=["a","b","c","d","e","f"],pairs:string[]=[];for(let r=0;r<10;r++){const row=youthPairOrder(clubs,r);expect(new Set(row).size).toBe(6);for(let i=0;i<row.length;i+=2)pairs.push(row[i]+":"+row[i+1]);}expect(pairs.length).toBe(30);expect(new Set(pairs).size).toBe(30);});