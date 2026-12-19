import {FORMATIONS,FORMATION_STYLE} from "@/lib/game/player-positions";
import "./football-office.css";
import "./training-tactics-office.css";
import "./match-command.css";
import "@/components/aether/sharingan-screens.css";
import {useMemo,useState} from "react";
import {Swords,Shield,Users,Save,RotateCcw} from "lucide-react";
import {toast} from "sonner";
import {matchEleven,type CareerV2} from "@/lib/game/career";
import {careerClub} from "@/lib/game/seasons";
import {DEFAULT_TACTICS,ensureTactics,MENTALITY_LABEL,PRESSING_LABEL,MARKING_LABEL,WIDTH_LABEL,DEFENSIVELINE_LABEL,DEPTH_LABEL,type TeamTactics} from "@/lib/game/tactics";
import {lineupCoordinates,resetLineup} from "@/lib/game/lineup-office";
import {Crest} from "./onboarding";
import {SetPiecesPanel} from "./set-pieces-panel";
import {PlanControls,IndividualControls} from "./match-command";

type Props={career:CareerV2;update:(c:CareerV2)=>void};
type View="estrategia"|"linhas"|"individual"|"setpieces";
function Options<K extends string>({label,value,choices,change}:{label:string;value:K;choices:Record<K,string>;change:(v:K)=>void}){
 return <div className="ft-option">
  <span>{label}</span>
  <div className="ft-choice">
   {(Object.keys(choices) as K[]).map(k=><button type="button" key={k} aria-pressed={value===k} onClick={()=>change(k)}>{choices[k]}</button>)}
  </div>
 </div>;
}
export function TacticsTab({career,update,initialView="estrategia"}:Props&{initialView?:View}){
 const original=useMemo(()=>ensureTactics(career).teamTactics!,[career]);
 const [edited,setEdited]=useState<TeamTactics>(()=>structuredClone(original));
 const [view,setView]=useState<View>(initialView);
 const [selected,setSelected]=useState<string|null>(null);
 const preview=useMemo(()=>edited.formation===career.formation?career:resetLineup(career,edited.formation),[career,edited.formation]);
 const xi=matchEleven(preview),coords=lineupCoordinates(preview,xi);
 const p=xi.find(x=>x.id===selected)??xi[0],club=careerClub(career,career.clubId);
 const dirty=JSON.stringify(edited)!==JSON.stringify(original);
 function setField<K extends keyof TeamTactics>(key:K,value:TeamTactics[K]){setEdited(old=>({...old,[key]:value}));}
 function apply(){const next=edited.formation===career.formation?career:resetLineup(career,edited.formation);update({...next,teamTactics:structuredClone(edited)});toast.success("Plano tático salvo");}
 const presets=[
  {label:"Controlar a bola",plan:{mentality:"equilibrada",pressing:"media",defensiveLine:"media",buildUp:"curto",possession:true,counterAttack:false}},
  {label:"Pressão alta",plan:{mentality:"ofensiva",pressing:"alta",defensiveLine:"alta",buildUp:"misto",possession:false,counterAttack:false}},
  {label:"Bloco baixo",plan:{mentality:"defensiva",pressing:"baixa",defensiveLine:"baixa",buildUp:"longo",possession:false,counterAttack:true}}
 ] as const;
 const tabs=[{id:"estrategia",Icon:Swords,label:"Estratégia"},{id:"linhas",Icon:Shield,label:"Defesa e linhas"},{id:"individual",Icon:Users,label:"Individual"},{id:"setpieces",Icon:Swords,label:"Bolas paradas"}] as const;
 return (
 <section className="sg-screen sg-tactics ft-tactics cc-command-career" data-aether-department="tactics" data-sharingan-screen="tactics">
  <header className="sg-top sg-tactics-head">
   <Crest club={club} size={23}/>
   <div className="be-plan-label"><h1>Seu plano de jogo</h1><small>{xi.length}/11 titulares · {MENTALITY_LABEL[edited.mentality]}</small></div>
   <div className="ft-save-state" data-dirty={dirty} role="status">{dirty?"Não salvo":"Plano salvo"}</div>
   <div className="be-plan-reset">
    <button className="fo-action secondary" onClick={()=>setEdited({...DEFAULT_TACTICS,formation:career.formation,playerInstructions:{}})}><RotateCcw size={13}/> Restaurar</button>
    <button className="fo-action secondary" onClick={()=>setEdited(structuredClone(original))}>Desfazer</button>

   </div>
   <button className="sg-primary" onClick={apply}><Save size={14}/> Aplicar táticas</button>
  </header>
  <nav className="sg-work-nav" aria-label="Setores da tática">
   {tabs.map(({id,Icon,label})=><button key={id} aria-current={view===id?"page":undefined} onClick={()=>setView(id)}><Icon size={16}/>{label}</button>)}
  </nav>
  <div className="sg-tactical-workspace">
   <div className="sg-tactical-desk">
    <section className="sg-pane ft-pitch-panel">
     <div className="ft-field" aria-label="Campo tático">
      <div className="ft-field-lines"><i/><i/><i/><i/></div>
      {xi.map(x=>{
       const point=coords[x.id]??{x:50,y:50};
       return <button key={x.id} className="ft-pitch-player" aria-label={"Instruções de "+x.name} aria-pressed={view==="individual"&&p?.id===x.id} style={{left:"clamp(23px, "+point.x+"%, 100% - 23px)",top:"clamp(15px, "+point.y+"%, 100% - 15px)"}} onClick={()=>{setSelected(x.id);setView("individual");}}><span>{x.rating}</span><b>{x.name.split(" ").at(-1)}</b></button>;
      })}
     </div>
     <div className="sg-formation">
      <span>Formação</span>
      <div className="ft-choice"><select aria-label="Formação tática" value={edited.formation} onChange={e=>setField("formation",e.target.value as TeamTactics["formation"])}>{FORMATIONS.map(f=><option key={f} value={f}>{f} · {FORMATION_STYLE[f]}</option>)}</select></div>
     </div>
    </section>
    <section className="sg-pane sg-tactical-controls" aria-label="Controles da tática">{view==="estrategia"?<nav aria-label="Planos rápidos" className="be-presets">{presets.map(({label,plan})=>
 <button key={label} aria-pressed={Object.entries(plan).every(([k,v])=>edited[k as keyof TeamTactics]===v)} onClick={()=>setEdited(prev=>({...prev,...plan}))}>{label}</button>)}</nav>:<div className="sg-training-plan-head"><Swords size={20}/><div><small>INSTRUÇÕES DA EQUIPE</small><h3>{tabs.find(t=>t.id===view)?.label}</h3></div></div>
     }<div className="sg-scroll sg-instruction-scroll" key={view}>{view==="estrategia" ? <PlanControls value={edited} change={setEdited} hideFormation/> : null}
     {view==="linhas" ? <div className="ft-defense-grid">
      <Options label="Marcação" value={edited.marking} choices={MARKING_LABEL} change={v=>setField("marking",v)}/>
      <Options label="Pressão" value={edited.pressing} choices={PRESSING_LABEL} change={v=>setField("pressing",v)}/>
      <Options label="Linha defensiva" value={edited.defensiveLine} choices={DEFENSIVELINE_LABEL} change={v=>setField("defensiveLine",v)}/>
      <Options label="Largura" value={edited.width} choices={WIDTH_LABEL} change={v=>setField("width",v)}/>
      <Options label="Profundidade" value={edited.depth} choices={DEPTH_LABEL} change={v=>setField("depth",v)}/>
     </div> : null}
     {view==="setpieces"&&<SetPiecesPanel career={career} update={update}/>}
     {view==="individual" ? <IndividualControls players={xi} value={edited} change={setEdited} selected={p?.id??null} onSelect={setSelected}/> : null}</div>
    </section>
   </div>

  </div>
 </section>
 );
}
