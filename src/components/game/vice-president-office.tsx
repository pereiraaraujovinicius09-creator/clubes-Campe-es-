import "@/components/aether/sharingan-auxiliary.css";
import {useMemo,useState} from "react";
import {Briefcase,AlertTriangle,ArrowRight,CheckCircle2,ChevronLeft} from "lucide-react";
import type {CareerV2} from "@/lib/game/career";
import type {MechanicRoute} from "@/lib/game/mechanic-directory";
import {boardAdvice} from "@/lib/game/vice-president";
import {canPreside} from "@/lib/game/professional-career";
import "@/components/ui/elite.css";
export function VicePresidentOffice({career,onOpen,onBack}:{career:CareerV2;onOpen:(r:MechanicRoute)=>void;onBack:()=>void}){
 const notes=useMemo(()=>boardAdvice(career),[career]),[category,setCategory]=useState("Todas"),urgent=notes.filter(n=>n.priority==="urgent").length,categories=["Todas",...new Set(notes.map(n=>n.category))],visible=notes.filter(n=>category==="Todas"||n.category===category);
 return <section className="sg-vice-office" data-sharingan-screen="vice-president" aria-label="Vice-presidente virtual" data-function-screen="vice-president"><header><button onClick={onBack} aria-label="Voltar à central"><ChevronLeft size={19}/></button><Briefcase size={25}/><div><small>ASSESSORIA DA PRESIDÊNCIA</small><h2>Vice-presidente virtual</h2></div><span>{career.date.split("-").reverse().join("/")}</span></header>
 {!canPreside(career)?<div className="sg-vice-empty">Esta assessoria é destinada à presidência do clube.</div>:<><div className="sg-vice-desk"><aside className="sg-vice-summary"><div><small>URGENTES</small><b>{urgent}</b></div><div><small>PENDÊNCIAS</small><b>{notes.length}</b></div><p>Analiso os dados da carreira e aviso sobre decisões importantes. Você mantém o controle.</p><nav aria-label="Filtrar recomendações">{categories.map(s=><button key={s} aria-pressed={category===s} onClick={()=>setCategory(s)}>{s}</button>)}</nav></aside><main aria-label="Recomendações do vice-presidente">{visible.map(n=><article key={n.id} data-priority={n.priority}><header>{n.priority==="urgent"?<AlertTriangle size={17}/>:<Briefcase size={17}/>}<small>{n.category} · {n.priority==="urgent"?"Urgente":"Atenção"}</small></header><h3>{n.title}</h3><p>{n.reason}</p><p>{n.recommendation}</p><button onClick={()=>onOpen(n.route)}>Abrir departamento <ArrowRight size={15}/></button></article>)}{!visible.length&&<div className="sg-vice-empty"><CheckCircle2 size={26}/><b>{notes.length?"Nenhuma pendência neste filtro.":"Nenhuma pendência prioritária detectada."}</b><span>O relatório muda com os dados e a data do jogo.</span></div>}</main></div></>}
 <footer>Assistente de regras do jogo · somente recomendações, sem decisões automáticas.</footer></section>;
}
