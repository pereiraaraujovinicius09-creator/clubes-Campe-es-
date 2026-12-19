import type {Player} from "./career";
import {parseRole,roleGroup,type Role} from "./player-positions";
import {corinthiansPositions} from "./data/transfermarkt-corinthians";
import snapshot from "./data/transfermarkt-positions.json";
type Row=[string,string,string,string,string,string?]; // player id, name, club name, birth year, main position
type Entry={id?:string;name:string;club:string;year:number;role:Role;secondary?:Role[];direct?:boolean};
const norm=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const clubKey=(s:string)=>{const n=norm(s);if(["corinthians","sccorinthians","sportclubcorinthianspaulista","corinthianssaopaulo","sccorinthianspaulista"].includes(n))return "corinthians";return n.replace(/^(?:fc|sc|ac|cf|afc|sv|vfb|vfl)(?=[a-z]{4})/,"").replace(/(?:fc|sc|ac|cf|afc)$/,"");};
const byId=new Map<string,Entry>(),byName=new Map<string,Entry[]>();
const clubKeys=new Map<string,string>();
function cachedClubKey(s:string){let k=clubKeys.get(s);if(k===undefined){k=clubKey(s);clubKeys.set(s,k);}return k;}
const add=(e:Entry)=>{if(e.id)byId.set(e.id,e);const key=norm(e.name),list=byName.get(key)??[];list.push(e);byName.set(key,list);};
for(const [id,name,club,birth,position,secondary] of snapshot.rows as Row[]){const role=parseRole(position);if(role)add({id,name,club,year:Number(birth),role,secondary:secondary?secondary.split(/[,;/|]/).map(parseRole).filter((r):r is Role=>!!r&&r!==role):[]});}
for(const [name,age,role,secondary] of corinthiansPositions)add({name,club:"Corinthians",year:2026-age,role,secondary:secondary??[],direct:true});
export const transfermarktPositionCount=byId.size+corinthiansPositions.length;
export function verifiedPosition(p:Player,clubName:string,season="2026"):Player{
 if(p.real===false||p.academy)return p;
 const candidates=byName.get(norm(p.name))??[];
 const ageYear=Number(season)||2026;
 const club=cachedClubKey(clubName);
 const ageFits=(e:Entry)=>!e.year||p.ageUnknown||Math.abs(ageYear-p.age-e.year)<=2;
 const matching=candidates.filter(e=>cachedClubKey(e.club)===club&&ageFits(e));
 const direct=matching.filter(e=>e.direct);
 const explicit=p.transfermarktId?byId.get(p.transfermarktId):undefined;
 // Players can be transferred or club names may differ between databases.
 // Only fall back across clubs when exact multi-part name + birth year uniquely identify a player.
 const global=candidates.filter(e=>!e.direct&&e.year&&Math.abs(ageYear-p.age-e.year)<=1);
 const fullName=p.name.trim().split(/\s+/).length>=2;
 const match=explicit??(direct.length===1?direct[0]:matching.length===1?matching[0]:undefined)??(fullName&&!p.ageUnknown&&global.length===1?global[0]:undefined);
 if(!match)return p;
 return {...p,pos:roleGroup(match.role),role:match.role,secondaryRoles:match.secondary??(p.role===match.role?p.secondaryRoles??[]:[]),positionUnknown:false,positionSource:match.role,positionVerified:"transfermarkt",...(match.id?{transfermarktId:match.id}:{})};
}
