import {computeTable,type Fixture} from "./career";
import type {DataPackCompetition} from "./datapack";
export type DrawClub={id:string;rating:number;country?:string;city?:string};
const norm=(x:string|undefined)=>String(x??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function drawRandom(seed:string){
 let n=2166136261;for(let i=0;i<seed.length;i++)n=Math.imul(n^seed.charCodeAt(i),16777619);
 return ()=>{n=(n+0x6D2B79F5)|0;let t=Math.imul(n^(n>>>15),1|n);t^=t+Math.imul(t^(t>>>7),61|t);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function shuffled<T>(ids:T[],random:()=>number):T[]{const a=[...ids];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j]!,a[i]!];}return a;}
export function balancedGroupDraw(clubs:DrawClub[],count:number,seed:string,continental=false):string[][]{
 if(!Number.isInteger(count)||count<1||count>clubs.length||clubs.length%count||new Set(clubs.map(c=>c.id)).size!==clubs.length)throw Error("Participantes incompatíveis com os grupos.");
 const random=drawRandom(seed),ranked=shuffled(clubs,random).sort((a,b)=>b.rating-a.rating);
 const groups:DrawClub[][]=Array.from({length:count},()=>[]);
 // One club from each strength pot. Search multiple seeded valid allocations and
 // retain the smallest number of same-country/city conflicts; no duplicate clubs.
 let best:string[][]|undefined,bestCost=Infinity;
 const clash=(a:DrawClub,b:DrawClub)=>continental?(norm(a.country)&&norm(a.country)===norm(b.country)?1:0):(norm(a.city)&&norm(a.city)===norm(b.city)?1:0);
 for(let attempt=0;attempt<24;attempt++){
  groups.forEach(g=>g.length=0);let cost=0;
  for(let p=0;p<ranked.length/count;p++){
   const pot=shuffled(ranked.slice(p*count,(p+1)*count),random),available=shuffled(Array.from({length:count},(_,i)=>i),random);
   for(const club of pot){available.sort((a,b)=>groups[a]!.reduce((v,x)=>v+clash(club,x),0)-groups[b]!.reduce((v,x)=>v+clash(club,x),0));const i=available.shift()!;cost+=groups[i]!.reduce((v,x)=>v+clash(club,x),0);groups[i]!.push(club);}
  }
  if(cost<bestCost){best=groups.map(g=>g.map(c=>c.id));bestCost=cost;}
  if(cost===0)break;
 }
 return best!;
}
export type FixtureGroup={key:string;phase:string;name:string;ids:string[];fixtures:Fixture[]};
export function fixtureGroups(rows:Fixture[]):FixtureGroup[]{
 const league=rows.filter(f=>f.competition!=="cup"&&f.home!=="BYE"&&f.away!=="BYE"),map=new Map<string,FixtureGroup>();
 for(const f of league){if(f.formatGroup==="Interconferência")continue;
  const phase=f.formatPhase??"Fase regular",name=f.formatGroup??"Tabela geral",key=phase+"|"+name;
  const g=map.get(key)??{key,phase,name,ids:[],fixtures:[]};g.fixtures.push(f);map.set(key,g);
 }
 const result:FixtureGroup[]=[];
 for(const g of map.values()){
  // Old saves may have genuine separate groups but no group labels. Recover
  // only disconnected components; do not infer groups from a connected league.
  if(g.name==="Tabela geral"){
   const adjacent=new Map<string,Set<string>>();
   for(const f of g.fixtures){if(!adjacent.has(f.home))adjacent.set(f.home,new Set());if(!adjacent.has(f.away))adjacent.set(f.away,new Set());adjacent.get(f.home)!.add(f.away);adjacent.get(f.away)!.add(f.home);}
   const seen=new Set<string>(),components:string[][]=[];
   for(const id of adjacent.keys()){if(seen.has(id))continue;const stack=[id],ids:string[]=[];seen.add(id);while(stack.length){const x=stack.pop()!;ids.push(x);for(const y of adjacent.get(x)??[]){if(!seen.has(y)){seen.add(y);stack.push(y);}}}components.push(ids);}
   if(components.length>1){components.forEach((ids,i)=>{const set=new Set(ids),name="Grupo "+String.fromCharCode(65+i);result.push({key:g.phase+"|"+name,phase:g.phase,name,ids,fixtures:g.fixtures.filter(f=>set.has(f.home)&&set.has(f.away))});});continue;}
  }
  g.ids=[...new Set(g.fixtures.flatMap(f=>[f.home,f.away]))];result.push(g);
 }
 return result.sort((a,b)=>Math.min(...a.fixtures.map(f=>f.round))-Math.min(...b.fixtures.map(f=>f.round))||a.name.localeCompare(b.name,"pt-BR",{numeric:true}));
}

