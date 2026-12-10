import type {Fixture} from "./career";
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export function phaseCalendar(f:Fixture,year:string,stageRound=0):{date:string;days:number[]}|undefined{
 const n=norm(f.competitionName??""),p=norm(f.formatPhase??""),round=Math.max(0,stageRound);
 const slot=(monthDay:string,days:number[],weeks=0)=>{const d=new Date(year+"-"+monthDay+"T12:00:00Z");d.setUTCDate(d.getUTCDate()+weeks*7);return {date:d.toISOString().slice(0,10),days};};
 if(/recopa/.test(n))return slot("02-10",[3,4],round);
 if(/libertadores|sul.americana|sudamericana/.test(n)){
  const lib=/libertadores/.test(n),days=lib?[2,3,4]:[2,3,4];
  if(/pre.libertadores 1/.test(p))return slot("02-03",days,round);
  if(/pre.libertadores 2/.test(p))return slot("02-17",days,round);
  if(/pre.libertadores 3/.test(p))return slot("03-03",days,round);
  if(/fase nacional/.test(p))return slot("03-03",days,round);
  if(/fase regular/.test(p))return slot("04-01",days,[0,1,3,5,6,8][Math.min(round,5)]??round);
  if(/playoffs/.test(p))return slot("07-14",days,round);
  if(/oitavas/.test(p))return slot("08-11",days,round);
  if(/quartas/.test(p))return slot("09-15",days,round);
  if(/semifinais/.test(p))return slot("10-20",days,round);
  if(p==="final")return slot(lib?"11-27":"11-20",[6,0]);
 }
 if(/copa do brasil/.test(n)){
  const date=/eliminatoria 128/.test(p)?"02-10":/eliminatoria 64/.test(p)?"03-10":/eliminatoria 32/.test(p)?"04-14":/oitavas|eliminatoria 16/.test(p)?"07-28":/quartas/.test(p)?"08-25":/semifinais/.test(p)?"10-20":p==="final"?"12-05":"02-10";
  return slot(date,p==="final"?[6,0]:[3,4],round);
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
