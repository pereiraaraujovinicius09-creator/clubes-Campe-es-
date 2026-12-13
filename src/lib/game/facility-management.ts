import type {CareerV2,Fixture} from "./career";
import {seeded} from "./player-traits";
import {facilityReference} from "./facility-catalog";
import {book} from "./finance";
import {allFixtures} from "./seasons";
export type FacilityKey="pitch"|"cleanliness"|"training"|"medical";
export const FACILITY_NAMES:Record<FacilityKey,string>={pitch:"Gramado",cleanliness:"Limpeza e conservação",training:"Centro de treinamento",medical:"Departamento médico"};
export type FacilityWork={key:FacilityKey;cost:number;requested:string;approvalOn:string;finishOn:string;stage:"analysis"|"construction";target:number};
export type ArenaEvent={id:string;date:string;revenue:number;status:"scheduled"|"held"|"cancelled"};
export type FacilityComplaint={id:string;date:string;key:FacilityKey;from:"torcida"|"elenco";status:"open"|"answered"|"resolved";reply?:string};
export type FacilityState={complaints?:FacilityComplaint[];quality:Record<FacilityKey,number>;source:"simulated";surface:"natural"|"synthetic"|"hybrid"|"unknown";lastDate?:string;lastMatch?:string;work?:FacilityWork;events:ArenaEvent[];lastComplaint?:string;weather:"normal"|"rain"|"storm";};
export type Membership={price:number;discount:number;members:number;lastDate?:string;plan?:"popular"|"standard"|"premium";priority?:boolean};
const clamp=(v:number,min=0,max=100)=>Math.max(min,Math.min(max,v));
const add=(d:string,n:number)=>new Date(Date.parse(d+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
const days=(a:string,b:string)=>Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/86400000));
export function facilities(c:CareerV2,id=c.clubId):FacilityState{return c.facilities?.[id]??{quality:{pitch:78,cleanliness:78,training:70,medical:70},source:"simulated",surface:facilityReference(id)?.surface??"unknown",events:[],weather:"normal"};}
function store(c:CareerV2,id:string){return (c.facilities??={})[id]??=facilities(c,id);}
export function facilityWorkCost(c:CareerV2,key:FacilityKey){return Math.round(Math.max(100000,c.stadium.capacity*(key==="pitch"?55:key==="cleanliness"?9:key==="training"?65:50))/1000)*1000;}
function news(c:CareerV2,id:string,title:string,body:string){if(!c.news.some(x=>x.id===id))c.news.unshift({id,date:c.date,kind:"info",title,body:body+" · Evento simulado."});}
export function requestFacilityWork(c:CareerV2,key:FacilityKey){
 const s=facilities(c),cost=facilityWorkCost(c,key);if(s.work)return{career:c,error:"Já existe um projeto em andamento."};if(s.quality[key]>=95)return{career:c,error:"A instalação já está em ótimo estado."};if(c.balance<cost)return{career:c,error:"Saldo insuficiente para reservar o investimento."};
 const n=structuredClone(c),state=store(n,n.clubId),analysis=key==="cleanliness"?1:7,duration=key==="cleanliness"?3:key==="pitch"?14:35;
 state.work={key,cost,requested:c.date,approvalOn:add(c.date,analysis),finishOn:add(c.date,analysis+duration),stage:"analysis",target:Math.min(100,Math.max(85,state.quality[key]+22))};
 book(n,"obras","Reserva de projeto · "+FACILITY_NAMES[key],-cost);
 return{career:n};
}
export function arenaOffer(c:CareerV2){return {date:add(c.date,7),revenue:Math.round(c.stadium.capacity*32/1000)*1000};}
export function scheduleArenaEvent(c:CareerV2){
 const offer=arenaOffer(c),s=facilities(c);if(s.events.some(e=>e.status==="scheduled"))return{career:c,error:"Já existe um evento reservado."};
 if(s.events.some(e=>e.status==="held"&&days(e.date,c.date)<30))return{career:c,error:"A arena exige intervalo de 30 dias entre eventos."};
 if(allFixtures(c).some(f=>f.home===c.clubId&&f.hg==null&&f.date===offer.date))return{career:c,error:"Data indisponível: partida marcada."};
 const n=structuredClone(c);store(n,n.clubId).events.push({id:"arena-"+offer.date,...offer,status:"scheduled"});return{career:n};
}
export function tickFacilities(c:CareerV2){
 const s=store(c,c.clubId);if(s.lastDate===c.date)return;
 const elapsed=s.lastDate?Math.min(30,days(s.lastDate,c.date)):1;s.lastDate=c.date;
 s.weather=matchWeather(c.clubId,c.date);
 s.quality.cleanliness=clamp(s.quality.cleanliness-elapsed*.18);s.quality.training=clamp(s.quality.training-elapsed*.06);s.quality.medical=clamp(s.quality.medical-elapsed*.035);
 s.quality.pitch=clamp(s.quality.pitch+elapsed*.14-(s.weather==="storm"?1.2:s.weather==="rain"?.45:0));
 if(s.work&&s.work.stage==="analysis"&&c.date>=s.work.approvalOn){s.work.stage="construction";news(c,"work-approved-"+s.work.requested,"Projeto liberado para execução","Análise administrativa simulada concluída. Não representa licença municipal real.");}
 if(s.work&&s.work.stage==="construction"&&c.date>=s.work.finishOn){s.quality[s.work.key]=s.work.target;for(const letter of s.complaints??[]){if(letter.key===s.work.key&&letter.status!=="resolved")letter.status="resolved";}if(c.clubLife)c.clubLife.fans=clamp(c.clubLife.fans+3);news(c,"work-finished-"+s.work.requested,"Obra concluída",FACILITY_NAMES[s.work.key]+" entregue e vistoriado.");delete s.work;}
 for(const e of s.events){if(e.status!=="scheduled"||c.date<e.date)continue;if(allFixtures(c).some(f=>f.home===c.clubId&&f.hg==null&&f.date===e.date)){e.status="cancelled";news(c,e.id,"Evento cancelado","Conflito com calendário esportivo.");continue;}e.status="held";s.quality.pitch=clamp(s.quality.pitch-(s.surface==="synthetic"?12:24));s.quality.cleanliness=clamp(s.quality.cleanliness-12);book(c,"eventos_arena","Locação da arena",e.revenue);news(c,e.id,"Arena recebe evento","Receita registrada e desgaste das instalações.");}
 s.events=s.events.slice(-12);
 const worst=(Object.keys(s.quality) as FacilityKey[]).sort((a,b)=>s.quality[a]-s.quality[b])[0]!;
 if(s.quality[worst]<55&&(!s.lastComplaint||days(s.lastComplaint,c.date)>=21)){
  s.lastComplaint=c.date;(s.complaints??=[]).push({id:"complaint-"+c.date,date:c.date,key:worst,from:worst==="cleanliness"?"torcida":"elenco",status:"open"});s.complaints=s.complaints.slice(-20);news(c,"facility-complaint-"+c.date,worst==="pitch"||worst==="training"||worst==="medical"?"Jogadores e comissão cobram melhorias":"Torcida cobra limpeza e conservação","Correspondência: solicitamos providências para "+FACILITY_NAMES[worst]+".");
  if(c.clubLife){c.clubLife.fans=clamp(c.clubLife.fans-4);c.clubLife.trust=clamp(c.clubLife.trust-2);}
  if(worst!=="cleanliness")c.squad=c.squad.map(p=>p.traits?{...p,traits:{...p.traits,morale:clamp(p.traits.morale-2)}}:p);
 }
}
export function replyFacilityComplaint(c:CareerV2,id:string,reply:"meeting"|"plan"){
 const n=structuredClone(c),s=store(n,n.clubId),letter=s.complaints?.find(x=>x.id===id);if(!letter||letter.status!=="open")return{career:c,error:"Correspondência já respondida."};
 letter.status="answered";letter.reply=reply==="meeting"?"Reunião com representantes realizada.":"Compromisso de melhoria registrado.";if(n.clubLife)n.clubLife.fans=clamp(n.clubLife.fans+(reply==="meeting"?2:1));news(n,"reply-"+id,"Diretoria responde à cobrança",letter.reply);return{career:n};
}
export function recordFacilityMatch(c:CareerV2,f:Fixture){
 if(f.home==="BYE"||f.away==="BYE"||f.venueOverride)return;
 const s=store(c,f.home),key=f.date+"|"+(f.id??f.round)+"|"+f.away;if(s.lastMatch===key)return;s.lastMatch=key;
 s.quality.pitch=clamp(s.quality.pitch-(s.surface==="synthetic"?1.3:2.5)-(s.weather==="rain"?1.4:0));s.quality.cleanliness=clamp(s.quality.cleanliness-1.1);
}
export function maintainAiFacility(c:CareerV2,id:string,capacity:number){
 const s=store(c,id);if(s.lastDate===c.date)return;const elapsed=s.lastDate?Math.min(180,days(s.lastDate,c.date)):1;s.lastDate=c.date;
 s.quality.pitch=clamp(s.quality.pitch+elapsed*.14);s.quality.cleanliness=clamp(s.quality.cleanliness-elapsed*.1);s.quality.training=clamp(s.quality.training-elapsed*.035);s.quality.medical=clamp(s.quality.medical-elapsed*.02);
 const worst=(Object.keys(s.quality) as FacilityKey[]).sort((a,b)=>s.quality[a]-s.quality[b])[0]!;
 const cost=Math.round(Math.max(30000,capacity*15));const cash=c.aiBalances?.[id]??0;
 if(s.quality[worst]<60&&cash>=cost*3){(c.aiBalances??={})[id]=cash-cost;s.quality[worst]=Math.min(85,s.quality[worst]+15);}
}
export function pitchRisk(c:CareerV2,id=c.clubId){return 1+Math.max(0,65-facilities(c,id).quality.pitch)/65;}
export function membership(c:CareerV2):Membership{return c.membership??{price:40,discount:20,members:0,plan:"standard",priority:false};}
export function setMembership(c:CareerV2,price:number,discount:number){
 if(![20,40,60,80].includes(price)||![10,20,30].includes(discount))return{career:c,error:"Plano inválido."};
 return{career:{...c,membership:{...membership(c),price,discount}}};
}
export function chooseMembershipPlan(c:CareerV2,plan:"popular"|"standard"|"premium"){
 const options={popular:{price:20,discount:10,priority:false},standard:{price:40,discount:20,priority:true},premium:{price:80,discount:30,priority:true}};const p=options[plan];if(!p)return{career:c,error:"Plano inválido."};return{career:{...c,membership:{...membership(c),...p,plan}}};
}
export function tickMembership(c:CareerV2){
 if(!c.membership||!c.date.endsWith("-01")||c.membership.lastDate===c.date)return;
 const s=c.membership;s.lastDate=c.date;
 const support=c.clubLife?.fans??65,quality=facilities(c).quality.cleanliness;
 const target=Math.round(c.stadium.capacity*Math.max(.01,Math.min(.35,(support/100)*.28+(quality-70)*.001+(s.discount-20)*.002-(s.price-40)*.0025+(s.priority?.025:0))));
 s.members=Math.max(0,Math.round(s.members*.8+target*.2));book(c,"socios","Mensalidades sócio-torcedor",s.members*s.price);
}
export function ticketIncome(c:CareerV2,attendance:number,price:number){const s=membership(c),members=Math.min(attendance,s.members);return Math.round((attendance-members)*price+members*price*(1-s.discount/100));}

