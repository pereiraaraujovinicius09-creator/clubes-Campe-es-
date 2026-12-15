import "@/components/aether/sharingan-heritage.css";
import {useState} from "react";
import {ClipboardList,ArrowRight,ArrowLeft,Star,Users,Swords} from "lucide-react";
import {FORMATIONS,FORMATION_STYLE} from "@/lib/game/player-positions";
import type {Player} from "@/lib/game/career";
import {DEFAULT_TACTICS,instructionFor,MENTALITY_LABEL,PRESSING_LABEL,ROLE_LABEL,MARKING_LABEL,BUILDUP_LABEL,WIDTH_LABEL,DEFENSIVELINE_LABEL,DEPTH_LABEL,type TeamTactics,type PlayerInstruction} from "@/lib/game/tactics";
import type {MatchWorld,MatchSide,MatchAthlete} from "@/lib/match-new/model";
import {setMatchTactic,swapMatchSlots,substituteMatch} from "@/lib/match-new/simulation";
import {TacticalEditor} from "./tactical-editor";
import "./match-command.css";
const levels={baixa:"Baixa",media:"Equilibrada",alta:"Alta"} as const;
const roleChoices:Record<Player["pos"],PlayerInstruction["role"][]>={GOL:["Goleiro"],DEF:["Zagueiro","Lateral"],MEI:["Volante","Meia"],ATA:["Ponta","Centroavante"]};
function Choice<K extends string>({label,value,choices,change}:{label:string;value:K;choices:Record<K,string>;change:(v:K)=>void}){return <div className="cc-command-option"><small>{label}</small><div>{(Object.keys(choices) as K[]).map(k=><button type="button" key={k} aria-pressed={value===k} onClick={()=>change(k)}>{choices[k]}</button>)}</div></div>;}
function Select<K extends string>({label,value,choices,change}:{label:string;value:K;choices:Record<K,string>;change:(v:K)=>void}){return <label className="cc-command-select"><small>{label}</small><select aria-label={label} value={value} onChange={e=>change(e.target.value as K)}>{(Object.keys(choices) as K[]).map(k=><option key={k} value={k}>{choices[k]}</option>)}</select></label>;}
export function PlanControls({value,change,hideFormation=false}:{value:TeamTactics;change:(v:TeamTactics)=>void;hideFormation?:boolean}){
 const set=<K extends keyof TeamTactics>(k:K,v:TeamTactics[K])=>change({...value,[k]:v});
 const style=value.counterAttack?"counter":value.possession?"possession":"balanced";
 const cycle=(d:number)=>set("formation",FORMATIONS[(FORMATIONS.indexOf(value.formation)+d+FORMATIONS.length)%FORMATIONS.length]!);
 return <div className="cc-plan-controls">
 {!hideFormation&&<div className="cc-command-option cc-formation-step"><small>Formação</small><div><button onClick={()=>cycle(-1)} aria-label="Formação anterior">‹</button><strong>{value.formation}</strong><button onClick={()=>cycle(1)} aria-label="Próxima formação">›</button></div><span>{FORMATION_STYLE[value.formation]}</span></div>}
 <Choice label="Mentalidade" value={value.mentality} choices={MENTALITY_LABEL} change={v=>set("mentality",v)}/>
 <Choice label="Pressão" value={value.pressing} choices={PRESSING_LABEL} change={v=>set("pressing",v)}/>
 <Choice label="Estilo de jogo" value={style} choices={{balanced:"Equilibrado",possession:"Posse de bola",counter:"Contra-ataque"}} change={v=>change({...value,possession:v==="possession",counterAttack:v==="counter"})}/>
 <Choice label="Saída de bola" value={value.buildUp} choices={BUILDUP_LABEL} change={v=>set("buildUp",v)}/>
 <article className="cc-plan-reading"><small>LEITURA DO PLANO</small><h3>{value.mentality==="ofensiva"?"Mais presença no ataque, maior exposição defensiva.":value.mentality==="defensiva"?"Proteja a defesa e procure espaços para sair.":"Equilíbrio entre criação e proteção."}</h3><p>{value.pressing==="alta"?"Pressão alta disputa a bola cedo, mas exige mais energia.":value.pressing==="baixa"?"Pressão baixa conserva energia e cede iniciativa.":"Pressão média equilibra a disputa por espaços."} {style==="counter"?"Procure acelerar após recuperar a posse.":style==="possession"?"Aproxime os jogadores para circular a bola.":"Alterne a construção conforme o espaço disponível."}</p></article>
 {!hideFormation&&<details className="cc-plan-advanced"><summary>Defesa e linhas</summary><Select label="Marcação" value={value.marking} choices={MARKING_LABEL} change={v=>set("marking",v)}/><Select label="Linha defensiva" value={value.defensiveLine} choices={DEFENSIVELINE_LABEL} change={v=>set("defensiveLine",v)}/><Select label="Largura" value={value.width} choices={WIDTH_LABEL} change={v=>set("width",v)}/><Select label="Profundidade" value={value.depth} choices={DEPTH_LABEL} change={v=>set("depth",v)}/></details>}
 </div>;
}
export function IndividualControls({players,value,change,selected,onSelect}:{players:Player[];value:TeamTactics;change:(v:TeamTactics)=>void;selected?:string|null;onSelect:(id:string)=>void}){
 const p=players.find(x=>x.id===selected)??players[0];if(!p)return <p>Nenhum titular disponível.</p>;
 const ins=instructionFor(p,value),roles=roleChoices[p.pos]??["Meia"];
 const set=<K extends keyof PlayerInstruction>(k:K,v:PlayerInstruction[K])=>change({...value,playerInstructions:{...value.playerInstructions,[p.id]:{...ins,[k]:v}}});
 return <div className="cc-individual"><nav aria-label="Titulares">{players.map(x=><button key={x.id} aria-pressed={x.id===p.id} onClick={()=>onSelect(x.id)}><small>{x.role??x.pos}</small><b>{x.name}</b><span>{x.rating}</span></button>)}</nav><article><h3>{p.name}</h3><label className="cc-command-select"><small>Selecionar titular</small><select aria-label="Selecionar titular" value={p.id} onChange={e=>onSelect(e.target.value)}>{players.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
 <Select label="Função" value={roles.includes(ins.role)?ins.role:roles[0]!} choices={Object.fromEntries(roles.map(r=>[r,ROLE_LABEL[r]])) as Record<PlayerInstruction["role"],string>} change={v=>set("role",v)}/>
 <Select label="Subida ao ataque" value={ins.attackSupport} choices={levels} change={v=>set("attackSupport",v)}/>
 <Select label="Cobertura defensiva" value={ins.defensiveCover} choices={levels} change={v=>set("defensiveCover",v)}/>
 <Select label="Marcação" value={ins.marking} choices={MARKING_LABEL} change={v=>set("marking",v)}/>
 <Select label="Finalização" value={ins.shootFrequency} choices={levels} change={v=>set("shootFrequency",v)}/>
 <Select label="Pressão individual" value={ins.pressing} choices={levels} change={v=>set("pressing",v)}/>
 <p>{ins.attackSupport==="alta"?"Avanço alto oferece opções de ataque, mas deixa espaços na recomposição.":ins.attackSupport==="baixa"?"Avanço baixo ajuda a proteger a posição.":"Avanço equilibrado mantém a função natural do atleta."}</p></article></div>;
}
export {halfTimePending} from "@/lib/match-new/live-session";
import {halfTimePending} from "@/lib/match-new/live-session";
const opponent=(side:MatchSide):MatchSide=>side==="home"?"away":"home";
export function halfAnalysis(w:MatchWorld,side:MatchSide){
 const rival=opponent(side),my=w.stats[side],their=w.stats[rival],total=my.possession+their.possession,poss=total?Math.round(my.possession/total*100):50;
 const lines:string[]=[];
 if(their.shots>my.shots+2)lines.push(`O adversário finalizou ${their.shots} vezes contra ${my.shots}. Reforce a cobertura e reveja a altura da linha defensiva.`);
 else if(my.shots>their.shots+2)lines.push(`Criamos ${my.shots} finalizações. Mantenha as opções de passe e trabalhe a qualidade das chances.`);
 else lines.push("A disputa por finalizações está equilibrada. Preserve a organização e procure espaços.");
 if(my.passes>=5&&my.completedPasses/my.passes<.65)lines.push(`Acertamos apenas ${Math.round(my.completedPasses/my.passes*100)}% dos passes. Aproxime os meias e priorize a saída curta.`);
 if(poss<40)lines.push(`Nossa posse foi de ${poss}%. Podemos oferecer mais linhas de passe e controlar o ritmo.`);
 const tired=w.clubs[side].starters.filter(p=>!p.red&&(p.energy<65||p.injured));
 if(tired.length)lines.push(`${tired.map(p=>p.name).slice(0,3).join(", ")} ${tired.length===1?"precisa":"precisam"} de atenção física. Avalie o banco.`);
 if(w.score[side]<w.score[rival])lines.push("Estamos atrás no placar. Busque mais presença ofensiva sem abandonar a proteção defensiva.");
 else if(w.score[side]>w.score[rival])lines.push("Estamos na frente. Evite ceder espaços em busca de outro gol.");
 return lines;
}
const player=(p:MatchAthlete):Player=>({id:p.id,name:p.name,pos:p.role,role:p.naturalRole,secondaryRoles:p.secondaryRoles,positionUnknown:p.positionUnknown,rating:p.rating,age:25,value:0,wage:0,clubId:"live",energy:p.energy,injured:p.injured});
const fromClub=(w:MatchWorld,side:MatchSide):TeamTactics=>({...DEFAULT_TACTICS,...w.clubs[side].tactics,formation:w.clubs[side].formation,mentality:w.clubs[side].mentality,pressing:w.clubs[side].pressing===2?"alta":w.clubs[side].pressing===0?"baixa":"media"});
type View="advice"|"stats"|"ratings"|"lineup"|"plan"|"individual";
export function MatchCommand({world,side,initialView,update,onClose,onContinue}:{world:MatchWorld;side:MatchSide;initialView:View;update:(fn:(w:MatchWorld)=>MatchWorld)=>void;onClose:()=>void;onContinue:()=>void}){
 const [view,setView]=useState<View>(initialView),[draft,setDraft]=useState(()=>fromClub(world,side)),[selected,setSelected]=useState<string|null>(null);
 const club=world.clubs[side],interval=halfTimePending(world),players=club.starters.map(player),bench=club.bench.filter(p=>!club.replacedIds?.includes(p.id)).map(player);
 const rated=[...club.starters,...club.bench.filter(p=>club.replacedIds?.includes(p.id))].filter(p=>(world.playingTicks?.[p.id]??0)>0||club.starters.includes(p)).sort((a,b)=>b.ratingMatch-a.ratingMatch);
 const best=rated[0],worst=rated.at(-1),total=world.stats.home.possession+world.stats.away.possession,poss=total?Math.round(world.stats.home.possession/total*100):50;
 const open=(v:View)=>{setDraft(fromClub(world,side));setView(v);};
 const apply=()=>{update(w=>setMatchTactic(w,side,{...(w.clubs[side].formation!==draft.formation?{formation:draft.formation}:{}),mentality:draft.mentality,pressing:draft.pressing==="alta"?2:draft.pressing==="baixa"?0:1,tactics:structuredClone(draft)}));setView("lineup");};
 const back=()=>interval?setView("stats"):onClose();
 const stats=[["Posse de bola",poss,100-poss,"%"],["Finalizações",world.stats.home.shots,world.stats.away.shots,""],["Chutes no gol",world.stats.home.target,world.stats.away.target,""],["Passes certos",world.stats.home.completedPasses,world.stats.away.completedPasses,""],["xG",world.stats.home.xg,world.stats.away.xg,""]] as const;
 return <div className="cc-command-overlay" role="dialog" aria-modal="true" aria-label={interval?"Intervalo":"Central de comando"}><section className="cc-command-shell sg-interval" data-sharingan-screen={interval?"halftime":"match-command"}>
 <header className="cc-command-heading"><ClipboardList size={24}/><div><small>CLUB CHAMPIONS · {interval?"INTERVALO":"CENTRAL DE COMANDO"}</small><h2>{world.clubs.home.name} <span>{world.score.home} × {world.score.away}</span> {world.clubs.away.name}</h2></div><b>{world.minute}′</b></header>
 <main className="cc-command-body sg-interval-body" data-command-view={view}>
 {view==="advice"&&<div className="sg-interval-brief"><aside className="sg-interval-ticket"><small>INTERVALO / PAINEL TÉCNICO</small><strong>{world.score.home} : {world.score.away}</strong><span>{world.clubs.home.short} · {world.clubs.away.short}</span><b>{world.minute}′</b><p>Leitura do jogo, estatísticas e avaliação do elenco.</p></aside><article className="cc-assistant"><small>01 / 03 · LEITURA DO JOGO</small><h2>A palavra do auxiliar</h2>{halfAnalysis(world,side).map((line,i)=><p key={i}>{line}</p>)}<small>Auxiliar técnico · análise dos dados desta partida</small></article></div>}
 {view==="stats"&&<><div className="cc-command-heading"><h3>Primeiro tempo</h3><small>02 / 03</small></div><div className="cc-stat-board"><header><b>{world.clubs.home.name}</b><b>{world.clubs.away.name}</b></header>{stats.map(([label,h,a,suffix])=><div className="cc-stat-compare" key={label}><strong>{label==="xG"?h.toFixed(2):h}{suffix}</strong><i><b style={{width:(h+a?h/(h+a)*100:0)+"%"}}/></i><span>{label}</span><i><b style={{width:(h+a?a/(h+a)*100:0)+"%"}}/></i><strong>{label==="xG"?a.toFixed(2):a}{suffix}</strong></div>)}</div><div className="cc-match-highlights">{[["Melhor nota provisória",best],["Menor nota provisória",worst]].map(([label,p])=>{const athlete=p as MatchAthlete|undefined;return <article key={String(label)}><small>{String(label)}</small><b>{athlete?.name??"Sem avaliação"}</b><strong>{athlete?.ratingMatch.toFixed(1)??"—"}</strong>{athlete&&<span>{athlete.goals} gols · {athlete.assists} assistências</span>}</article>;})}</div><p>{world.goals.length?world.goals.map(g=>g.minute+"′ "+g.player).join(" · "):"Sem gols no primeiro tempo."}</p></>}
 {view==="ratings"&&<><h3>Jogadores e notas · 03 / 03</h3><div className="cc-command-ratings">{rated.map(p=><div key={p.id}><b>{p.name}</b><span>{p.naturalRole??p.role}</span><span>{Math.round(p.energy)}% energia</span><strong>{p.ratingMatch.toFixed(1)}</strong></div>)}</div></>}
 {view==="lineup"&&<><div className="cc-command-heading"><h3>Escalação nesta partida</h3><span>{club.substitutions}/5 substituições</span></div><div className="cc-command-lineup"><TacticalEditor title={club.formation+" · "+club.name} formation={club.formation} players={players} bench={club.substitutions>0?bench:[]} positions={club.anchors} onSwap={(a,b)=>update(w=>swapMatchSlots(w,side,a,b))} onSubstitute={(a,b)=>update(w=>substituteMatch(w,side,a,b))}/></div><small>Alterações válidas nesta partida.</small></>}
 {view==="plan"&&<><h3>Seu plano de jogo</h3><PlanControls value={draft} change={setDraft}/></>}
 {view==="individual"&&<><h3>Funções individuais</h3><IndividualControls players={players} value={draft} change={setDraft} selected={selected} onSelect={setSelected}/></>}
 </main><footer className="cc-command-actions">
 {view==="advice"?<button className="cc-command-primary" onClick={()=>setView("stats")}>Próximo <ArrowRight size={16}/></button>:view==="stats"?<><button onClick={()=>setView("advice")}><ArrowLeft size={16}/> Relatório</button><button onClick={()=>setView("ratings")}>Jogadores e notas</button><button onClick={()=>open("lineup")}>Ajustar time</button><button className="cc-command-primary" onClick={onContinue}>Continuar partida</button></>:view==="ratings"?<><button onClick={()=>setView("stats")}>Voltar às estatísticas</button><button onClick={()=>open("lineup")}>Ajustar time</button><button className="cc-command-primary" onClick={onContinue}>Continuar partida</button></>:view==="lineup"?<><button onClick={()=>open("plan")}><Swords size={16}/> Táticas</button><button onClick={()=>open("individual")}><Users size={16}/> Funções</button><button className="cc-command-primary" onClick={back}>{interval?"Voltar ao intervalo":"Voltar à partida"}</button></>:<><button onClick={()=>setView("lineup")}>Cancelar</button><button className="cc-command-primary" onClick={apply}>{view==="plan"?"Aplicar plano de jogo":"Aplicar funções"}</button></>}
 </footer></section></div>;
}
