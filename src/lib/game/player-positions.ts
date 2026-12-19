import type {CareerV2,Player,Pos} from "./career";
export const FORMATIONS=["4-3-3","4-4-2","3-5-2","5-3-2","4-2-3-1","4-1-4-1","4-3-2-1","3-4-3","5-4-1","3-4-2-1","3-6-1","4-5-1","4-4-1-1","3-4-1-2","4-1-2-1-2"] as const;
export type Formation=typeof FORMATIONS[number];
export function normalizeFormation(value:unknown):Formation{
 return (FORMATIONS as readonly unknown[]).includes(value)?value as Formation:value==="4-2-2-2"?"4-4-2":"4-3-3";
}
export const FORMATION_STYLE:Record<Formation,string>={"4-3-3":"Amplitude ofensiva","4-4-2":"Equilíbrio clássico","3-5-2":"Controle do meio","5-3-2":"Segurança defensiva","4-2-3-1":"Dois volantes e criação","4-1-4-1":"Proteção e controle","4-3-2-1":"Ataque pelo centro","3-4-3":"Pressão e pontas","5-4-1":"Bloco compacto","3-4-2-1":"Alas e dois meias avançados","3-6-1":"Superioridade no meio","4-5-1":"Meio-campo reforçado","4-4-1-1":"Meia atrás do atacante","3-4-1-2":"Meia atrás da dupla","4-1-2-1-2":"Losango no meio"};
export type Role="GOL"|"ZAG"|"LD"|"LE"|"VOL"|"MC"|"MEI"|"MD"|"ME"|"PD"|"PE"|"CA";
export type Point={x:number;y:number};
export type Slot={role:Role;group:Pos;point:Point};
export const roleGroup=(r:Role):Pos=>r==="GOL"?"GOL":["ZAG","LD","LE"].includes(r)?"DEF":["VOL","MC","MEI","MD","ME"].includes(r)?"MEI":"ATA";
const norm=(v:unknown)=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g," ").trim();
export function parseRole(raw:unknown):Role|undefined{
 if(Array.isArray(raw))return raw.map(parseRole).find(Boolean);
 if(raw&&typeof raw==="object"){const x=raw as Record<string,unknown>;return [x["name"],x["nome"],x["label"],x["description"],x["abbreviation"],x["code"],x["position"],x["role"]].map(parseRole).find(Boolean);}
 const p=norm(raw);
 if(typeof raw==="string"&&/\s[-–]\s/.test(raw)){const tail=raw.split(/\s[-–]\s/).at(-1);const role=parseRole(tail);if(role)return role;}
 if(typeof raw==="string"&&/[/;,|]/.test(raw))return raw.split(/[/;,|]/).map(parseRole).find(Boolean);
 if(/^(gol|gk|gr|goleiro|goalkeeper|keeper|portero)$/.test(p))return "GOL";
 if(/^(ld|rb|rwb|dl d|df d|d r|right back|right wing back|lateral dir|lateral direito|lateral derecha|lateral derecho|defesa direito|ala direito)$/.test(p))return "LD";
 if(/^(le|lb|lwb|dl e|df e|d l|left back|left wing back|lateral esq|lateral esquerdo|lateral izquierdo|defesa esquerdo|ala esquerdo)$/.test(p))return "LE";
 if(/^(zag|zagueiro|dc|cb|d c|centre back|center back|central defender|zagueiro|zagueiro central|defesa central|central back|defensor central)$/.test(p))return "ZAG";
 if(/^(vol|cdm|dm|dmc|m d|volante|defensive midfielder|defensive midfield|defensives mittelfeld|medio defensivo|medio de contencao|meio campo defensivo|meia defensivo|trinco|pivote)$/.test(p))return "VOL";
 if(/^(mc|cm|central midfielder|central midfield|zentrales mittelfeld|meio campista central|meio campo central|meio central|medio centro|meia central)$/.test(p))return "MC";
 if(/^(mei|cam|am|amc|meia atacante|meia ofensivo|meio campo ofensivo|medio ofensivo|attacking midfield|offensives mittelfeld|attacking midfielder|medio ofensivo|enganche)$/.test(p))return "MEI";
 if(/^(md|rm|right midfielder|right midfield|meia direita|meia direito)$/.test(p))return "MD";
 if(/^(me|lm|left midfielder|left midfield|meia esquerda|meia esquerdo)$/.test(p))return "ME";
 if(/^(pd|rw|right winger|right wing|ponta direita|ponta direito|extremo direito|extremo direita)$/.test(p))return "PD";
 if(/^(pe|lw|left winger|left wing|ponta esquerda|ponta esquerdo|extremo esquerdo|extremo esquerda)$/.test(p))return "PE";
 if(/^(ca|sa|ss|st|cf|striker|centre forward|center forward|centroavante|avancado centro|ponta de lanca|segundo atacante|seg atacante|second striker|delantero centro)$/.test(p))return "CA";
 return undefined;
}
export function parseGroup(raw:unknown):Pos|undefined{
 const role=parseRole(raw);if(role)return roleGroup(role);
 const v=norm(raw);
 if(/^(def|defender|defenders|defesa|defensor|defence|defense|defensores|defensivo|defensiva|defesa central|defender centre)$/.test(v))return "DEF";
 if(/^(mid|midfielder|midfielders|midfield|meio|meio campo|meio campista|meio campistas|meia|medio|mediocampista|centrocampista|m)$/.test(v))return "MEI";
 if(/^(ata|attacker|attackers|attack|forward|forwards|atacante|atacantes|avancado|delantero|f)$/.test(v))return "ATA";
 return undefined;
}
export function positionRoles(raw:unknown):Role[]{
 if(Array.isArray(raw))return [...new Set(raw.flatMap(positionRoles))];
 if(typeof raw==="string"&&/[/;,|]/.test(raw))return [...new Set(raw.split(/[/;,|]/).flatMap(positionRoles))];
 const r=parseRole(raw);return r?[r]:[];
}
export function parsePosition(raw:unknown):{pos:Pos;role?:Role;secondaryRoles?:Role[];positionSource?:string;positionUnknown?:boolean}{
 const roles=positionRoles(raw),r=roles[0],group=r?roleGroup(r):parseGroup(raw);
 return {pos:group??"MEI",...(r?{role:r,secondaryRoles:roles.slice(1)}:{}),...(raw!=null?{positionSource:typeof raw==="object"?JSON.stringify(raw):String(raw)}:{}),positionUnknown:!group};
}
export function restorePosition(p:Player):Player{
 if(p.role)return {...p,pos:roleGroup(p.role),positionUnknown:false};
 if(p.positionSource){let raw:unknown=p.positionSource;try{raw=JSON.parse(p.positionSource);}catch{}const parsed=parsePosition(raw);if(!parsed.positionUnknown)return {...p,...parsed};return {...p,positionUnknown:true};}
 const group=parseGroup(p.pos);return {...p,pos:group??"MEI",positionUnknown:p.positionUnknown??!group};
}
export function positionLabel(p:Pick<Player,"pos"|"role"|"positionUnknown">){return p.positionUnknown?"?":p.role??p.pos;}
// x: depth from own goal; y: width, left flank to right flank.
// Individually arranged shapes based on the supplied football formation reference.
type Anchor=[Role,number,number];
const back4:Anchor[]=[["LE",26,12],["ZAG",23,36],["ZAG",23,64],["LD",26,88]];
const back3:Anchor[]=[["ZAG",24,25],["ZAG",21,50],["ZAG",24,75]];
const back5:Anchor[]=[["LE",36,11],["ZAG",24,28],["ZAG",21,50],["ZAG",24,72],["LD",36,89]];
const wings4:Anchor[]=[["ME",49,12],["MC",43,36],["VOL",43,64],["MD",49,88]];
const front2:Anchor[]=[["CA",81,37],["CA",81,63]];
const layouts:Record<Formation,Anchor[]>={
 "4-3-3":[...back4,["MC",49,25],["VOL",45,50],["MC",49,75],["PE",79,17],["CA",83,50],["PD",79,83]],
 "4-4-2":[...back4,["ME",51,13],["MC",49,38],["VOL",49,62],["MD",51,87],...front2],
 "3-5-2":[...back3,["ME",51,11],["MC",47,31],["MEI",64,50],["VOL",47,69],["MD",51,89],...front2],
 "5-3-2":[...back5,["MC",57,26],["VOL",49,50],["MC",57,74],...front2],
 "4-2-3-1":[...back4,["VOL",44,35],["VOL",44,65],["PE",68,15],["MEI",69,50],["PD",68,85],["CA",86,50]],
 "4-1-4-1":[...back4,["VOL",42,50],["ME",63,12],["MC",60,36],["MC",60,64],["MD",63,88],["CA",85,50]],
 "4-3-2-1":[...back4,["MC",46,25],["VOL",43,50],["MC",46,75],["MEI",65,35],["MEI",65,65],["CA",85,50]],
 "3-4-3":[...back3,...wings4,["PE",80,19],["CA",84,50],["PD",80,81]],
 "5-4-1":[...back5,["ME",65,15],["MC",55,36],["VOL",55,64],["MD",65,85],["CA",85,50]],
 "3-4-2-1":[...back3,...wings4,["MEI",68,33],["MEI",68,67],["CA",86,50]],
 "3-6-1":[...back3,["ME",55,10],["VOL",43,34],["MC",43,66],["MD",55,90],["MEI",68,32],["MEI",68,68],["CA",86,50]],
 "4-5-1":[...back4,["VOL",41,50],["ME",68,13],["MC",57,34],["MC",57,66],["MD",68,87],["CA",86,50]],
 "4-4-1-1":[...back4,["ME",49,12],["MC",49,36],["VOL",49,64],["MD",49,88],["MEI",68,50],["CA",86,50]],
 "3-4-1-2":[...back3,...wings4,["MEI",66,50],...front2],
 "4-1-2-1-2":[...back4,["VOL",39,50],["MC",54,29],["MC",54,71],["MEI",68,50],...front2]
};
export function formationSlots(formation:CareerV2["formation"]):Slot[]{
 return [{role:"GOL",group:"GOL",point:{x:9,y:50}},...layouts[normalizeFormation(formation)].map(([role,x,y])=>({role,group:roleGroup(role),point:{x,y}}))];
}
const adjacent:Partial<Record<Role,Role[]>>={LD:["MD"],LE:["ME"],MD:["PD","LD"],ME:["PE","LE"],VOL:["MC"],MC:["VOL","MEI"],MEI:["MC"],PD:["MD"],PE:["ME"]};
export function roleFit(p:Pick<Player,"pos"|"role"|"secondaryRoles"|"positionUnknown">,slot:Slot):number{
 if(p.role===slot.role)return 0;
 if(p.secondaryRoles?.includes(slot.role))return 1;
 if(p.positionUnknown)return 18;
 if(p.role&&adjacent[slot.role]?.includes(p.role))return 5;
 if(p.pos===slot.group)return p.role?10:2;
 return p.pos==="GOL"||slot.group==="GOL"?70:27;
}
export function chooseFormation(squad:Player[],formation:CareerV2["formation"]):Player[]{
 const slots=formationSlots(formation),available=[...new Map(squad.filter(p=>!p.injured).map(p=>[p.id,restorePosition(p)])).values()];
 const n=slots.length,m=Math.max(n,available.length),u=Array(n+1).fill(0),v=Array(m+1).fill(0),assigned=Array(m+1).fill(0),way=Array(m+1).fill(0);
 const cost=(i:number,j:number)=>{const player=available[j-1];return player?roleFit(player,slots[i-1]!)*1000+(100-player.rating):100000;};
 for(let i=1;i<=n;i++){assigned[0]=i;let j0=0;const min=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
  do{used[j0]=true;const i0=assigned[j0];let delta=Infinity,j1=0;
   for(let j=1;j<=m;j++)if(!used[j]){const cur=cost(i0,j)-u[i0]-v[j];if(cur<min[j]){min[j]=cur;way[j]=j0;}if(min[j]<delta){delta=min[j];j1=j;}}
   for(let j=0;j<=m;j++)if(used[j]){u[assigned[j]]+=delta;v[j]-=delta;}else min[j]-=delta;
   j0=j1;
  }while(assigned[j0]!==0);
  do{const j1=way[j0];assigned[j0]=assigned[j1];j0=j1;}while(j0!==0);
 }
 const result:(Player|undefined)[]=Array(n);
 for(let j=1;j<=m;j++)if(assigned[j])result[assigned[j]-1]=available[j-1];
 return result.filter((x):x is Player=>!!x);
}