export type VenueOverride={name:string;capacity:number;reason:string;neutral:true};
export function matchWeather(id:string,date:string):FacilityState["weather"]{const r=seeded("arena-weather:"+id+":"+date)();return r<.018?"storm":r<.13?"rain":"normal";}
export function pitchQuality(c:CareerV2,f?:Fixture){return f?.venueOverride?80:f?facilities(c,f.home).quality.pitch:facilities(c).quality.pitch;}
export function pitchEffects(c:CareerV2,f?:Fixture){
 const quality=pitchQuality(c,f),weather=f?.venueOverride?"normal":f?matchWeather(f.home,f.date):"normal";
 return {quality,neutral:!!f?.venueOverride,risk:1+Math.max(0,65-quality)/65+(weather==="rain"?.12:0),passing:Math.max(.75,1-Math.max(0,70-quality)*.003-(weather==="rain"?.03:0)),weather};
}
// Preserve competition phase ordering: relocate when there is no free slot before the next fixture.
export function inspectVenue(c:CareerV2,f:Fixture,weather=matchWeather(f.home,f.date),rows=allFixtures(c)){
 if(f.hg!=null||f.home==="BYE"||f.away==="BYE"||f.venueOverride)return "unchanged";
 const quality=facilities(c,f.home).quality.pitch;if(weather!=="storm"&&quality>=35)return "unchanged";
 const involved=(g:Fixture)=>[g.home,g.away].some(id=>id===f.home||id===f.away);
 const relevant=rows.filter(g=>g!==f&&g.hg==null&&involved(g));
 const following=relevant.filter(g=>g.date>f.date).map(g=>g.date).sort()[0];
 if(weather==="storm"&&!f.postponedFrom){
  for(let n=2;n<=7;n++){const d=add(f.date,n);if(following&&d>=following)break;if(relevant.some(g=>Math.abs(Date.parse(g.date)-Date.parse(d))<2*86400000))continue;
   f.postponedFrom=f.date;f.date=d;return "postponed";}
 }
 f.venueOverride={name:"Estádio alternativo licenciado (simulado)",capacity:Math.max(1000,Math.floor((f.home===c.clubId?c.stadium.capacity:20000)*.6)),reason:weather==="storm"?"Condições meteorológicas":"Gramado reprovado na vistoria",neutral:true};
 return "relocated";
}
export function inspectManagedVenues(c:CareerV2){
 const rows=allFixtures(c);for(const f of rows){if(f.hg!=null||f.date!==c.date||f.home!==c.clubId&&f.away!==c.clubId)continue;const result=inspectVenue(c,f,matchWeather(f.home,f.date),rows);
 if(result!=="unchanged")news(c,"venue-"+(f.id??f.round+"-"+f.home+"-"+f.away)+"-"+c.date,result==="postponed"?"Partida adiada":"Estádio alternativo definido",result==="postponed"?"Nova data: "+f.date:f.venueOverride!.reason);}
}
