import {registrationBanEnd,clubCountry} from "./registration-calendar";
import type {CareerV2} from "./career";
import {book,trackTransferCash} from "./finance";
export type ClaimStage="notice"|"tribunal"|"decision"|"ban"|"settled";
export type FinancialClaim={id:string;clubId:string;creditor:string;kind:"wages"|"transfer";amount:number;remaining:number;due:string;noticeUntil:string;decisionOn:string;payUntil:string;stage:ClaimStage;banUntil?:string;creditorClub?:string;paymentPlan?:{remaining:number;next:string;amount:number};appealOn?:string;appealResult?:string};
const datePlus=(s:string,n:number)=>new Date(Date.parse(s+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
// Fictional simplified proceedings. Actual association windows differ.
function thirdWindowEnd(s:string){const y=Number(s.slice(0,4)),starts=[y,y+1,y+2,y+3].flatMap(n=>[n+"-01-01",n+"-07-01"]).filter(d=>d>=s);const third=starts[2]!;return third.slice(0,4)+(third.slice(5,7)==="01"?"-03-01":"-09-01");}
export function clubClaims(c:CareerV2,id=c.clubId){return c.financialClaims?.[id]??[];}
export function registrationBlocked(c:CareerV2,id=c.clubId){return clubClaims(c,id).some(x=>x.stage==="ban"&&x.remaining>0&&!!x.banUntil&&c.date<x.banUntil);}
export function registrationError(c:CareerV2,id=c.clubId){return registrationBlocked(c,id)?"Transfer ban ativo: o clube não pode registrar novos atletas.":undefined;}
export function outstandingClaims(c:CareerV2,id=c.clubId){return clubClaims(c,id).reduce((n,x)=>n+x.remaining,0);}
function notice(c:CareerV2,x:FinancialClaim,title:string){
 const n={id:x.id+"-"+x.stage,date:c.date,title,body:x.creditor+" · R$ "+x.remaining.toLocaleString("pt-BR")+" · evento fictício da carreira.",kind:"info" as const};
 if(x.clubId===c.clubId){if(!c.news.some(a=>a.id===n.id))c.news.unshift(n);}
 else if(c.worldLife&&!c.worldLife.events.some(a=>a.id===n.id))c.worldLife.events=[n,...c.worldLife.events].slice(0,100);
}
export function registerOverdue(c:CareerV2,clubId:string,creditor:string,amount:number,kind:FinancialClaim["kind"],due=c.date,creditorClub?:string,reference?:string){
 const value=Math.round(amount);if(!Number.isFinite(value)||value<=0)return;
 const list=((c.financialClaims??={})[clubId]??=[]);
 const id=clubId+"|"+kind+"|"+creditor+"|"+due+(reference?"|"+reference:"");
 if(list.some(x=>x.id===id))return;
 const x:FinancialClaim={id,clubId,creditor,kind,amount:value,remaining:value,due,noticeUntil:datePlus(due,30),decisionOn:datePlus(due,60),payUntil:datePlus(due,105),stage:"notice",...(creditorClub?{creditorClub}:{})};
 list.push(x);notice(c,x,"Cobrança contratual em atraso");
}
export function advanceClaims(c:CareerV2,id=c.clubId){
 for(const x of clubClaims(c,id)){
  if(x.remaining<=0){x.stage="settled";continue;}
  if(x.stage==="notice"&&c.date>=x.noticeUntil){x.stage="tribunal";notice(c,x,"Processo financeiro simulado aberto");}
  if(x.stage==="tribunal"&&c.date>=x.decisionOn){x.stage="decision";notice(c,x,"Decisão financeira: prazo de 45 dias para regularização");}
  if(x.appealOn&&c.date>=x.appealOn&&!x.appealResult){x.appealResult="Decisão mantida: saldo contratual comprovado no registro da carreira.";notice(c,{...x,stage:"decision"},"Recurso financeiro julgado");}
  if(x.paymentPlan&&x.paymentPlan.next<=c.date){const plan=x.paymentPlan,paid=settleClaimInPlace(c,id,x.id,Math.min(plan.amount,x.remaining));if(paid<Math.min(plan.amount,x.remaining+paid)){delete x.paymentPlan;x.payUntil=datePlus(c.date,15);notice(c,{...x,stage:"decision"},"Acordo descumprido");}else if(x.remaining>0){plan.next=datePlus(plan.next,30);plan.remaining--;if(!plan.remaining)delete x.paymentPlan;}}
  if(x.stage==="decision"&&!x.paymentPlan&&(!x.appealOn||!!x.appealResult)&&c.date>=x.payUntil){x.stage="ban";x.banUntil=registrationBanEnd(x.payUntil,clubCountry(id));notice(c,x,"Transfer ban aplicado · "+id);}
  // Expiration ends only the registration ban, not the obligation.
 }
}
export function settleClaimInPlace(c:CareerV2,id:string,claimId:string,amount:number){
 const x=clubClaims(c,id).find(a=>a.id===claimId);if(!x||!Number.isFinite(amount)||amount<=0)return 0;
 const cash=id===c.clubId?c.balance:c.aiBalances?.[id]??0;
 const paid=Math.min(x.remaining,Math.max(0,Math.floor(cash)),Math.floor(amount));if(!paid)return 0;
 if(id===c.clubId)book(c,x.kind==="wages"?"salarios_jogadores":"compra_jogadores","Regularização · "+x.creditor,-paid);
 else (c.aiBalances??={})[id]=cash-paid;
 if(x.kind==="transfer"&&x.creditorClub&&x.creditorClub!==id)creditTransfer(c,x.creditorClub,paid);
 x.remaining-=paid;
 if(!x.remaining){x.stage="settled";for(const p of c.transferPayments??[]){if(p.status==="overdue"&&x.id.endsWith("|"+p.id))p.status="paid";}notice(c,x,"Obrigação regularizada");}
 return paid;
}
export function payFinancialClaim(c:CareerV2,id:string,amount:number){const n=structuredClone(c);return settleClaimInPlace(n,n.clubId,id,amount)>0?{career:n}:{career:c,error:"Não há saldo disponível ou a cobrança já foi regularizada."};}
export function settleAiClaims(c:CareerV2,id:string){for(const x of clubClaims(c,id)){if(x.remaining>0)settleClaimInPlace(c,id,x.id,x.remaining);}advanceClaims(c,id);}

export type TransferPayment={id:string;buyer:string;seller:string;player:string;amount:number;due:string;status:"scheduled"|"paid"|"overdue"};
export function creditTransfer(c:CareerV2,id:string,amount:number){if(id==="livre"||!amount)return;if(id===c.clubId){book(c,"venda_jogadores","Parcela recebida de transferência",amount);trackTransferCash(c,amount);}else (c.aiBalances??={})[id]=(c.aiBalances?.[id]??0)+amount;}
export function scheduleTransferPayments(c:CareerV2,buyer:string,seller:string,player:string,fee:number,count:number){
 const first=Math.ceil(fee/count),list=c.transferPayments??=[];
 let remaining=fee-first;
 for(let i=1;i<count;i++){const amount=i===count-1?remaining:Math.min(first,remaining);remaining-=amount;if(amount>0)list.push({id:buyer+"|"+seller+"|"+player+"|"+c.date+"|"+i,buyer,seller,player,amount,due:datePlus(c.date,30*i),status:"scheduled"});}
 return first;
}
export function tickTransferPayments(c:CareerV2){
 for(const p of c.transferPayments??[]){if(p.status!=="scheduled"||p.due>c.date)continue;
 const cash=p.buyer===c.clubId?c.balance:c.aiBalances?.[p.buyer]??0;
 const paid=Math.min(p.amount,Math.max(0,Math.floor(cash)));
 if(paid){if(p.buyer===c.clubId)book(c,"compra_jogadores","Parcela · "+p.player,-paid);else (c.aiBalances??={})[p.buyer]=cash-paid;creditTransfer(c,p.seller,paid);}
 if(paid<p.amount){registerOverdue(c,p.buyer,p.seller,p.amount-paid,"transfer",p.due,p.seller,p.id);p.status="overdue";}else p.status="paid";
 }
}
export function negotiateClaim(c:CareerV2,id:string){
 const n=structuredClone(c),x=clubClaims(n).find(p=>p.id===id);
 if(!x||x.remaining<=0||x.paymentPlan||x.stage!=="decision"||n.date>=x.payUntil)return{career:c,error:"Acordo indisponível nesta fase."};
 const down=Math.ceil(x.remaining*.25);if(n.balance<down)return{career:c,error:"Acordo exige entrada de 25% do saldo vencido."};
 settleClaimInPlace(n,n.clubId,id,down);if(x.remaining>0)x.paymentPlan={remaining:3,next:datePlus(n.date,30),amount:Math.ceil(x.remaining/3)};
 return{career:n};
}
export function requestClaimReview(c:CareerV2,id:string){
 const n=structuredClone(c),x=clubClaims(n).find(p=>p.id===id);
 if(!x||x.stage!=="decision"||x.appealOn||n.date>datePlus(x.decisionOn,10)||x.paymentPlan)return{career:c,error:"Prazo ou condições de revisão indisponíveis."};
 x.appealOn=datePlus(n.date,14);return{career:n};
}
