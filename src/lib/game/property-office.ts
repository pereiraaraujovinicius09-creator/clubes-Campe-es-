import type {CareerV2} from "./career";
import {careerClub} from "./seasons";
import {book} from "./finance";
import {seeded} from "./player-traits";
import {facilityReference} from "./facility-catalog";
import {facilities} from "./facility-management";
export type PropertyKind="academy"|"gym"|"housing"|"analysis"|"medical"|"training"|"stadium";
export const PROPERTY_LABEL:Record<PropertyKind,string>={academy:"CT da base",gym:"Academia e recuperação",housing:"Alojamento",analysis:"Centro de análise",medical:"Instalação médica",training:"CT profissional",stadium:"Estádio principal"};
export type PropertyAsset={capacity?:number;id:string;kind:PropertyKind;name:string;tenure:"unknown"|"owned"|"leased";status:"operating"|"available";verifiedName:boolean;value:number;rent:number;commercial?:{name:string;until:string;monthly:number;lastMonth?:string};};
export type BuildStage="engineering"|"board"|"permit"|"revision"|"execution"|"inspection"|"suspended"|"completed"|"rejected";
export type BuildProject={capacity?:number;id:string;kind:PropertyKind;name:string;stage:BuildStage;created:string;nextDate:string;duration:number;cost:number;paid:number;progress:number;contractor:string;permitRequired:boolean;permit?:string;delay:number;lastDate:string;reason?:string;};
export type PropertyOffice={assets:PropertyAsset[];projects:BuildProject[];lastDate?:string};
const add=(s:string,n:number)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
const days=(a:string,b:string)=>Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/86400000));
export function propertyOffice(c:CareerV2):PropertyOffice{
 if(c.propertyOffice)return c.propertyOffice;
 const club=careerClub(c,c.clubId),ref=facilityReference(c.clubId);
 const names:Partial<Record<PropertyKind,string>>={stadium:club.stadium,...(ref?.training?{training:ref.training}:{}),...(ref?.academy?{academy:ref.academy}:{})};
 const assets=(Object.keys(PROPERTY_LABEL) as PropertyKind[]).map(kind=>({id:"initial-"+kind,kind,name:names[kind]??PROPERTY_LABEL[kind]+" (cadastro não verificado)",verifiedName:kind!=="stadium"&&!!names[kind],tenure:"unknown" as const,status:"operating" as const,value:0,rent:0}));
 return {assets,projects:[]};
}
function store(c:CareerV2){return c.propertyOffice??=propertyOffice(c);}
function news(c:CareerV2,id:string,title:string,body:string){c.news.unshift({id,date:c.date,kind:"info",title,body:body+" · Simulação da carreira."});}
export function buildQuote(c:CareerV2,kind:PropertyKind){
 const factor:Record<PropertyKind,number>={academy:210,gym:65,housing:110,analysis:45,medical:95,training:260,stadium:2500};
 return Math.max(500000,Math.round(c.stadium.capacity*factor[kind]/10000)*10000);
}
export function requestBuild(c:CareerV2,kind:PropertyKind){
 if(!Object.hasOwn(PROPERTY_LABEL,kind))return {career:c,error:"Tipo de instalação inválido."};
 if(propertyOffice(c).projects.some(p=>!["completed","rejected"].includes(p.stage)))return {career:c,error:"Conclua o projeto em andamento primeiro."};
 const cost=buildQuote(c,kind),entry=Math.ceil(cost*.05);if(c.balance<entry)return {career:c,error:"Caixa insuficiente para estudo e projeto."};
 const n=structuredClone(c),s=store(n),r=seeded("work:"+kind+":"+c.date),id="build-"+kind+"-"+c.date;
 book(n,"obras","Estudo e projeto · "+PROPERTY_LABEL[kind],-entry);consumeFacilityAllocation(n,entry);
 s.projects.unshift({...(kind==="stadium"?{capacity:c.stadium.capacity}:{}),id,kind,name:PROPERTY_LABEL[kind]+" novo",stage:"engineering",created:c.date,nextDate:add(c.date,15),duration:kind==="stadium"?540:kind==="training"||kind==="academy"?180:90,cost,paid:entry,progress:0,contractor:"Construtora fictícia "+["Horizonte","Vértice","Atlas"][Math.floor(r()*3)],permitRequired:true,delay:0,lastDate:c.date});return{career:n};
}
export function decideBuild(c:CareerV2,id:string,approve:boolean){
 const n=structuredClone(c),p=store(n).projects.find(x=>x.id===id);
 if(!p||p.stage!=="board")return{career:c,error:"Projeto não está em votação."};
 if(!approve){p.stage="rejected";p.reason="Projeto rejeitado pelo conselho.";return{career:n};}
 p.stage="permit";p.nextDate=add(n.date,30);return{career:n};
}
export function resumeBuild(c:CareerV2,id:string){
 const n=structuredClone(c),p=store(n).projects.find(x=>x.id===id);
 if(!p||p.stage!=="suspended"||n.balance<Math.min(p.cost-p.paid,Math.ceil(p.cost*.05)))return{career:c,error:"Regularize o caixa antes de retomar."};
 p.stage="execution";p.lastDate=n.date;p.nextDate=add(n.date,1);delete p.reason;return{career:n};
}
export function tickProperty(c:CareerV2){
 if(!c.propertyOffice)return;const s=store(c);if(s.lastDate===c.date)return;s.lastDate=c.date;
 for(const a of s.assets){if(a.status!=="operating"||!c.date.endsWith("-01"))continue;
 if(a.tenure==="leased"&&a.rent)book(c,"aluguel_instalacoes","Aluguel · "+a.name,-a.rent);
 if(a.commercial&&a.commercial.until>=c.date&&a.commercial.lastMonth!==c.date.slice(0,7)){book(c,"patrocinio","Naming rights · "+a.name,a.commercial.monthly);a.commercial.lastMonth=c.date.slice(0,7);}}
 for(const p of s.projects){
 if(["completed","rejected","board","suspended"].includes(p.stage)||p.nextDate>c.date)continue;
 if(p.stage==="engineering"){p.stage="board";news(c,p.id+"-board","Projeto pronto para votação",p.name);continue;}
 if(p.stage==="permit"||p.stage==="revision"){if(p.stage==="permit"&&seeded(p.id+":permit")()<.2){p.stage="revision";p.nextDate=add(c.date,15);p.delay+=15;p.reason="Solicitação de ajustes documentais";continue;}
 p.permit="SIM-"+p.id;p.stage="execution";p.lastDate=c.date;p.nextDate=add(c.date,1);delete p.reason;continue;}
 if(p.stage==="execution"){
 const elapsed=Math.min(30,Math.max(1,days(p.lastDate,c.date))),next=Math.min(100,p.progress+elapsed/p.duration*100),total=Math.round(p.cost*(.05+.95*next/100)),due=Math.max(0,total-p.paid);
 if(due>c.balance){p.stage="suspended";p.reason="Medição não paga; execução paralisada";p.delay+=elapsed;news(c,p.id+"-stop-"+c.date,"Obra paralisada",p.reason);continue;}
 if(due){book(c,"obras","Medição · "+p.name,-due);consumeFacilityAllocation(c,due);}p.paid+=due;p.progress=next;p.lastDate=c.date;p.nextDate=add(c.date,1);
 if(next>=100){p.stage="inspection";p.nextDate=add(c.date,10);}
 continue;}
 if(p.stage==="inspection"){p.stage="completed";s.assets.push({...(p.kind==="stadium"?{capacity:p.capacity??c.stadium.capacity}:{}),id:p.id,kind:p.kind,name:p.name,tenure:"owned",status:"operating",verifiedName:false,value:p.cost,rent:0});
 const q=facilities(c);const key=p.kind==="medical"?"medical":p.kind==="stadium"?"pitch":"training";(c.facilities??={})[c.clubId]={...q,quality:{...q.quality,[key]:Math.max(q.quality[key],90)}};news(c,p.id+"-done","Nova instalação inaugurada",p.name);}
 }
}
export function acquireProperty(c:CareerV2,kind:PropertyKind,tenure:"owned"|"leased"){
 if(kind==="stadium")return{career:c,error:"Estádios novos exigem projeto e vistoria."};const value=buildQuote(c,kind),rent=Math.ceil(value*.012),price=tenure==="owned"?value:rent;
 if(c.balance<price)return{career:c,error:"Caixa insuficiente."};
 const n=structuredClone(c),s=store(n),id="asset-"+kind+"-"+c.date;if(s.assets.some(a=>a.id===id))return{career:c,error:"Operação já realizada hoje."};
 book(n,tenure==="owned"?"obras":"aluguel_instalacoes","Aquisição de instalação simulada",-price);s.assets.push({id,kind,name:PROPERTY_LABEL[kind]+" adicional",tenure,status:"operating",verifiedName:false,value:tenure==="owned"?value:0,rent:tenure==="leased"?rent:0});return{career:n};
}
export function disposeProperty(c:CareerV2,id:string){
 const n=structuredClone(c),s=store(n),a=s.assets.find(x=>x.id===id);
 if(!a||a.tenure==="unknown"||a.status!=="operating"||a.kind==="stadium"||a.commercial&&a.commercial.until>=n.date)return{career:c,error:"Ativo indisponível para alienação."};
 if(a.tenure==="owned")book(n,"venda_patrimonio","Venda de instalação simulada",Math.round(a.value*.8));a.status="available";return{career:n};
}
export function propertyNaming(c:CareerV2,id:string){
 const n=structuredClone(c),a=store(n).assets.find(x=>x.id===id);if(!a||a.tenure!=="owned"||a.status!=="operating"||a.commercial&&a.commercial.until>=c.date)return{career:c,error:"Ativo não elegível para esta parceria."};
 a.commercial={name:"Grupo Fictício Horizonte · "+PROPERTY_LABEL[a.kind],until:add(c.date,365),monthly:Math.max(5000,Math.round(a.value*.004))};return{career:n};
}

export function activateStadium(c:CareerV2,id:string){const a=propertyOffice(c).assets.find(x=>x.id===id);if(!a||a.kind!=="stadium"||a.status!=="operating"||a.tenure!=="owned"||!a.capacity)return{career:c,error:"Estádio precisa estar concluído e vistoriado."};const n=structuredClone(c);n.stadium={...n.stadium,name:a.name,propertyId:a.id,capacity:a.capacity};delete n.stadium.building;return{career:n};}

function consumeFacilityAllocation(c:CareerV2,amount:number){const s=c.institutions?.[c.clubId];if(s?.facilityAllocation)s.facilityAllocation=Math.max(0,s.facilityAllocation-amount);}
