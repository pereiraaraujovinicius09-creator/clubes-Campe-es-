import type {DataPackCompetition} from "./datapack";
import type {Club} from "./clubs";
const norm=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
export const brazilCupName=(s:string)=>/copa.*dobrasil|braziliancup|brazilcup/.test(norm(s))&&!/sub17|sub20|feminin/.test(norm(s));
export const libName=(s:string)=>/libertadores/.test(norm(s))&&!/sub17|sub20|feminin|recopa/.test(norm(s));
export const sulName=(s:string)=>/sulamericana|sudamericana/.test(norm(s))&&!/recopa|sub17|sub20|feminin/.test(norm(s));
const southCountries=[["brasil","brazil"],["argentina"],["bolivia"],["chile"],["colombia"],["ecuador","equador"],["paraguay","paraguai"],["peru"],["uruguay","uruguai"],["venezuela"]];
const unique=(ids:string[])=>[...new Set(ids)];
const tier=(c:DataPackCompetition)=>Number(String(c.raw["code"]??"").match(/^D([1-9][0-9]*)$/i)?.[1]??({"1410":1,"1420":2,"1424":3,"13200":4}[c.id]??0));
export function repairSouthAmericanCatalog(input:DataPackCompetition[],clubs:Club[]):DataPackCompetition[]{
 const valid=new Map(clubs.map(c=>[c.id,c])),result=input.map(c=>({...c,teamIds:unique(c.teamIds.filter(id=>valid.has(id)))}));
 const byRating=(a:string,b:string)=>(valid.get(b)?.rating??0)-(valid.get(a)?.rating??0)||a.localeCompare(b);
 const nation=(c:DataPackCompetition,n:number)=>southCountries[n]!.includes(norm(c.country??""));
 const national=(n:number)=>result.filter(c=>c.type==="league"&&nation(c,n)&&tier(c)===1).sort((a,b)=>b.teamIds.length-a.teamIds.length)[0];
 const top=southCountries.map((_,n)=>national(n));
 const lib=result.find(c=>c.type==="international"&&libName(c.name)),sul=result.find(c=>c.type==="international"&&sulName(c.name));
 // Never replace a full participant list from the pack. If the installed
 // pack has only an incomplete list, explicitly generate simulated places
 // from its real national top-flight clubs rather than inventing new clubs.
 const complete=(comp:DataPackCompetition,target:number,excluded:Set<string>,quotas:number[])=>{
  if(comp.teamIds.length===target&&!comp.teamIds.some(id=>excluded.has(id)))return;
  if(!top.every(c=>c&&c.teamIds.length>=8)||comp.teamIds.length>target)return;
  const selected=comp.teamIds.filter(id=>!excluded.has(id));
  if(selected.length>target)return;
  for(let n=0;n<top.length;n++){
   const league=top[n]!,pool=[...league.teamIds].sort(byRating);
   for(const id of pool){if(selected.length>=target||selected.filter(k=>pool.includes(k)).length>=quotas[n]!)break;if(!selected.includes(id)&&!excluded.has(id))selected.push(id);}
  }
  const rest=unique(top.flatMap(c=>c!.teamIds)).sort(byRating);
  for(const id of rest)if(selected.length<target&&!selected.includes(id)&&!excluded.has(id))selected.push(id);
  if(selected.length===target){comp.teamIds=selected;comp.raw={...comp.raw,simulatedMembership:true};}
 };
 if(lib&&lib.teamIds.length<47)complete(lib,47,new Set((sul?.teamIds??[]).filter(id=>!lib.teamIds.includes(id))),[8,6,4,4,4,4,4,4,4,4]);
 if(sul)complete(sul,44,new Set(lib?.teamIds??[]),[6,6,4,4,4,4,4,4,4,4]);
 const brazil=result.filter(c=>c.type==="league"&&nation(c,0)&&tier(c)>=1&&tier(c)<=4);
 const upper=brazil.filter(c=>tier(c)<=3).sort((a,b)=>tier(a)-tier(b)).flatMap(c=>c.teamIds);
 const lower=brazil.filter(c=>tier(c)===4).flatMap(c=>c.teamIds).sort(byRating);
 let cup=result.find(c=>brazilCupName(c.name));
 if(!cup&&unique([...upper,...lower]).length>=128){
  cup={id:"brazil-cup-2027",name:"Copa do Brasil",type:"cup",country:brazil[0]?.country??"Brasil",teamIds:[],raw:{simulatedMembership:true}};result.push(cup);
 }
 if(cup){
  cup.type="cup";cup.name="Copa do Brasil";cup.country=brazil[0]?.country??cup.country??"Brasil";
  if(cup.teamIds.length<128){
   const ids=unique([...cup.teamIds,...upper,...lower]).slice(0,128);
   if(ids.length===128){cup.teamIds=ids;cup.raw={...cup.raw,simulatedMembership:true};}
  }
 }
 return result;
}
