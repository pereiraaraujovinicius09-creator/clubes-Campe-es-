import type {CareerV2,Player} from "./career";
import {seeded} from "./player-traits";
import {facilities} from "./facility-management";
export type InjuryType="muscular"|"impact"|"sprain"|"ligament";
export const INJURY_LABEL:Record<InjuryType,string>={muscular:"Lesão muscular",impact:"Trauma de impacto",sprain:"Entorse",ligament:"Lesão ligamentar grave"};
export type MedicalRecord={kind:InjuryType;date:string;days:number;count:number;recoveryUntil?:string;recurrences?:number;history?:{kind:InjuryType;date:string;days:number}[]};
const plus=(d:string,n:number)=>new Date(Date.parse(d+"T00:00:00Z")+n*86400000).toISOString().slice(0,10);
export function classifyInjury(p:Player,date:string,seed:string):Player{
 if(!p.injured||p.medical?.recoveryUntil&&p.medical.date===date)return p;
 const r=seeded("medical:"+p.id+":"+date+":"+seed),roll=r(),recurrence=!!p.medical?.recoveryUntil&&p.medical.recoveryUntil>date&&p.medical.date!==date&&r()<.4,kind:InjuryType=recurrence?p.medical!.kind:roll<.53?"muscular":roll<.78?"impact":roll<.97?"sprain":"ligament";
 const [min,max]=kind==="muscular"?[7,35]:kind==="impact"?[3,14]:kind==="sprain"?[14,60]:[180,300];
 const days=Math.round(min+r()*(max-min)+(recurrence?Math.min(14,(p.medical?.days??0)*.15):0));
 return {...p,injuryDays:days,medical:{kind,date,days,count:(p.medical?.count??0)+1,recurrences:(p.medical?.recurrences??0)+(recurrence?1:0),history:[...(p.medical?.history??(p.medical?[{kind:p.medical.kind,date:p.medical.date,days:p.medical.days}]:[])),{kind,date,days}].slice(-8),recoveryUntil:plus(date,days+14)}};
}
export function medicalRisk(p:Player,c:CareerV2,id=c.clubId){const quality=facilities(c,id).quality.medical,staff=id===c.clubId?medicalStaff(c):65;return Math.max(.75,1+(70-quality)*.004+(65-staff)*.002)*(id===c.clubId&&c.medicalPlans?.[p.id]==="prevention"?.85:1)*((p.medical?.recoveryUntil??"")>c.date&&!p.injured?1.3:1);}
export function medicalDay(p:Player,c:CareerV2):Player{
 if(!p.injured)return p;
 const remaining=Math.max(0,(p.injuryDays??1)-1);
 return {...p,injured:remaining>0,injuryDays:remaining};
}
export function protectedTraining(p:Player,c:CareerV2){return c.medicalPlans?.[p.id]==="prevention"||!!p.medical?.recoveryUntil&&p.medical.recoveryUntil>c.date;}

export function medicalStaff(c:CareerV2){return Math.max(50,...(c.staff??[]).filter(s=>s.role==="Fisioterapeuta"||s.role==="Departamento Médico").map(s=>s.attributes.medical));}
export function medicalPlan(c:CareerV2,id:string,plan:"standard"|"prevention"){if(!c.squad.some(p=>p.id===id))return{career:c,error:"Atleta indisponível."};return{career:{...c,medicalPlans:{...c.medicalPlans,[id]:plan}}};}
export function rehabilitationStage(p:Player,c:CareerV2){if(p.injured)return (p.injuryDays??0)>Math.max(3,(p.medical?.days??10)*.45)?"Recuperação acompanhada":"Reabilitação funcional";return protectedTraining(p,c)?"Readaptação / prevenção":"Liberado";}
