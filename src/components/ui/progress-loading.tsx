import {useEffect,useState} from "react";
import {Lightbulb,ArrowUpRight} from "lucide-react";
import {AetherMark} from "./aether-brand";
import "./aether.css";
export type ProgressLoadingProps={title?:string;description?:string;progress?:number;stage?:string;embedded?:boolean};
const tips=["Jogadores descansados recuperam energia entre partidas.","O treino e os minutos em campo ajudam jovens a desenvolver seu potencial.","Confira os contratos antes de negociar reforços.","Uma formação equilibrada facilita o encaixe dos jogadores.","Acompanhe os objetivos da diretoria ao longo da temporada."];
export function ProgressLoading({title="PREPARANDO O JOGO",description="Organizando as informações necessárias.",progress,stage="Inicialização",embedded=false}:ProgressLoadingProps){
 const [tip,setTip]=useState(0);
 const known=typeof progress==="number"&&Number.isFinite(progress),pct=known?Math.round(Math.max(0,Math.min(100,progress!))):undefined;
 useEffect(()=>{const t=setInterval(()=>setTip(i=>(i+1)%tips.length),6500);return()=>clearInterval(t);},[]);
 return <section className={"aether-loading"+(embedded?" aether-loading-embedded":"")} data-aether="loading" role="status" aria-live="polite">
  <div className="aether-loading-art" aria-hidden="true"><div className="aether-load-track"/><div className="aether-load-track"/><div className="aether-load-track"/><AetherMark size={104}/><span>THE WORLD IS YOURS</span></div>
  <div className="aether-load-content"><div className="aether-load-label"><AetherMark size={28}/><b>CLUB CHAMPIONS</b><span>AETHER</span></div><h1>{title}</h1><p>{description}</p>
  <div className="aether-load-readout"><div><small>ETAPA ATUAL</small><b>{stage}</b></div><strong>{known?pct+"%":"—"}<small>{known?"CONCLUÍDO":"EM CURSO"}</small></strong></div>
  <div className="aether-load-progress" role="progressbar" aria-label={stage} aria-valuemin={0} aria-valuemax={100} {...(known?{"aria-valuenow":pct}:{})}><i data-indeterminate={!known} style={known?{width:pct+"%"}:undefined}/></div>
  <aside className="aether-load-tip"><Lightbulb size={21}/><div><small>DA MESA DO AUXILIAR</small><p>{tips[tip]}</p></div><ArrowUpRight size={15}/></aside>
  </div></section>;
}
