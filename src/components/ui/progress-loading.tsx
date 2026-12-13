import {useEffect,useState} from "react";
import {Lightbulb,ArrowUpRight} from "lucide-react";
import {AetherMark} from "./aether-brand";
import "@/components/aether/studio.css";
import "@/components/aether/matchday-departments.css";
export type ProgressLoadingProps={title?:string;description?:string;progress?:number;stage?:string;embedded?:boolean};
const tips=["Jogadores descansados recuperam energia entre partidas.","O treino e os minutos em campo ajudam jovens a desenvolver seu potencial.","Confira os contratos antes de negociar reforços.","Uma formação equilibrada facilita o encaixe dos jogadores.","Acompanhe os objetivos da diretoria ao longo da temporada."];
export function ProgressLoading({title="PREPARANDO O JOGO",description="Organizando as informações necessárias.",progress,stage="Inicialização",embedded=false}:ProgressLoadingProps){
 const [tip,setTip]=useState(0);
 const known=typeof progress==="number"&&Number.isFinite(progress),pct=known?Math.round(Math.max(0,Math.min(100,progress!))):undefined;
 useEffect(()=>{const t=setInterval(()=>setTip(i=>(i+1)%tips.length),6500);return()=>clearInterval(t);},[]);
 return <section className={"as-loader md26-loader"+(embedded?" aether-loading-embedded":"")} data-studio="loading" role="status" aria-live="polite">
 <div className="as-loader-brand"><AetherMark size={72}/><strong>MATCHDAY</strong><small>CLUB CHAMPIONS WORLD</small><div className="as-loader-stripes" aria-hidden="true"/></div>
 <div className="as-loader-copy"><small>PREPARANDO SEU UNIVERSO</small><h1>{title}</h1><p>{description}</p><div className="as-loader-readout"><div><small>ETAPA ATUAL</small><b>{stage}</b></div><strong>{known?pct+"%":"—"}<small>{known?"CONCLUÍDO":"EM CURSO"}</small></strong></div><div className="as-loader-progress" role="progressbar" aria-label={stage} aria-valuemin={0} aria-valuemax={100} {...(known?{"aria-valuenow":pct}:{})}><i data-indeterminate={!known} style={known?{width:pct+"%"}:undefined}/></div><aside><Lightbulb size={20}/><span><small>DA MESA DO AUXILIAR</small><p>{tips[tip]}</p></span></aside></div></section>;
}
