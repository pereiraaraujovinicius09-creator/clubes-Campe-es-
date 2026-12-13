import type {CareerV2} from "./career";
import {book} from "./finance";
export type ClaimStage="notice"|"tribunal"|"decision"|"ban"|"settled";
export type FinancialClaim={id:string;clubId:string;creditor:string;kind:"wages"|"transfer";amount:number;remaining:number;due:string;noticeUntil:string;decisionOn:string;payUntil:string;stage:ClaimStage;banUntil?:string};
const datePlus=(s:string,n:number)=>new Date(Date.parse(s+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
// Fictional simplified proceedings. Actual association windows differ.
function thirdWindowEnd(s:string){const y=Number(s.slice(0,4)),m=Number(s.slice(5,7));return m<=1?(y+1)+"-03-01":m<=7?(y+1)+"-09-01":(y+2)+"-03-01";}
export function clubClaims(c:CareerV2,id=c.clubId){return c.financialClaims?.[id]??[];}
export function registrationBlocked(c:CareerV2,id=c.clubId){return clubClaims(c,id).some(x=>x.stage==="ban"&&x.remaining>0&&!!x.banUntil&&c.date<x.banUntil);}
export function registrationError(c:CareerV2,id=c.clubId){return registrationBlocked(c,id)?"Transfer ban ativo: o clube não pode registrar novos atletas.":undefined;}
export function outstandingClaims(c:CareerV2,id=c.clubId){return clubClaims(c,id).reduce((n,x)=>n+x.remaining,0);}
function notice(c:CareerV2,x:FinancialClaim,title:string){
 const n={id:x.id+"-"+x.stage,date:c.date,title,body:x.creditor+" · R$ "+x.remaining.toLocaleString("pt-BR")+" · evento fictício da carreira.",kind:"info" as const};
 if(x.clubId===c.clubId){if(!c.news.some(a=>a.id===n.id))c.news.unshift(n);}
 else if(c.worldLife&&!c.worldLife.events.some(a=>a.id===n.id))c.worldLife.events=[n,...c.worldLife.events].slice(0,100);
}
export function registerOverdue(c:CareerV2,clubId:string,creditor:string,amount:number,kind:FinancialClaim["kind"],due=c.date){
 const value=Math.round(amount);if(!Number.isFinite(value)||value<=0)return;
 const list=((c.financialClaims??={})[clubId]??=[]);
 const id=clubId+"|"+kind+"|"+creditor+"|"+due;
 if(list.some(x=>x.id===id))return;
 const x:FinancialClaim={id,clubId,creditor,kind,amount:value,remaining:value,due,noticeUntil:datePlus(due,30),decisionOn:datePlus(due,60),payUntil:datePlus(due,105),stage:"notice"};
 list.push(x);notice(c,x,"Cobrança contratual em atraso");
}
export function advanceClaims(c:CareerV2,id=c.clubId){
 for(const x of clubClaims(c,id)){
  if(x.remaining<=0){x.stage="settled";continue;}
  if(x.stage==="notice"&&c.date>=x.noticeUntil){x.stage="tribunal";notice(c,x,"Processo financeiro simulado aberto");}
  if(x.stage==="tribunal"&&c.date>=x.decisionOn){x.stage="decision";notice(c,x,"Decisão financeira: prazo de 45 dias para regularização");}
  if(x.stage==="decision"&&c.date>=x.payUntil){x.stage="ban";x.banUntil=thirdWindowEnd(x.payUntil);notice(c,x,"Transfer ban aplicado · "+id);}
  // Expiration ends only the registration ban, not the obligation.
 }
}
export function settleClaimInPlace(c:CareerV2,id:string,claimId:string,amount:number){
 const x=clubClaims(c,id).find(a=>a.id===claimId);if(!x||!Number.isFinite(amount)||amount<=0)return 0;
 const cash=id===c.clubId?c.balance:c.aiBalances?.[id]??0;
 const paid=Math.min(x.remaining,Math.max(0,Math.floor(cash)),Math.floor(amount));if(!paid)return 0;
 if(id===c.clubId)book(c,x.kind==="wages"?"salarios_jogadores":"compra_jogadores","Regularização · "+x.creditor,-paid);
 else (c.aiBalances??={})[id]=cash-paid;
 x.remaining-=paid;
 if(!x.remaining){x.stage="settled";notice(c,x,"Obrigação regularizada");}
 return paid;
}
export function payFinancialClaim(c:CareerV2,id:string,amount:number){const n=structuredClone(c);return settleClaimInPlace(n,n.clubId,id,amount)>0?{career:n}:{career:c,error:"Não há saldo disponível ou a cobrança já foi regularizada."};}
export function settleAiClaims(c:CareerV2,id:string){for(const x of clubClaims(c,id)){if(x.remaining>0)settleClaimInPlace(c,id,x.id,x.remaining);}advanceClaims(c,id);}
