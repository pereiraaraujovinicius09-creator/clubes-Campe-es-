import type {CareerV2,Sponsor} from "./career";
import {seeded} from "./player-traits";
import {book} from "./finance";
export type SponsorAccount={lastPaid?:string;lastWeek?:string;arrears:number;overdueSince?:string;resumeOn?:string;paidTotal:number;renewal?:{weekly:number;until:string;bonusWin:number}};
const add=(s:string,n:number)=>new Date(Date.parse(s+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
export function sponsorAccount(c:CareerV2,s:Sponsor):SponsorAccount{return c.sponsorAccounts?.[s.id]??{arrears:0,paidTotal:0};}
function store(c:CareerV2,s:Sponsor){return (c.sponsorAccounts??={})[s.id]??=sponsorAccount(c,s);}
function notice(c:CareerV2,id:string,title:string,body:string){if(!c.news.some(n=>n.id===id))c.news.unshift({id,date:c.date,title,body,kind:"info"});}
export function processSponsorContracts(c:CareerV2){
 for(const s of c.sponsors){const a=store(c,s);
 if(a.renewal&&c.date>s.until){s.weekly=a.renewal.weekly;s.until=a.renewal.until;s.bonusWin=a.renewal.bonusWin;delete a.renewal;notice(c,"renew-"+s.id+"-"+c.date,"Renovação comercial em vigor",s.slot+" · novo período contratual.");}
 if(a.arrears>0&&a.resumeOn&&c.date>=a.resumeOn){book(c,"patrocinio","Recebimento de parcelas comerciais em atraso",a.arrears);a.paidTotal+=a.arrears;a.lastPaid=c.date;a.arrears=0;delete a.overdueSince;delete a.resumeOn;notice(c,"sp-pay-"+s.id+"-"+c.date,"Pagamento comercial regularizado","Parcelas vencidas recebidas no universo fictício da carreira.");}
 }
 // Receivables remain on the ledger after expiry/termination and are collected when due.
 for(const [id,a] of Object.entries(c.sponsorAccounts??{})){if(c.sponsors.some(s=>s.id===id)||!a.arrears||!a.resumeOn||a.resumeOn>c.date)continue;book(c,"patrocinio","Recebimento de contrato comercial encerrado",a.arrears);a.paidTotal+=a.arrears;a.arrears=0;a.lastPaid=c.date;delete a.overdueSince;delete a.resumeOn;}
}
export function paySponsorWeek(c:CareerV2){
 for(const s of c.sponsors){if(s.until<c.date)continue;const a=store(c,s);if(a.lastWeek===c.date)continue;a.lastWeek=c.date;
 // Only explicitly fictional contracts can generate a default scenario.
 const simulated=s.brandStatus==="simulado"&&!s.real&&s.company.startsWith("Grupo Fictício ");
 if(simulated&&(a.overdueSince||seeded("sponsor-payment:"+s.id+":"+c.date)()<.025)){
 a.arrears+=s.weekly;if(!a.overdueSince){a.overdueSince=c.date;a.resumeOn=add(c.date,35);notice(c,"sp-late-"+s.id+"-"+c.date,"Parcela de patrocínio atrasada","Contrato comercial fictício · "+s.slot+". O valor não entrou no caixa.");}continue;
 }
 book(c,"patrocinio","Patrocínio · "+s.slot,s.weekly);a.paidTotal+=s.weekly;a.lastPaid=c.date;
 }
}
export function requestSponsorRenewal(c:CareerV2,id:string){
 const s=c.sponsors.find(x=>x.id===id);if(!s||s.until<c.date||s.until>add(c.date,60)||sponsorAccount(c,s).renewal)return{career:c,error:"Renovação disponível nos últimos 60 dias do contrato."};
 const n=structuredClone(c),a=store(n,s),weekly=Math.round(s.weekly*(.95+(c.clubLife?.fans??65)/300)/1000)*1000;
 a.renewal={weekly,until:add(s.until,365),bonusWin:s.bonusWin??0};
 notice(n,"sp-renew-"+s.id+"-"+c.date,"Renovação comercial confirmada",s.slot+" · vigência após o término do contrato atual.");return{career:n};
}
export function endDefaultedSponsor(c:CareerV2,id:string){
 const s=c.sponsors.find(x=>x.id===id);if(!s)return{career:c,error:"Contrato indisponível."};
 const a=sponsorAccount(c,s);if(!a.overdueSince||c.date<add(a.overdueSince,28))return{career:c,error:"Rescisão sem multa exige atraso superior a 28 dias na regra simulada."};
 const n=structuredClone(c);n.sponsors=n.sponsors.filter(x=>x.id!==id);notice(n,"sp-default-end-"+id,"Contrato comercial encerrado","Rescisão por inadimplência simulada. Valores vencidos continuam a receber.");return{career:n};
}

/** Separate commercial workspaces without changing the existing ledger or contract model. */
export type CommercialArea="patrocinio"|"naming-estadio"|"naming-ct"|"naming-instalacoes";
export const commercialArea=(slot:Sponsor["slot"]):Exclude<CommercialArea,"naming-instalacoes">=>slot==="Naming rights"?"naming-estadio":slot==="CT naming rights"?"naming-ct":"patrocinio";
export function commercialPortfolio(c:CareerV2,area:CommercialArea){
 return {offers:c.sponsorOffers.filter(o=>commercialArea(o.slot)===area&&o.expires>=c.date),contracts:c.sponsors.filter(s=>commercialArea(s.slot)===area&&s.until>=c.date)};
}
