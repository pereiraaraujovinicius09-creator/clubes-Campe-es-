export type ManagerProfile={role?:import("./professional-career").CareerRole;skin:number;hair:number;hairColor:number;beard:number;outfit:number;age:number;nationality:string;style:"equilibrado"|"ofensivo"|"defensivo"};
export const DEFAULT_MANAGER:ManagerProfile={role:"both",skin:2,hair:1,hairColor:0,beard:0,outfit:0,age:35,nationality:"Brasil",style:"equilibrado"};
export const MANAGER_SKINS=["#f4c9a5","#e2ad82","#bd845d","#965c3c","#70462f","#493023"] as const;
export const MANAGER_HAIR=["#231e1b","#503626","#93653b","#d0af70","#a9a9a9"] as const;
export const MANAGER_OUTFITS=["#25282d","#e5e2db","#213952","#9b3e40"] as const;
export function managerProfile(p?:Partial<ManagerProfile>):ManagerProfile{return {...DEFAULT_MANAGER,...p};}
