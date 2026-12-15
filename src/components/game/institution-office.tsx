import "@/components/aether/sharingan-heritage.css";
import {toast} from "sonner";
import {Button} from "@/components/ui/button";
import {money,type CareerV2} from "@/lib/game/career";
import {institution,seekInvestor,approveInvestor,registerCampaign,runElectionCampaign,submitDefense,hireLawyer,legalReview} from "@/lib/game/institution";
import {canPreside} from "@/lib/game/professional-career";
import {clubClaims} from "@/lib/game/financial-compliance";
export const INSTITUTION_SECTIONS=[["governance","Governança"],["investors","SAF e investidores"],["elections","Eleições"],["legal","Jurídico"]] as const;
export type InstitutionSection=typeof INSTITUTION_SECTIONS[number][0];
export function InstitutionOffice({career:c,update,section="governance"}:{career:CareerV2;update:(n:CareerV2)=>void;section?:InstitutionSection}){
 const s=institution(c),allowed=canPreside(c),act=(r:{career:CareerV2;error?:string})=>r.error?toast.error(r.error):update(r.career),title=INSTITUTION_SECTIONS.find(([id])=>id===section)?.[1]??"Governança";
 return <section className="sg-institution" data-sharingan-screen="institution" data-function-screen={section} aria-label={title}>
 <header className="sg-institution-header"><div><small>ADMINISTRAÇÃO DO CLUBE</small><h2>{title}</h2></div><span>{allowed?"Mandato presidencial":"Consulta"}</span></header>
 <div className="sg-institution-desk">
 {section==="governance"&&<>
 <section className="sg-institution-panel"><h3>Conselho e mandato</h3><div className="sg-institution-metrics"><div><small>MODELO DE GESTÃO</small><b>{s.model==="association"?"Associação":"Gestão investidora"}</b></div><div><small>APOIO INSTITUCIONAL</small><b>{Math.round(s.support)}%</b></div><div><small>FIM DO MANDATO</small><b>{s.termUntil}</b></div><div><small>SITUAÇÃO</small><b>{s.status==="active"?"Ativo":"Conselho interino"}</b></div></div>{s.inquiry&&<p>Apuração: {s.inquiry.reason} · {s.inquiry.stage} · {s.inquiry.hearing}. Consulte o jurídico para acompanhar a defesa.</p>}</section>
 <section className="sg-institution-panel"><h3>Histórico institucional</h3>{s.history.slice(0,8).map((h,i)=><p key={i}>{h.date} · {h.title}</p>)}{!s.history.length&&<p>Nenhum registro institucional.</p>}</section>
 </>}
 {section==="investors"&&<>
 <section className="sg-institution-panel"><h3>Modelo e propostas</h3><p>{s.model==="association"?"Associação (modelo simulado)":"Gestão investidora simulada"}</p>{allowed&&s.model==="association"&&!s.offer&&<div className="sg-institution-actions"><Button variant="outline" onClick={()=>act(seekInvestor(c,"sustainable"))}>Buscar investidor sustentável</Button><Button variant="outline" onClick={()=>act(seekInvestor(c,"aggressive"))}>Buscar investidor ambicioso</Button><Button variant="outline" onClick={()=>act(seekInvestor(c,"financial"))}>Buscar investidor financeiro</Button></div>}{s.offer?<><b>{s.offer.name}</b><p>{money(s.offer.capital)} · participação {s.offer.equity}% · até {s.offer.expires}</p>{allowed&&<div className="sg-institution-actions">{(["debt","football","facilities"] as const).map(x=><Button key={x} variant="outline" onClick={()=>act(approveInvestor(c,x))}>Aprovar · {x==="debt"?"priorizar dívida":x==="football"?"priorizar futebol":"priorizar infraestrutura"}</Button>)}</div>}</>:<p>Nenhuma proposta disponível.</p>}</section>
 <section className="sg-institution-panel"><h3>Aportes e execução</h3>{s.investment?<p>Aportes recebidos: {money(s.investment.paid)}/{money(s.investment.offer.capital)} · {s.investment.status} · próxima data {s.investment.next}</p>:<p>Nenhum aporte em execução.</p>}</section>
 </>}
 {section==="elections"&&<>
 <section className="sg-institution-panel"><h3>Eleição atual</h3>{s.election?<><p>Eleição: {s.election.date} · {s.election.status} · {s.election.votes??"—"}%</p>{allowed&&s.election.status==="open"&&<div className="sg-institution-actions">{(["debt","football","infrastructure"] as const).map(x=><Button key={x} variant="outline" onClick={()=>act(registerCampaign(c,x))}>Registrar chapa · {x==="debt"?"finanças":x==="football"?"futebol":"patrimônio"}</Button>)}</div>}{s.election.opponents?.map(x=><p key={x.id}>{x.name} · {x.platform==="debt"?"Controle financeiro":"Infraestrutura"}</p>)}{s.election.polls?.at(-1)?.shares.map(x=><p key={x.id}>Pesquisa simulada: {x.name} · {x.percent}%</p>)}{allowed&&s.election.candidate&&s.election.status==="open"&&<div className="sg-institution-actions"><Button variant="outline" onClick={()=>act(runElectionCampaign(c,"debate"))}>Participar de debate</Button><Button variant="outline" onClick={()=>act(runElectionCampaign(c,"members"))}>Encontro com associados</Button></div>}{s.election.winner&&<p>Chapa vencedora: {s.election.winner}</p>}</>:<p>Nenhuma eleição em andamento.</p>}</section>
 <section className="sg-institution-panel"><h3>Histórico de eleições</h3>{s.electionHistory?.slice(-3).map(h=><p key={h.date}>Eleição {h.date} · {h.winner} · {h.shares.map(x=>x.name+" "+x.percent+"%").join(" / ")}</p>)}{!s.electionHistory?.length&&<p>Nenhum resultado anterior registrado.</p>}</section>
 </>}
 {section==="legal"&&<>
 <section className="sg-institution-panel"><h3>Escritório jurídico</h3><p>{s.lawyer?s.lawyer.name+" · qualidade "+s.lawyer.quality+" · "+money(s.lawyer.monthly)+"/mês":"Nenhum escritório contratado"}</p>{allowed&&<div className="sg-institution-actions">{[55,75,90].map(q=><Button key={q} variant="outline" onClick={()=>act(hireLawyer(c,q))}>Contratar jurídico {q} · {money(q*2000)}</Button>)}</div>}</section>
 <section className="sg-institution-panel"><h3>Defesas e revisões</h3>{s.inquiry?<><p>Apuração: {s.inquiry.reason} · {s.inquiry.stage} · {s.inquiry.hearing}</p>{s.inquiry.stage==="defense"&&!s.inquiry.defended&&allowed&&<Button onClick={()=>act(submitDefense(c))}>Apresentar defesa</Button>}</>:<p>Nenhuma apuração aberta.</p>}{allowed&&s.lawyer&&clubClaims(c).filter(x=>x.stage==="decision"&&!x.appealOn&&x.remaining>0).map(x=><Button key={x.id} onClick={()=>act(legalReview(c,x.id))}>Solicitar revisão · {x.creditor}</Button>)}</section>
 </>}
 </div><footer>Mandatos, votação, investidores e procedimentos são abstrações fictícias do jogo.</footer></section>;
}
