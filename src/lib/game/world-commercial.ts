import type {CareerV2,Fixture} from "./career";
import type {Club} from "./clubs";
import {facilities} from "./facility-management";
import {seeded} from "./player-traits";
export type AiCommercialSlot={slot:string;name:string;weekly:number;until:string;arrears:number;resumeOn?:string};
export type WorldCommerce={fans:number;matches:number;members:number;price:number;discount:number;lastMonth:string;lastDate:string;slots:AiCommercialSlot[];revenue:number;gate:number};
const clamp=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));
const datePlus=(s:string,n:number)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
const days=(a:string,b:string)=>Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/86400000));
const month=(s:string)=>Number(s.slice(0,4))*12+Number(s.slice(5,7));
const brands=["Horizonte","Vértice","Nexus","Ponte","Aurora","Meridiano"];
export function worldCommerce(c:CareerV2,id:string):WorldCommerce{
 return (c.worldLife!.commerce??={})[id]??={fans:65,matches:0,members:0,price:40,discount:20,lastMonth:c.date.slice(0,7),lastDate:c.date,slots:[],revenue:0,gate:0};
}
function slot(c:CareerV2,club:Club,s:WorldCommerce,name:string,weight:number):AiCommercialSlot{
 const r=seeded("ai-slot:"+club.id+":"+name+":"+c.date);
 return {slot:name,name:"Parceiro fictício "+brands[Math.floor(r()*brands.length)],weekly:Math.max(1000,Math.round((club.capacity*2+Math.max(0,club.budget)*.002)*weight*(.6+s.fans/100)*(.8+r()*.4)/1000)*1000),until:datePlus(c.date,365+Math.floor(r()*2)*365),arrears:0};
}
export function settleWorldCommerce(c:CareerV2,club:Club):number{
 const s=worldCommerce(c,club.id),elapsed=days(s.lastDate,c.date);if(!elapsed)return 0;
 let income=0;
 const count=Math.min(24,Math.max(0,month(c.date)-month(s.lastMonth+"-01")));
 for(let i=0;i<count;i++){const quality=facilities(c,club.id).quality.cleanliness,target=Math.round(club.capacity*clamp(.02+s.fans*.0025+(quality-70)*.001-(s.price-40)*.002,.01,.35));s.members=Math.round(s.members*.8+target*.2);income+=s.members*s.price;}
 s.lastMonth=c.date.slice(0,7);
 if(s.fans<45)s.price=Math.max(20,s.price-5);else if(s.fans>85)s.price=Math.min(70,s.price+5);
 const keep:AiCommercialSlot[]=[];
 for(const x of s.slots){const amount=Math.round(x.weekly*Math.min(elapsed,days(s.lastDate,x.until))/7);
  if(x.resumeOn&&c.date>=x.resumeOn){income+=x.arrears;x.arrears=0;delete x.resumeOn;}
  if(amount&&(!x.resumeOn&&seeded("ai-sponsor-default:"+club.id+":"+x.slot+":"+c.date)()<.015||x.resumeOn)){x.arrears+=amount;x.resumeOn??=datePlus(c.date,35);}else income+=amount;
  if(x.until>=c.date||x.arrears)keep.push(x);
 }
 s.slots=keep;
 const options=[["Manga",.18],["Costas",.3],["Material esportivo",.35],["Placas",.12],["Naming rights",.35],["Treinamento",.14]] as const;
 // Do not grant every sponsor immediately; negotiate gradually after launch.
 if(s.matches>=3)for(const [name,w] of options){if(s.slots.some(x=>x.slot===name))continue;if(seeded("ai-slot-offer:"+club.id+":"+name+":"+c.date)()<.45&&s.fans>=35){s.slots.push(slot(c,club,s,name,w));break;}}
 s.lastDate=c.date;s.revenue+=income;return income;
}
export function recordWorldCommerce(c:CareerV2,f:Fixture,home:Club,away:Club){
 if(!c.worldLife||f.hg==null||f.ag==null||f.home==="BYE"||f.away==="BYE")return;
 for(const club of [home,away]){if(club.id===c.clubId)continue;const s=worldCommerce(c,club.id),own=club.id===f.home?f.hg:f.ag,opp=club.id===f.home?f.ag:f.hg;s.matches++;s.fans=clamp(s.fans+(own>opp?2:own<opp?-2:0));
 const prize=own>opp?300000:own===opp?150000:50000;
 let gate=0;if(club.id===f.home){const capacity=f.venueOverride?.capacity??club.capacity,quality=facilities(c,club.id).quality.cleanliness,att=Math.round(capacity*clamp(.25+s.fans*.006+(quality-70)*.002-(f.venueOverride?.neutral?.15:0),.1,1)),price=Math.round(clamp(25+club.rating*.35,20,100)),members=Math.min(att,s.members);gate=Math.round((att-members)*price+members*price*(1-s.discount/100));s.gate+=gate;}
 const cash=c.aiBalances??={};cash[club.id]=(cash[club.id]??club.budget)+prize+gate;
 }
}
