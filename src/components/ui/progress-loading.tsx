import {useEffect,useState} from "react";
import {Lightbulb,ArrowUpRight} from "lucide-react";
import {AetherMark} from "./aether-brand";
import "@/components/aether/sharingan-access.css";
export type ProgressLoadingProps={title?:string;description?:string;progress?:number;stage?:string;embedded?:boolean};
const tips=["Jogadores descansados recuperam energia entre partidas.","O desempenho nas partidas influencia a evolução dos jogadores.","Confira os contratos antes de negociar reforços.","Uma formação equilibrada facilita o encaixe dos jogadores.","Acompanhe os objetivos da diretoria ao longo da temporada."];
export function ProgressLoading({title="PREPARANDO O JOGO",description="Organizando as informações necessárias.",progress,stage="Inicialização",embedded=false}:ProgressLoadingProps){
 const [tip,setTip]=useState(0);
 const known=typeof progress==="number"&&Number.isFinite(progress),pct=known?Math.round(Math.max(0,Math.min(100,progress!))):undefined;
 useEffect(()=>{const t=setInterval(()=>setTip(i=>(i+1)%tips.length),6500);return()=>clearInterval(t);},[]);
 return <section className={"sg-loading"+(embedded?" sg-loading-embedded elite-loader-embedded":"")} data-elite="loading" data-studio="loading" role="status" aria-live="polite">
 <header><AetherMark size={27}/><b>CLUB CHAMPIONS</b><small>BLUE ECLIPSE</small></header><div className="sg-loading-center"><div className="sg-loading-number"><strong>{known?pct+"%":"—"}</strong><small>{known?"CONCLUÍDO":"EM CURSO"}</small></div><div className="sg-loading-message"><small>ETAPA ATUAL / {stage}</small><h1>{title}</h1><p>{description}</p><div className="sg-loading-track" role="progressbar" aria-label={stage} aria-valuemin={0} aria-valuemax={100} {...(known?{"aria-valuenow":pct}:{})}><i data-indeterminate={!known} style={known?{width:pct+"%"}:undefined}/></div></div></div><aside><Lightbulb size={18}/><div><small>DA MESA DO AUXILIAR</small><p>{tips[tip]}</p></div></aside></section>;
}
