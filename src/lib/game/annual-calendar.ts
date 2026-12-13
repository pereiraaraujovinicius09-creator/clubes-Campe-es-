import type {Fixture} from "./career";
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function phaseCalendar(f:Fixture,year:string,stageRound=0):{date:string;days:number[]}|undefined{
 const n=norm(f.competitionName??""),p=norm(f.formatPhase??""),round=Math.max(0,stageRound);
 const slot=(monthDay:string,days:number[],weeks=0)=>{const d=new Date(year+"-"+monthDay+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+weeks*7);return {date:d.toISOString().slice(0,10),days};};
 if(/mundial de clubes|club world cup|copa do mundo de clubes/.test(n)){
  if(/fase regular/.test(p))return slot("06-14",[0,1,2,3,4,5,6],round);
  if(/oitavas/.test(p))return slot("07-01",[0,1,2,3,4,5,6]);
  if(/quartas/.test(p))return slot("07-05",[0,1,2,3,4,5,6]);
  if(/semifinais/.test(p))return slot("07-09",[0,1,2,3,4,5,6]);
  if(p==="final")return slot("07-13",[0,1,2,3,4,5,6]);
 }
 if(/recopa/.test(n))return slot("02-10",[3,4],round);
 if(/libertadores|sul.americana|sudamericana/.test(n)){
  const lib=/libertadores/.test(n),days=lib?[2,3,4]:[2,3,4];
  if(/pre.libertadores 1/.test(p))return slot("02-03",days,round);
  if(/pre.libertadores 2/.test(p))return slot("02-17",days,round);
  if(/pre.libertadores 3/.test(p))return slot("03-03",days,round);
  if(/fase nacional/.test(p))return slot("03-03",days,round);
  if(/fase regular/.test(p))return slot(year==="2027"?"04-07":"04-01",days,year==="2027"?[0,1,3,4,6,7][Math.min(round,5)]??round:[0,1,3,5,6,8][Math.min(round,5)]??round);
  if(/playoffs/.test(p))return slot("07-14",days,round);
  if(/oitavas/.test(p))return slot("08-11",days,round);
  if(/quartas/.test(p))return slot(year==="2027"?"09-08":"09-15",days,round);
  if(/semifinais/.test(p))return slot(year==="2027"?"10-13":"10-20",days,round);
  if(p==="final")return slot(lib?"11-27":"11-20",[6,0]);
 }
 if(/copa do brasil/.test(n)){
  // CBF 09/10/2026: official 2027 dates; later seasons use a recurring template.
  const y2026=year==="2026",exact=year==="2027";
  const days=[2,3,4,6,0];
  const pick=(dates:string[])=>slot(dates[Math.min(round,dates.length-1)]!,exact?[new Date(year+"-"+dates[Math.min(round,dates.length-1)]+"T12:00:00Z").getUTCDay(),...days]:days);
  if(/quartas/.test(p))return pick(y2026?["08-25","09-01"]:["08-22","08-29"]);
  if(/semifinais/.test(p))return pick(y2026?["11-04","11-07"]:["10-31","11-07"]);
  if(p==="final")return slot(y2026?"12-06":"12-05",[6,0,3]);
  if(/oitavas|eliminatoria 16/.test(p))return pick(y2026?["08-02","08-05"]:["05-12","06-02"]);
  if(/eliminatoria 32|fase 5/.test(p))return pick(y2026?["04-22","05-13"]:["03-17","04-21"]);
  if(/eliminatoria 64/.test(p))return slot(y2026?"03-04":"02-10",days,round);
  if(/eliminatoria 128|preliminar|fase 1/.test(p))return slot(y2026?"02-18":"01-06",days,round);
  return slot(y2026?"03-04":"01-27",days,round);
 }
 if(/brasileir.*serie b/.test(n)&&/playoff|acesso/.test(p))return slot("11-17",[3,6,0],round);
 if(/brasileir.*serie c/.test(n)&&/decisiva/.test(p))return slot("08-25",[3,6,0],round);
 if(/brasileir.*serie d/.test(n)&&f.competition==="cup"){
  const date=/64/.test(p)?"07-14":/32/.test(p)?"07-28":/oitavas/.test(p)?"08-11":/quartas/.test(p)?"08-25":/semi|adicional/.test(p)?"09-08":"09-22";
  return slot(date,[3,6,0],round);
 }
 return undefined;
}
export function stageOffset(f:Fixture,rows:Fixture[]):number{
 const phase=rows.filter(x=>x.formatPhase===f.formatPhase);
 if(!phase.length)return 0;
 const first=Math.min(...phase.map(x=>x.round));
 // Two-legged fixtures sometimes share a round, so preserve separate leg weeks.
 return Math.max(0,f.round-first)+(f.id?.endsWith("-volta")&&phase.some(x=>x.round===f.round&&x.id===f.id?.replace(/-volta$/,"-ida"))?1:0);
}

export function annualPhaseSlots(rows:Fixture[],year:string){
 const starts=new Map<string,number>(),legs=new Map<string,number>();
 const key=(f:Fixture)=>(f.competitionId??f.competitionName??f.division??"")+"|"+(f.formatPhase??"");
 for(const f of rows){const k=key(f);starts.set(k,Math.min(starts.get(k)??Infinity,f.round));if(f.id)legs.set(f.id,f.round);}
 return new Map(rows.map(f=>[f,phaseCalendar(f,year,Math.max(0,f.round-(starts.get(key(f))??f.round))+(f.id?.endsWith("-volta")&&legs.get(f.id.replace(/-volta$/,"-ida"))===f.round?1:0))]));
}

// 38 official Série A base dates from the 2027 CBF calendar.
export const brazilA2027=["01-27","02-03","02-10","02-17","03-10","03-14","03-21","04-01","04-04","04-11","04-18","04-25","05-02","05-09","05-16","05-23","05-30","06-06","06-17","07-28","08-01","08-04","08-08","08-15","08-25","09-01","09-05","09-12","09-19","10-07","10-10","10-17","10-24","10-27","11-03","11-21","11-28","12-01"];
