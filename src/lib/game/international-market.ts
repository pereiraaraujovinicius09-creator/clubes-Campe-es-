import {applyUnstoredDevelopment,withoutPotential} from "./player-development";
import type {CareerV2,Player} from "./career";
import {verifiedPosition} from "./transfermarkt-positions";
import {repairPlayerValue} from "./player-economy";
import {isRetired,ageUnstoredPlayer} from "./world-retirement";
import {loadDataPack,dataPackClubDirectory} from "./datapack";
export function internationalMarket(c:CareerV2,limit=1500):Player[]{
 const pack=loadDataPack();if(!pack)return [];
 const directory=dataPackClubDirectory(),ownCountry=directory.find(x=>x.id===c.clubId)?.country;
 const excluded=new Set([...c.squad.map(p=>p.id),...c.transferredIn,...(c.loans??[]).map(l=>l.playerId)]);
 const actualOwner=new Map<string,string>();for(const [id,players] of Object.entries(c.otherSquads??{}))for(const p of players)actualOwner.set(p.id,id);
 const buckets=new Map<string,Player[]>();
 for(const entry of directory){
  if(entry.id===c.clubId||entry.country===ownCountry)continue;
  const squad=c.otherSquads?.[entry.id]??pack.squads[entry.id]??[];
  const candidates=squad.filter(p=>p.clubId===entry.id&&!isRetired(c,p)&&!excluded.has(p.id)&&(!actualOwner.has(p.id)||actualOwner.get(p.id)===entry.id)).sort((a,b)=>b.rating-a.rating).slice(0,4);
  if(!candidates.length)continue;
  const bucket=buckets.get(entry.country)??[];bucket.push(...candidates.map(p=>{const verified=verifiedPosition(p,entry.club.name,c.season);return c.otherSquads?.[entry.id]?withoutPotential(verified):applyUnstoredDevelopment(c,ageUnstoredPlayer(c,verified));}));buckets.set(entry.country,bucket);
 }
 const lists=[...buckets.values()].map(a=>a.sort((x,y)=>y.rating-x.rating)),result:Player[]=[];
 for(let i=0;result.length<limit&&lists.some(a=>i<a.length);i++)for(const list of lists){if(result.length>=limit)break;if(list[i])result.push(list[i]!);}
 return [...new Map(result.map(p=>[p.id,repairPlayerValue(p)])).values()];
}
