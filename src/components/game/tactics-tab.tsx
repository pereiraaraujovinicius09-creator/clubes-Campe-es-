import {FORMATIONS,FORMATION_STYLE} from "@/lib/game/player-positions";
import "./football-office.css";
import "./training-tactics-office.css";
import {useMemo,useState} from "react";
import {Swords,Shield,Users,ArrowLeftRight,Save,RotateCcw,Shirt} from "lucide-react";
import {toast} from "sonner";
import {matchEleven,type CareerV2,type Player} from "@/lib/game/career";
import {careerClub} from "@/lib/game/seasons";
import {DEFAULT_TACTICS,ensureTactics,instructionFor,MENTALITY_LABEL,PRESSING_LABEL,MARKING_LABEL,BUILDUP_LABEL,WIDTH_LABEL,DEFENSIVELINE_LABEL,DEPTH_LABEL,ROLE_LABEL,type TeamTactics,type PlayerInstruction} from "@/lib/game/tactics";
import {lineupCoordinates,resetLineup} from "@/lib/game/lineup-office";
import {Crest} from "./onboarding";
type Props={career:CareerV2;update:(c:CareerV2)=>void};
type View="estrategia"|"linhas"|"individual";
type Key=keyof TeamTactics;
const levels={baixa:"Baixa",media:"Média",alta:"Alta"} as const;
const roles:Record<Player["pos"],PlayerInstruction["role"][]>={GOL:["Goleiro"],DEF:["Zagueiro","Lateral"],MEI:["Volante","Meia"],ATA:["Ponta","Centroavante"]};
function Options<K extends string>({label,value,choices,change}:{label:string;value:K;choices:Record<K,string>;change:(v:K)=>void}){return <div className="ft-option"><span>{label}</span><div className="ft-choice">{(Object.keys(choices) as K[]).map(k=><button type="button" key={k} aria-pressed={value===k} onClick={()=>change(k)}>{choices[k]}</button>)}</div></div>;}
function IndividualSelect<K extends string>({label,value,choices,change}:{label:string;value:K;choices:Record<K,string>;change:(v:K)=>void}){return <label className="ft-select"><span>{label}</span><select aria-label={label} value={value} onChange={e=>change(e.target.value as K)}>{(Object.keys(choices) as K[]).map(k=><option key={k} value={k}>{choices[k]}</option>)}</select></label>;}
export function TacticsTab({career,update}:Props){
 const original=useMemo(()=>ensureTactics(career).teamTactics!,[career]);
 const [edited,setEdited]=useState<TeamTactics>(()=>structuredClone(original)),[view,setView]=useState<View>("estrategia"),[selected,setSelected]=useState<string|null>(null);
 const preview=useMemo(()=>edited.formation===career.formation?career:resetLineup(career,edited.formation),[career,edited.formation]);
 const xi=matchEleven(preview),coords=lineupCoordinates(preview,xi),p=xi.find(x=>x.id===selected)??xi[0],ins=p?instructionFor(p,edited):null,club=careerClub(career,career.clubId);
 const dirty=JSON.stringify(edited)!==JSON.stringify(original);
 const setField=<K extends Key>(key:K,value:TeamTactics[K])=>setEdited(old=>({...old,[key]:value}));
 const changeInstruction=<K extends keyof PlayerInstruction>(key:K,value:PlayerInstruction[K])=>{if(!p)return;setEdited(old=>({...old,playerInstructions:{...old.playerInstructions,[p.id]:{...instructionFor(p,old),[key]:value}}}));};
 const apply=()=>{const next=edited.formation===career.formation?career:resetLineup(career,edited.formation);update({...next,teamTactics:structuredClone(edited)});toast.success("Plano tático salvo");};
 const safeRole=ins&&p&&(roles[p.pos].includes(ins.role)?ins.role:roles[p.pos][0]);
 return <section className="fo-office ft-office ft-tactics">
 <header className="fo-header ft-header"><Crest club={club} size={32}/><div><span>DEPARTAMENTO DE FUTEBOL</span><h2>Central tática</h2></div><div className="ft-save-state" role="status">{dirty?"Não salvo":"Plano salvo"}</div><button className="fo-action" onClick={apply}><Save size={14}/> Aplicar táticas</button></header>
 <nav className="fo-nav" aria-label="Setores da tática">{([["estrategia",Swords,"Estratégia"],["linhas",Shield,"Defesa e linhas"],["individual",Users,"Individual"]] as const).map(([id,Icon,label])=><button key={id} aria-current={view===id?"page":undefined} onClick={()=>setView(id)}><Icon size={16}/>{label}</button>)}</nav><div className="cc-workspace-scroll">
 <div className="ft-workspace"><section className="fo-panel ft-pitch-panel"><div className="ft-pitch-title"><h3>{edited.formation} · {MENTALITY_LABEL[edited.mentality]}</h3><span>{xi.length}/11 titulares</span></div><div className="ft-field" aria-label="Campo tático">
 <div className="ft-field-lines"><i/><i/><i/><i/></div>
 {xi.map((x,i)=>{const point=coords[x.id]??{x:50,y:50};return <button key={x.id} className="ft-pitch-player" aria-label={"Instruções de "+x.name} aria-pressed={view==="individual"&&p?.id===x.id} style={{left:point.x+"%",top:point.y+"%"}} onClick={()=>{setSelected(x.id);setView("individual");}}><span>{x.rating}</span><b>{x.name.split(" ").at(-1)}</b></button>;})}
 </div><div className="ft-formation"><span>Formação</span><div className="ft-choice"><select aria-label="Formação tática" value={edited.formation} onChange={e=>setField("formation",e.target.value as typeof edited.formation)}>{FORMATIONS.map(f=><option key={f} value={f}>{f} · {FORMATION_STYLE[f]}</option>)}</select></div></div><p className="fo-note">Toque em um titular para editar suas instruções.</p></section>
 <section className="fo-panel ft-control-panel" aria-label="Controles da tática">
 {view==="estrategia"&&<><Options label="Postura" value={edited.mentality} choices={MENTALITY_LABEL} change={v=>setField("mentality",v)}/><Options label="Saída de bola" value={edited.buildUp} choices={BUILDUP_LABEL} change={v=>setField("buildUp",v)}/><div className="ft-option"><span>Estilo de jogo</span><div className="ft-choice"><button aria-pressed={edited.possession} onClick={()=>setField("possession",!edited.possession)}>Posse de bola</button><button aria-pressed={edited.counterAttack} onClick={()=>setField("counterAttack",!edited.counterAttack)}>Contra-ataque</button></div></div><p className="fo-note">Contra-ataque favorece espaços atrás da defesa adversária. Posse de bola pode sofrer contra pressão alta.</p></>}
 {view==="linhas"&&<><div className="ft-defense-grid"><Options label="Marcação" value={edited.marking} choices={MARKING_LABEL} change={v=>setField("marking",v)}/><Options label="Pressão" value={edited.pressing} choices={PRESSING_LABEL} change={v=>setField("pressing",v)}/><Options label="Linha defensiva" value={edited.defensiveLine} choices={DEFENSIVELINE_LABEL} change={v=>setField("defensiveLine",v)}/><Options label="Largura" value={edited.width} choices={WIDTH_LABEL} change={v=>setField("width",v)}/><Options label="Profundidade" value={edited.depth} choices={DEPTH_LABEL} change={v=>setField("depth",v)}/></div></>}
 {view==="individual"&&(p&&ins?<><div className="ft-individual-title"><Shirt size={19}/><div><b>{p.name}</b><small>{p.pos} · {p.rating} GER</small></div><select aria-label="Selecionar titular" value={p.id} onChange={e=>setSelected(e.target.value)}>{xi.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></div><div className="ft-individual-grid"><IndividualSelect label="Função" value={safeRole!} choices={Object.fromEntries(roles[p.pos].map(r=>[r,ROLE_LABEL[r]])) as Record<PlayerInstruction["role"],string>} change={v=>changeInstruction("role",v)}/><IndividualSelect label="Marcação" value={ins.marking} choices={MARKING_LABEL} change={v=>changeInstruction("marking",v)}/><IndividualSelect label="Subida ao ataque" value={ins.attackSupport} choices={levels} change={v=>changeInstruction("attackSupport",v)}/><IndividualSelect label="Cobertura defensiva" value={ins.defensiveCover} choices={levels} change={v=>changeInstruction("defensiveCover",v)}/><IndividualSelect label="Finalização" value={ins.shootFrequency} choices={levels} change={v=>changeInstruction("shootFrequency",v)}/><IndividualSelect label="Pressão individual" value={ins.pressing} choices={levels} change={v=>changeInstruction("pressing",v)}/></div></>:<p>Não há titulares disponíveis.</p>)}
 </section></div>
 <footer className="ft-footer"><button className="fo-action secondary" onClick={()=>setEdited({...DEFAULT_TACTICS,formation:career.formation,playerInstructions:{}})}><RotateCcw size={13}/> Restaurar padrão</button><small>As alterações são aplicadas ao salvar.</small></footer></div></section>;
}
