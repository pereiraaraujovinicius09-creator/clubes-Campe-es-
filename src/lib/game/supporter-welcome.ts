import type {Club} from "./clubs";
import type {ClubLife} from "./club-life";
import {supportersFor} from "./supporters";
/** Game balance index, not a real-world ranking. Stadium capacity is only the fallback in supportersFor. */
export function welcomeProfile(club:Pick<Club,"id"|"name"|"capacity"|"supporterGroup">,life?:Pick<ClubLife,"fans"|"past">){
 const profile=supportersFor(club),current=Math.max(0,Math.min(100,life?.fans??65)),history=(life?.past??[]).slice(-5);
 const historical=history.length?history.reduce((sum,s)=>sum+Math.max(0,Math.min(100,s.fans)),0)/history.length:current;
 const strong=(profile.intensity>=.82&&current>=50)||(current>=80&&historical>=78);
 const count=strong?42:current<45?8:18;
 return {level:strong?"strong" as const:"normal" as const,count,name:profile.name,intensity:profile.intensity,historical,current};
}
