import {hierarchy,fatigue} from "./manager-systems";
import type {CareerV2,Player,Fixture} from "./career";
import {ensureTraits} from "./player-traits";
import {chooseFormation,formationSlots,roleFit} from "./player-positions";

export type PlayerPromise={playerId:string;name:string;created:string;remaining:number;target:number;minutes:number;status:"active"|"fulfilled"|"missed"|"left"};
export type DressingRoom={season:string;captainId?:string;matches:{key:string;date:string;minutes:Record<string,number>}[];promises:PlayerPromise[];talked:Record<string,string>};
const clamp=(v:number,min=0,max=100)=>Math.min(max,Math.max(min,v));
const datePlus=(d:string,n:number)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
export const fixtureKey=(f:Fixture)=>JSON.stringify([f.competitionId??f.division??f.competition??"league",f.id??f.round,f.home,f.away]);
export function dressingRoom(c:CareerV2):DressingRoom{
 const prior=c.dressingRoom;if(prior?.season===c.season)return prior;
 return {season:c.season,captainId:c.squad.some(p=>p.id===prior?.captainId)?prior?.captainId:undefined,matches:[],promises:[],talked:{}};
}
export function currentCaptain(c:CareerV2){return c.squad.find(p=>p.id===c.dressingRoom?.captainId);}
export function setCaptain(c:CareerV2,id:string):CareerV2{
 if(!c.squad.some(p=>p.id===id))return c;
 return {...c,dressingRoom:{...dressingRoom(c),captainId:id}};
}
export function recentMinutes(c:CareerV2,id:string){const records=dressingRoom(c).matches.filter(m=>Object.prototype.hasOwnProperty.call(m.minutes,id));return {minutes:records.reduce((a,m)=>a+(m.minutes[id]??0),0),games:records.length};}
export function activePromise(c:CareerV2,id:string){return dressingRoom(c).promises.find(p=>p.playerId===id&&p.status==="active");}
export function promiseMinutes(c:CareerV2,id:string):{career:CareerV2;error?:string}{
 const p=c.squad.find(p=>p.id===id),room=dressingRoom(c);
 if(!p||p.injured)return {career:c,error:"Jogador indisponível para esta promessa."};
 if(activePromise(c,id))return {career:c,error:"Já existe um compromisso com este jogador."};
 if(room.promises.filter(x=>x.status==="active").length>=3)return {career:c,error:"Limite de três promessas simultâneas."};
 const last=room.promises.find(x=>x.playerId===id);
 if(last&&c.date<datePlus(last.created,21))return {career:c,error:"Aguarde 21 dias desde a última promessa."};
 return {career:{...c,dressingRoom:{...room,promises:[{playerId:id,name:p.name,created:c.date,remaining:3,target:120,minutes:0,status:"active"},...room.promises].slice(0,30)}}};
}
export function playerTalk(c:CareerV2,id:string,kind:"encourage"|"praise"):{career:CareerV2;error?:string}{
 const player=c.squad.find(p=>p.id===id),room=dressingRoom(c);
 if(!player)return {career:c,error:"Jogador fora do elenco."};
 if(room.talked[id]&&c.date<datePlus(room.talked[id]!,21))return {career:c,error:"Conversa individual disponível novamente após 21 dias."};
 const p=ensureTraits(player),morale=p.traits!.morale;
 if(kind==="encourage"&&morale>=75)return {career:c,error:"O jogador já está confiante."};
 if(kind==="praise"&&recentMinutes(c,id).minutes<90)return {career:c,error:"Elogio disponível após pelo menos 90 minutos registrados."};
 const delta=kind==="encourage"?5:3;
 return {career:{...c,squad:c.squad.map(x=>x.id===id?{...p,traits:{...p.traits!,morale:clamp(morale+delta)}}:x),dressingRoom:{...room,talked:{...room.talked,[id]:c.date}}}};
}
export function trackDressingRoom(c:CareerV2,f:Fixture,minutes:Record<string,number>){
 if(f.home==="BYE"||f.away==="BYE"||f.hg==null||f.ag==null)return;
 const room=dressingRoom(c),key=fixtureKey(f);
 if(room.matches.some(m=>m.key===key))return;
 const logged=Object.fromEntries(c.squad.map(p=>[p.id,clamp(Math.round(minutes[p.id]??0),0,90)]));
 room.matches=[...room.matches,{key,date:f.date,minutes:logged}].slice(-5);
 const captain=currentCaptain(c),loss=f.home===c.clubId?f.hg<f.ag:f.ag<f.hg;
 const morale=new Map<string,number>();
 if(captain&&(logged[captain.id]??0)>=45&&loss&&(ensureTraits(captain).traits?.leadership??0)>=65)for(const p of c.squad){if(p.id!==captain.id&&(logged[p.id]??0)>0)morale.set(p.id,1);}
 for(const promise of room.promises){
  if(promise.status!=="active")continue;
  if(!c.squad.some(p=>p.id===promise.playerId)){promise.status="left";continue;}
  promise.minutes+=logged[promise.playerId]??0;promise.remaining=Math.max(0,promise.remaining-1);
  if(promise.remaining===0){const ok=promise.minutes>=promise.target;promise.status=ok?"fulfilled":"missed";morale.set(promise.playerId,(morale.get(promise.playerId)??0)+(ok?6:-8));c.news=[{id:"promise-"+promise.playerId+"-"+promise.created,date:c.date,kind:"info",title:ok?"Compromisso cumprido":"Compromisso não cumprido",body:promise.name+" · "+promise.minutes+"/"+promise.target+" minutos nos três jogos. "+(ok?"A confiança aumentou.":"O jogador ficou insatisfeito.")},...(c.news??[])].slice(0,40);}
 }
 const last=room.matches.slice(-3);if(last.length===3)for(const p of c.squad){const played=last.reduce((n,m)=>n+(m.minutes[p.id]??0),0);if(!p.injured&&p.age>=23&&p.rating>=Math.max(65,...c.squad.filter(x=>x.pos===p.pos).map(x=>x.rating))-3&&played<45)morale.set(p.id,(morale.get(p.id)??0)-(hierarchy(p).group==="Líder"?3:2));}
 if(morale.size)c.squad=c.squad.map(p=>{if(!morale.has(p.id))return p;const x=ensureTraits(p);return {...x,traits:{...x.traits!,morale:clamp(x.traits!.morale+morale.get(p.id)!)}};});
 if(!c.squad.some(p=>p.id===room.captainId))delete room.captainId;
 c.dressingRoom=room;
}
export function recommendLineup(c:CareerV2,eligible:Player[],mode:"strong"|"fresh"|"youth"){
 const byId=new Map(eligible.map(p=>[p.id,p]));
 const weight=(p:Player)=>mode==="fresh"?p.rating*.65+((p.energy??100)-fatigue(p)*.4)*.29+(p.traits?.morale??70)*.06:mode==="youth"?p.rating*.75+(p.energy??100)*.15+(p.age<=21?9:0)+(p.traits?.morale??70)*.01:p.rating*.87+(p.energy??100)*.10+(p.traits?.morale??70)*.03;
 const chosen=chooseFormation(eligible.map(p=>({...p,rating:clamp(weight(p),1,99)})),c.formation).map(p=>byId.get(p.id)!);
 return chosen;
}
export function lineupFit(c:CareerV2,xi:Player[]){const slots=formationSlots(c.formation);return xi.reduce((sum,p,i)=>sum+(slots[i]?roleFit(p,slots[i]!):100),0);}
