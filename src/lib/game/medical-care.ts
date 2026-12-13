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
export function medicalRisk(p:Player,c:CareerV2,id=c.clubId){const quality=facilities(c,id).quality.medical;return Math.max(.8,1+(70-quality)*.004)*((p.medical?.recoveryUntil??"")>c.date&&!p.injured?1.3:1);}
export function medicalDay(p:Player,c:CareerV2):Player{
 if(!p.injured)return p;
 const remaining=Math.max(0,(p.injuryDays??1)-1);
 return {...p,injured:remaining>0,injuryDays:remaining};
}
export function protectedTraining(p:Player,c:CareerV2){return !!p.medical?.recoveryUntil&&p.medical.recoveryUntil>c.date;}
