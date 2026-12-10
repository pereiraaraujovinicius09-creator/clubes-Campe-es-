import type {Player} from "./career";
export function marketValue(rating:number,age:number,potential?:number){
 const r=Number.isFinite(rating)?Math.max(1,Math.min(99,rating)):60,a=Number.isFinite(age)&&age>0?age:24;
 const base=60000*Math.exp(.2*(r-50)),ageMod=a<=19?1.6:a<=23?1.35:a<=27?1.1:a<=29?.9:a<=31?.65:a<=33?.4:.22;
 const growth=potential&&potential>r&&a<=23?1+Math.min(12,potential-r)*.03:1;
 return Math.max(50000,Math.round(base*ageMod*growth/50000)*50000);
}
export function repairPlayerValue(p:Player):Player{
 if(p.clubId==="livre"||Number.isFinite(p.value)&&p.value>0)return p;
 return {...p,value:marketValue(p.rating,p.age,p.potential)};
}
