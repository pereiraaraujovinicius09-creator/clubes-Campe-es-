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
const norm=(v:unknown)=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/[^a-z0-9]+/g," ");
export function parseRole(raw:unknown):Role|undefined{
 if(raw&&typeof raw==="object"){const x=raw as Record<string,unknown>;return parseRole(x.name??x.label??x.code??x.position);}
 const p=norm(raw);
 if(/^(gol|gk|goleiro|goalkeeper|keeper|portero)$/.test(p))return "GOL";
 if(/^(ld|rb|rwb|right back|right wing back|lateral direito|lateral derecha|lateral derecho|ala direito)$/.test(p))return "LD";
 if(/^(le|lb|lwb|left back|left wing back|lateral esquerdo|lateral izquierdo|ala esquerdo)$/.test(p))return "LE";
 if(/^(zag|cb|centre back|center back|central defender|zagueiro|zagueiro central|defesa central|central back|defensor central)$/.test(p))return "ZAG";
 if(/^(vol|cdm|dm|dmc|volante|defensive midfielder|defensive midfield|medio defensivo|medio de contencao|trinco|pivote)$/.test(p))return "VOL";
 if(/^(mc|cm|central midfielder|central midfield|meio campista central|medio centro|meia central)$/.test(p))return "MC";
 if(/^(cam|am|amc|meia atacante|meia ofensivo|attacking midfield|attacking midfielder|medio ofensivo|enganche)$/.test(p))return "MEI";
 if(/^(md|rm|right midfielder|right midfield|meia direita|meia direito)$/.test(p))return "MD";
 if(/^(me|lm|left midfielder|left midfield|meia esquerda|meia esquerdo)$/.test(p))return "ME";
 if(/^(pd|rw|right winger|right wing|ponta direita|ponta direito|extremo direito)$/.test(p))return "PD";
 if(/^(pe|lw|left winger|left wing|ponta esquerda|ponta esquerdo|extremo esquerdo)$/.test(p))return "PE";
 if(/^(ca|st|cf|striker|centre forward|center forward|centroavante|avancado centro|segundo atacante|second striker|delantero centro)$/.test(p))return "CA";
 return undefined;
}
export function parsePosition(raw:unknown):{pos:Pos;role?:Role;positionSource?:string}{
 const r=parseRole(raw),p=norm(raw);
 const pos:Pos=r?roleGroup(r):/gol|goal|keeper|portero/.test(p)?"GOL":/zag|def|back|lateral/.test(p)?"DEF":/ata|forward|strik|wing|ponta|delanter/.test(p)?"ATA":"MEI";
 return {pos,...(r?{role:r}:{}),...(p?{positionSource:typeof raw==="object"?p:String(raw)}:{})};
}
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
export function roleFit(p:Pick<Player,"pos"|"role">,slot:Slot):number{
 if(p.role===slot.role)return 0;
 if(p.role&&adjacent[slot.role]?.includes(p.role))return 5;
 if(p.pos===slot.group)return p.role?10:2;
 return p.pos==="GOL"||slot.group==="GOL"?70:27;
}
export function chooseFormation(squad:Player[],formation:CareerV2["formation"]):Player[]{
 const slots=formationSlots(formation),available=squad.filter(p=>!p.injured),result:(Player|undefined)[]=Array(11);
 const used=new Set<string>();
 // Assign best natural fits first, then generic same-line players, then emergency cover.
 for(const max of [0,2,5,10,27,70]){
  for(let i=0;i<slots.length;i++){if(result[i])continue;const s=slots[i]!;
   const p=available.filter(p=>!used.has(p.id)&&roleFit(p,s)<=max).sort((a,b)=>roleFit(a,s)-roleFit(b,s)||b.rating-a.rating||a.id.localeCompare(b.id))[0];
   if(p){result[i]=p;used.add(p.id);}
  }
 }
 return result.filter((p):p is Player=>!!p);
}