export function groupStandings(group:FixtureGroup,rows:Fixture[],rules?:DataPackCompetition["rules"]){
 const league=rows.filter(f=>f.competition!=="cup"&&f.home!=="BYE"&&f.away!=="BYE");
 // Split leagues retain the points earned against clubs from both later groups.
 // MLS conference rankings include interconference games. Brazilian C's
 // decisive quadrangular and other ordinary group phases start from zero.
 const cumulative=["Título","Permanência","Intermediário","Leste","Oeste"].includes(group.name);
 if(!cumulative)return computeTable(group.fixtures,group.ids,rules);
 const fs=league.filter(f=>f.round<=Math.max(...group.fixtures.map(x=>x.round),...league.filter(x=>x.formatPhase===group.phase).map(x=>x.round)));
 const ids=[...new Set(fs.flatMap(f=>[f.home,f.away]))];
 return computeTable(fs,ids,rules).filter(r=>group.ids.includes(r.clubId));
}

export type DrawEvent={key:string;phase:string;kind:"groups"|"ties";groups:FixtureGroup[];ties:Fixture[];total:number};
export const isBrazilDrawCup=(name:string)=>/copa do brasil/.test(norm(name));
/** Only a live, unplayed draw window is actionable. Fixtures are the committed
 * result; revealing them must never regenerate a schedule or alter its teams. */
export function currentDrawEvent(year:string,id:string,name:string,rows:Fixture[],clubId:string,meta?:DataPackCompetition):DrawEvent|undefined{
 const real=rows.filter(f=>f.home!=="BYE"&&f.away!=="BYE");
 const started=(fs:Fixture[])=>fs.some(f=>f.hg!=null||f.ag!=null);
 const groups=fixtureGroups(rows).filter(g=>g.name.startsWith("Grupo "));
 if(isBrazilDrawCup(name)){
  const latest=[...real].sort((a,b)=>b.round-a.round)[0];if(!latest||latest.competition!=="cup")return;
  const phase=latest.formatPhase??"Fase "+latest.round;
  const stage=real.filter(f=>f.competition==="cup"&&(latest.formatPhase?f.formatPhase===phase:f.round===latest.round));
  const ties=stage.filter(f=>!f.id?.endsWith("-volta"));
  if(ties.length<2||started(stage)||!stage.some(f=>f.home===clubId||f.away===clubId)||real.some(f=>f.round<Math.min(...stage.map(x=>x.round))&&(f.hg==null||f.ag==null)))return;
  return {key:year+"|"+id+"|ties|"+phase,phase,kind:"ties",groups:[],ties,total:ties.length};
 }
 // Fixed regional leagues and groups allocated by the previous standings are
 // not new draws. Only initial group allocation of a drawn competition.
 if(meta?.type==="league"&&!/brasileir.*serie d|serie d.*brasileir|primera division|liga profesional/.test(norm(name)))return;
 const phase=groups[0]?.phase;if(!phase||/decisiva|quadrangular|permanencia|titulo/.test(norm(phase)))return;
 const stage=groups.filter(g=>g.phase===phase),fs=stage.flatMap(g=>g.fixtures);
 if(stage.length<2||started(fs)||!stage.some(g=>g.ids.includes(clubId))||real.some(f=>f.round<Math.min(...fs.map(x=>x.round))&&(f.hg==null||f.ag==null)))return;
 return {key:year+"|"+id+"|groups|"+phase,phase,kind:"groups",groups:stage,ties:[],total:stage.reduce((n,g)=>n+g.ids.length,0)};
}
export function pendingDrawEvent(year:string,id:string,name:string,rows:Fixture[],clubId:string,reveals:Record<string,number>={},meta?:DataPackCompetition){
 const event=currentDrawEvent(year,id,name,rows,clubId,meta);
 return event&&(reveals[event.key]??0)<event.total?event:undefined;
}
