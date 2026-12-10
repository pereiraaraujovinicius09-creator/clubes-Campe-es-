import type {CareerV2,Player,Pos} from "./career";
export const FORMATIONS=["4-3-3","4-4-2","3-5-2","5-3-2","4-2-3-1","4-1-4-1","4-3-2-1","3-4-3","5-4-1" ,"3-4-1-2","4-1-2-1-2"] as const;
export type Formation=typeof FORMATIONS[number];
export function normalizeFormation(value:unknown):Formation{
 return (FORMATIONS as readonly unknown[]).includes(value)?value as Formation:value==="4-2-2-2"?"4-4-2":"4-3-3";
}
export const FORMATION_STYLE:Record<Formation,string>={"4-3-3":"Amplitude ofensiva","4-4-2":"Equilíbrio clássico","3-5-2":"Controle do meio","5-3-2":"Segurança defensiva","4-2-3-1":"Dois volantes e criação","4-1-4-1":"Proteção e controle","4-3-2-1":"Ataque pelo centro","3-4-3":"Pressão e pontas","5-4-1":"Bloco compacto","3-4-1-2":"Meia atrás da dupla","4-1-2-1-2":"Losango no meio"};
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
export function formationSlots(formation:CareerV2["formation"]):Slot[]{
 const formations:Record<CareerV2["formation"],Role[][]>={
 "4-3-3":[["LE","ZAG","ZAG","LD"],["MC","VOL","MC"],["PE","CA","PD"]],
 "4-4-2":[["LE","ZAG","ZAG","LD"],["ME","MC","VOL","MD"],["CA","CA"]],
 "3-5-2":[["ZAG","ZAG","ZAG"],["ME","MC","VOL","MC","MD"],["CA","CA"]],
 "5-3-2":[["LE","ZAG","ZAG","ZAG","LD"],["MC","VOL","MC"],["CA","CA"]],
 "4-2-3-1":[["LE","ZAG","ZAG","LD"],["VOL","VOL"],["PE","MEI","PD"],["CA"]],
 "4-1-4-1":[["LE","ZAG","ZAG","LD"],["VOL"],["ME","MC","MC","MD"],["CA"]],
 "4-3-2-1":[["LE","ZAG","ZAG","LD"],["MC","VOL","MC"],["MEI","MEI"],["CA"]],
 "3-4-3":[["ZAG","ZAG","ZAG"],["ME","VOL","MC","MD"],["PE","CA","PD"]],
 "5-4-1":[["LE","ZAG","ZAG","ZAG","LD"],["ME","MC","VOL","MD"],["CA"]],
 "3-4-1-2":[["ZAG","ZAG","ZAG"],["ME","VOL","MC","MD"],["MEI"],["CA","CA"]],
 "4-1-2-1-2":[["LE","ZAG","ZAG","LD"],["VOL"],["MC","MC"],["MEI"],["CA","CA"]]};
 const rows=formations[normalizeFormation(formation)];
 return [{role:"GOL",group:"GOL",point:{x:10,y:50}},...rows.flatMap((roles,line)=>roles.map((role,i)=>({role,group:roleGroup(role),point:{x:rows.length===3?[29,51,80][line]!:24+56*line/(rows.length-1),y:roles.length===1?50:14+72*i/(roles.length-1)}})))];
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
