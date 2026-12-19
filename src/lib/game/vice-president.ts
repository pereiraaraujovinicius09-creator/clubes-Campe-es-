import {money,type CareerV2} from "./career";
import {cashReserve,monthlyInstallments,weeklyFixed} from "./finance";
import {clubClaims,registrationBlocked} from "./financial-compliance";
import {commercialArea,commercialPortfolio} from "./commercial-contracts";
import {institution} from "./institution";
import {propertyOffice} from "./property-office";
import {canPreside} from "./professional-career";
import type {MechanicRoute} from "./mechanic-directory";
export type BoardAdvice={id:string;category:string;priority:"urgent"|"soon"|"routine";title:string;reason:string;recommendation:string;route:MechanicRoute};
export function boardAdvice(c:CareerV2):BoardAdvice[]{
 if(!canPreside(c))return [];
 // finance() may initialize missing legacy state: use a shallow copy, never write to the live save.
 const read={...c},out:BoardAdvice[]=[];
 const add=(id:string,category:string,priority:BoardAdvice["priority"],title:string,reason:string,recommendation:string,tab:MechanicRoute["tab"],detail?:string)=>out.push({id,category,priority,title,reason,recommendation,route:detail?{tab,detail}:{tab}});
 const days=(date:string)=>Math.round((Date.parse(date+"T00:00:00Z")-Date.parse(c.date+"T00:00:00Z"))/86400000);
 const reserve=cashReserve(read),fixed=weeklyFixed(read),installments=monthlyInstallments(read);
 if(c.balance<reserve)add("cash","Finanças",c.balance<0?"urgent":"soon","Proteja o caixa","Saldo "+money(c.balance)+" · reserva recomendada "+money(reserve)+".","Revise despesas e orçamento antes de assumir novos compromissos.","financas");
 if(fixed.net<0)add("fixed","Finanças","soon","Despesas fixas acima das receitas","Resultado fixo semanal estimado: "+money(fixed.net)+".","Revise folha salarial, manutenção e receitas comerciais.","financas");
 if(installments>0&&c.balance<installments+reserve)add("debt","Finanças","soon","Acompanhe as parcelas da dívida",money(installments)+" por mês em parcelas calculadas.","Confira os contratos e a disponibilidade de caixa. O pagamento segue as regras existentes.","clube","tribunal");
 const claims=clubClaims(c).filter(x=>x.remaining>0&&(x.stage==="ban"||x.stage==="decision"));
 if(claims.length)add("claims","Jurídico","urgent","Pendências financeiras em análise",claims.length+" processo(s) com saldo pendente"+(registrationBlocked(c)?" · inscrição bloqueada.":"."),"Confira os prazos e as alternativas de regularização no jurídico.","manager","legal");
 for(const area of ["patrocinio","naming-estadio","naming-ct"] as const){
 const p=commercialPortfolio(c,area),label=area==="patrocinio"?"Patrocínios":area==="naming-estadio"?"Naming rights do estádio":"Naming rights do CT";
 const exp=p.offers.filter(o=>days(o.expires)<=3),renew=p.contracts.filter(s=>days(s.until)<=60&&!c.sponsorAccounts?.[s.id]?.renewal);
 if(p.offers.length)add(area+"-offers","Comercial",exp.length?"urgent":"soon",label+": propostas",p.offers.length+" proposta(s) válida(s)"+(exp.length?" · "+exp.length+" vencem em até 3 dias.":"."),"Compare remuneração, prazo e condições antes de aceitar.","clube",area);
 if(renew.length)add(area+"-renew","Comercial",renew.some(s=>days(s.until)<=7)?"urgent":"soon",label+": renovações",renew.length+" contrato(s) terminam em até 60 dias.","Avalie renovação ou nova negociação.","clube",area);
 }
 const outgoing=c.offers.filter(o=>o.expires>=c.date);
 if(outgoing.length)add("transfer","Mercado",outgoing.some(o=>days(o.expires)<=3)?"urgent":"soon","Propostas por jogadores",outgoing.length+" proposta(s) recebida(s) ainda válida(s).","Avalie o impacto esportivo e financeiro antes de vender.","mercado","propostas");
 const contracts=c.squad.filter(p=>p.contractUntil&&days(p.contractUntil)>=0&&days(p.contractUntil)<=90);
 if(contracts.length)add("players","Mercado",contracts.some(p=>days(p.contractUntil!)<=15)?"urgent":"soon","Contratos de atletas a vencer",contracts.length+" atleta(s) com contrato terminando em até 90 dias.","Confira prioridades de renovação e planejamento do elenco.","planejamento","contracts");
 const i=institution(c);
 if(i.offer&&i.offer.expires>=c.date)add("investor","Administração",days(i.offer.expires)<=3?"urgent":"soon","Proposta de investidor",i.offer.name+" · vence em "+i.offer.expires+".","Analise participação, aporte e aprovação do conselho.","manager","investors");
 if(i.election?.status==="open")add("election","Administração",days(i.election.date)<=7?"urgent":"soon","Eleição em andamento","Data prevista: "+i.election.date+".","Confira campanha, chapa e apoio institucional.","manager","elections");
 if(i.inquiry?.stage==="defense"&&!i.inquiry.defended)add("defense","Jurídico","urgent","Defesa institucional pendente","Audiência: "+i.inquiry.hearing+".","Analise a defesa na área jurídica.","manager","legal");
 const projects=propertyOffice(c).projects.filter(p=>p.stage==="board"||p.stage==="suspended");
 if(projects.length)add("works","Patrimônio","soon","Obras aguardando decisão",projects.length+" projeto(s) aguardam aprovação ou retomada.","Confira o custo restante e o caixa antes de autorizar.","estadio","patrimonio");
 const pending=c.clubLife?.pending?.length??0;
 if(pending)add("fans","Torcida","soon","Decisões sobre relacionamento",pending+" decisão(ões) aguardando resposta.","Revise o impacto na confiança da torcida.","projeto");
 const rank={urgent:0,soon:1,routine:2};return out.sort((a,b)=>rank[a.priority]-rank[b.priority]||a.id.localeCompare(b.id));
}
