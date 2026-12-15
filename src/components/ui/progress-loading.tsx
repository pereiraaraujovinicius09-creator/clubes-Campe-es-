import {useEffect,useState} from "react";
import {Lightbulb,ArrowUpRight} from "lucide-react";
import {AetherMark} from "./aether-brand";
import "./elite.css";
export type ProgressLoadingProps={title?:string;description?:string;progress?:number;stage?:string;embedded?:boolean};
const tips=["Jogadores descansados recuperam energia entre partidas.","O desempenho nas partidas influencia a evolução dos jogadores.","Confira os contratos antes de negociar reforços.","Uma formação equilibrada facilita o encaixe dos jogadores.","Acompanhe os objetivos da diretoria ao longo da temporada."];
export function ProgressLoading({title="PREPARANDO O JOGO",description="Organizando as informações necessárias.",progress,stage="Inicialização",embedded=false}:ProgressLoadingProps){
 const [tip,setTip]=useState(0);
 const known=typeof progress==="number"&&Number.isFinite(progress),pct=known?Math.round(Math.max(0,Math.min(100,progress!))):undefined;
 useEffect(()=>{const t=setInterval(()=>setTip(i=>(i+1)%tips.length),6500);return()=>clearInterval(t);},[]);
 return <section className={"elite-loader"+(embedded?" elite-loader-embedded":"")} data-elite="loading" data-studio="loading" role="status" aria-live="polite">
 <div className="elite-loader-brand"><AetherMark size={72}/><strong>CLUB CHAMPIONS</strong><small className="sharingan-signature">SHARINGAN</small><div className="elite-loader-stripes" aria-hidden="true"/></div>
 <div className="elite-loader-copy"><small>PREPARANDO SEU UNIVERSO</small><h1>{title}</h1><p>{description}</p><div className="elite-loader-readout"><div><small>ETAPA ATUAL</small><b>{stage}</b></div><strong>{known?pct+"%":"—"}<small>{known?"CONCLUÍDO":"EM CURSO"}</small></strong></div><div className="elite-loader-progress" role="progressbar" aria-label={stage} aria-valuemin={0} aria-valuemax={100} {...(known?{"aria-valuenow":pct}:{})}><i data-indeterminate={!known} style={known?{width:pct+"%"}:undefined}/></div><aside><Lightbulb size={20}/><span><small>DA MESA DO AUXILIAR</small><p>{tips[tip]}</p></span></aside></div></section>;
}
