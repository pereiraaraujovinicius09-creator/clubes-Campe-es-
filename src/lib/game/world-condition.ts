import type {CareerV2,Player,Fixture} from "./career";
import type {Participant} from "./annual-awards";
import {dailyEnergy,matchLoad,quickMatchEnergy,recoveryLoad,injuryProbability} from "./manager-systems";
import {classifyInjury,medicalRisk,type MedicalRecord} from "./medical-care";
import {pitchEffects} from "./facility-management";
import {seeded} from "./player-traits";
import {worldState} from "./world-life";
export type WorldCondition={date:string;energy:number;fatigue:number;injuryDays:number;medical?:MedicalRecord};
const elapsed=(a:string,b:string)=>Math.max(0,Math.floor((Date.parse(b)-Date.parse(a))/86400000));
export function conditionAt(c:CareerV2,p:Player,date=c.date):Player{
 const x=c.worldLife?.conditions?.[p.id];if(!x)return p;
 const delta=elapsed(x.date,date);const {medical,...base}=p;let n={...base,energy:x.energy,fatigue:x.fatigue,injuryDays:x.injuryDays,injured:x.injuryDays>0,...(x.medical?{medical:x.medical}:{})};
 for(let d=0;d<Math.min(delta,30);d++){const left=Math.max(0,n.injuryDays-1);n={...n,energy:dailyEnergy(n,"normal"),fatigue:recoveryLoad(n,"normal",false),injuryDays:left,injured:left>0};}
 if(delta>30){n.injuryDays=Math.max(0,x.injuryDays-delta);n.injured=n.injuryDays>0;n.energy=100;n.fatigue=0;}
 return n;
}
export function storeWorldCondition(c:CareerV2,p:Player,date=c.date){
 const state=worldState(c);(state.conditions??={})[p.id]={date,energy:p.energy??100,fatigue:p.fatigue??0,injuryDays:p.injured?p.injuryDays??1:0,...(p.medical?{medical:p.medical}:{})};
}
export function recordWorldCondition(c:CareerV2,f:Fixture,id:string,players:Participant[]){
 if(id===c.clubId||id==="BYE")return;
 for(const {player,minutes} of players){if(!minutes||player.injured)continue;let p={...conditionAt(c,player,f.date)};p.energy=quickMatchEnergy(p,minutes);p.fatigue=matchLoad(p,minutes);
 const risk=injuryProbability(p,minutes)*pitchEffects(c,f).risk*medicalRisk(p,c,id);
 if(seeded("world-injury:"+f.date+":"+f.home+":"+f.away+":"+p.id)()<risk)p=classifyInjury({...p,injured:true},f.date,"world");
 storeWorldCondition(c,p,f.date);
 }
}
export function moveWorldCondition(c:CareerV2,p:Player,to:string){
 if(to===c.clubId){if(c.worldLife?.conditions)delete c.worldLife.conditions[p.id];}
 else if(to!=="livre")storeWorldCondition(c,p);
}
export function trimWorldCondition(c:CareerV2){
 const m=c.worldLife?.conditions;if(!m)return;
 for(const [id,x] of Object.entries(m))if(elapsed(x.date,c.date)>Math.max(365,x.injuryDays+30))delete m[id];
}
