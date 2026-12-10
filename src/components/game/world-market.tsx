import { promptValue } from '@/lib/platform-services';
import { useRef, useState } from 'react';
import { ArrowLeftRight, Search, X, Send, Check, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CLUBS } from '@/lib/game/clubs';
import { money, type CareerV2, type Player, type Pos } from '@/lib/game/career';
import { ovrTier } from '@/lib/game/ovr-tier';
import { acceptNegotiation, askingFee, negotiationPlayer, counterIncomingOffer, importWorldSquad, marketClubName, proposeDeal, renewContract, transferPlayer, type DealTerms, type WorldClub } from '@/lib/game/transfers';

const statusName = { pending: 'Aguardando o clube', counter: 'Contraproposta', accepted: 'Clube aceitou', rejected: 'Recusada / vencida', completed: 'Concluída' };
export function WorldMarket({ career, update }: { career: CareerV2; update: (c: CareerV2) => void }) {
  const [view, setView] = useState<'players' | 'deals' | 'contracts' | 'history'>('players');
  const [search, setSearch] = useState('');
  const [clubs, setClubs] = useState<Omit<WorldClub, 'id' | 'fetchedAt'>[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [clubFilter, setClubFilter] = useState('all');
  const [pos, setPos] = useState<Pos | 'all'>('all');
  const [name, setName] = useState('');
  const [sortBy, setSortBy] = useState<'ovr' | 'value' | 'age' | 'wage'>('ovr');
  const [minOvr, setMinOvr] = useState(0);
  const [selected, setSelected] = useState<Player | null>(null);
  const [terms, setTerms] = useState<DealTerms>({ kind: 'buy', fee: 0, wage: 0, months: 24, signingBonus: 0, performanceBonus: 0 });
  const [buyer, setBuyer] = useState('');
  const current = useRef(career); current.current = career;
  const choose = (p: Player) => { setSelected(p); setTerms({ kind: 'buy', fee: p.clubId === career.clubId ? Math.round(p.value * 0.8) : askingFee(career, p), wage: p.wage, months: 24, signingBonus: 0, performanceBonus: 0 }); setBuyer(CLUBS.find(x => x.id !== career.clubId)?.id ?? ''); };
  const act = (result: { career: CareerV2; error?: string }, message: string) => {
    if (result.error) { toast.error(result.error); return; }
    update(result.career); toast.success(message); setSelected(null);
  };
  const findClubs = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setClubs([]);
    try {
      const res = await fetch(`/api/football/market?search=${encodeURIComponent(search.trim())}`, { signal: AbortSignal.timeout(20000) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Consulta indisponível.');
      setClubs(data.clubs ?? []);
      if (!data.clubs?.length) setError('Nenhum clube disponível nesta busca.');
      else if (data.stale) setError('Dados anteriores preservados; atualização indisponível.');
    } catch (e) { setError('Não foi possível carregar os dados de futebol. Tente novamente mais tarde.'); }
    finally { setBusy(false); }
  };
  const loadSquad = async (club: Omit<WorldClub, 'id' | 'fetchedAt'>) => {
    setBusy(true); setError('');
    try {
      const res = await fetch(`/api/football/squad?teamId=${club.apiId}`, { signal: AbortSignal.timeout(20000) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? 'Elenco indisponível.');
      if (!data.players?.length || !data.team) throw new Error('Elenco indisponível para este clube.');
      const next = importWorldSquad(current.current, { ...club, name: data.team, fetchedAt: data.verifiedAt }, data.players);
      update(next);
      const id = CLUBS.find(x => x.apiId === club.apiId)?.id ?? `world-${club.apiId}`;
      setClubFilter(id); setClubs([]);
      if (id === current.current.clubId) setError('Seu elenco atual foi preservado. Veja os contratos do seu clube.');
      else if (data.stale) setError('Elenco salvo: atualização indisponível no momento.');
    } catch (e) { setError('Não foi possível carregar os dados de futebol. Tente novamente mais tarde.'); }
    finally { setBusy(false); }
  };
  const allClubs = [...CLUBS.map(x => ({ id: x.id, name: x.name })), ...(career.worldClubs ?? []).filter(x => !CLUBS.some(y => y.id === x.id))];
  const players = career.market.filter(p => (clubFilter === 'all' || p.clubId === clubFilter) && (pos === 'all' || p.pos === pos) && p.name.toLocaleLowerCase().includes(name.toLocaleLowerCase()));
  const sortedPlayers = [...players].filter(p => p.rating >= minOvr).sort((a, b) => sortBy === 'age' ? a.age - b.age : sortBy === 'value' ? b.value - a.value : sortBy === 'wage' ? b.wage - a.wage : b.rating - a.rating || b.value - a.value).slice(0, 200);
  const owned = selected?.clubId === career.clubId;
  const pending = (career.negotiations?.filter(x => ['pending', 'counter', 'accepted'].includes(x.status)).length ?? 0) + career.offers.length;
  const exactMoney = (value: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 }).format(value);
  const formatMoneyInput = (value: number) => new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 0 }).format(Math.max(0, Math.trunc(value || 0)));
  const parseMoneyInput = (value: string) => Number(value.replace(/\D/g, "")) || 0;
  const acceptedDeal = career.negotiations?.find(d => d.playerId === selected?.id && ['accepted', 'counter'].includes(d.status));
  return <div className="g-stack g-transfer-market">
    <header className="tm-hero"><div><span className="tm-kicker">CENTRAL DE NEGOCIAÇÕES</span><h2>Mercado de <em>transferências</em></h2><p>Encontre reforços, negocie contratos e construa um elenco campeão.</p><div className="tm-hero-actions"><button type="button" onClick={() => setView("players")}>＋ Buscar jogadores</button><button type="button" onClick={() => setView("deals")}>↗ Minhas propostas <b>{pending}</b></button></div></div><div className="tm-window-mark"><span>JANELA</span><b>01</b><small>TRANSFERÊNCIAS</small></div><div className="tm-hero-foot">SCOUTING GLOBAL <i>•</i> NEGOCIAÇÕES SIMULADAS</div></header><div className="tm-stats"><article><span>JOGADORES NO MERCADO</span><b>{career.market.length}</b><small>Atletas disponíveis na base</small></article><article><span>ORÇAMENTO DO CLUBE</span><b>{money(career.balance)}</b><small>Saldo disponível para negócios</small></article><article><span>PROPOSTAS ATIVAS</span><b>{pending}</b><small>Negociações em andamento</small></article></div>
    <div className="g-seg g-market-tabs" role="tablist" aria-label="Mercado mundial">
      {([['players', 'Jogadores'], ['deals', `Propostas${pending ? ` (${pending})` : ''}`], ['contracts', 'Contratos'], ['history', 'Histórico']] as const).map(([v, label]) => <Button key={v} role="tab" aria-selected={view === v} variant={view === v ? 'default' : 'outline'} onClick={() => setView(v)}>{label}</Button>)}
    </div>
    {view === 'players' && <>
      <form onSubmit={findClubs} className="g-market-search grid gap-2">
        <label htmlFor="world-club" className="text-sm font-bold">Buscar clube</label>
        <div className="flex gap-2"><Input id="world-club" value={search} onChange={e => setSearch(e.target.value)} minLength={3} maxLength={60} placeholder="Ex.: Barcelona, Arsenal, Santos" required /><Button size="icon" type="submit" disabled={busy} title="Buscar clube" aria-label="Buscar clube">{busy ? <RefreshCw className="animate-spin" /> : <Search />}</Button></div>
        <p className="g-mini">Elencos de referência; podem diferir da temporada da carreira.</p>
        {error && <p role="status" className="text-sm text-muted-foreground">{error}</p>}
      </form>
      {clubs.length > 0 && <ul className="grid gap-2">{clubs.map(club => <li key={club.apiId}><Button className="h-auto w-full justify-between whitespace-normal py-3 text-left" variant="outline" disabled={busy} onClick={() => void loadSquad(club)}><span>{club.name}<small className="block text-muted-foreground">{club.country ?? 'País não informado'}</small></span><ArrowLeftRight className="shrink-0" /></Button></li>)}</ul>}
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="grid gap-1 text-sm">Clube<select aria-label="Filtrar clube" className="rounded-md border border-input bg-background p-2 text-foreground" value={clubFilter} onChange={e => setClubFilter(e.target.value)}><option value="all">Todos os clubes</option><option value="livre">Sem clube (simulação)</option>{allClubs.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>
        <label className="grid gap-1 text-sm">Nome<Input aria-label="Filtrar jogador" placeholder="Nome do jogador" value={name} onChange={e => setName(e.target.value)} /></label>
      </div>
      <div className="flex flex-wrap gap-2">{(['all', 'GOL', 'DEF', 'MEI', 'ATA'] as const).map(x => <Button size="sm" variant={pos === x ? 'default' : 'outline'} key={x} onClick={() => setPos(x)}>{x === 'all' ? 'Todos' : x}</Button>)}</div>
      <p className="g-mini">{sortedPlayers.length} jogadores · Caixa {money(career.balance)}</p>
      <div className="fcm-filters"><label>OVR mínimo<select aria-label="OVR mínimo" value={minOvr} onChange={e => setMinOvr(Number(e.target.value))}>{[0, 65, 70, 75, 80, 85].map(v => <option key={v} value={v}>{v === 0 ? 'Todos' : `${v}+`}</option>)}</select></label><label>Ordenar por<select aria-label="Ordenar jogadores" value={sortBy} onChange={e => setSortBy(e.target.value as typeof sortBy)}><option value="ovr">OVR</option><option value="age">Idade</option><option value="value">Valor</option><option value="wage">Salário</option></select></label></div>
      <div className="fcm-table g-market-table" role="region" aria-label="Lista de transferências">
        <div className="fcm-head"><Button variant="ghost" className={`fcm-sort ${sortBy === 'ovr' ? 'on' : ''}`} onClick={() => setSortBy('ovr')} aria-label="Ordenar por OVR">OVR</Button><span>POS</span><span>Jogador</span>{([['age', 'Idade'], ['value', 'Valor'], ['wage', 'Salário']] as const).map(([k, label]) => <Button key={k} variant="ghost" className={`fcm-sort ${sortBy === k ? 'on' : ''}`} onClick={() => setSortBy(k)} aria-label={`Ordenar por ${label}`}>{label}{sortBy === k ? ' ▾' : ''}</Button>)}</div>
        {sortedPlayers.map(p => <Button key={p.id} variant="ghost" className="fcm-row" onClick={() => choose(p)}>
          <span className={`fcm-ovr fcm-${ovrTier(p.rating)}`}>{p.rating}</span>
          <span className={`g-pos-tag g-pos-${p.pos}`}>{p.pos}</span>
          <span className="fcm-name"><b>{p.name}</b><small>{marketClubName(career, p.clubId)}{p.contractUntil ? ` · até ${p.contractUntil.slice(0, 7)}` : ''}</small></span>
          <span className="fcm-num">{p.ageUnknown ? '—' : p.age}</span>
          <span className="fcm-num fcm-value">{p.value ? money(p.value) : 'Livre'}</span>
          <span className="fcm-num fcm-wage">{money(p.wage)}</span>
        </Button>)}
      </div>
      {!sortedPlayers.length && <p className="g-mini">Nenhum jogador nesta seleção. Busque um clube para consultar seu elenco.</p>}
      {!!career.worldClubs?.length && <p className="g-mini">Consultas: {career.worldClubs.map(x => `${x.name} (${x.fetchedAt?.slice(0, 10) ?? 'data indisponível'})`).join(' · ')}</p>}
    </>}
    {view === 'deals' && <>
      <h3 className="g-h">PROPOSTAS RECEBIDAS</h3>
      {!career.offers.length && <p className="g-mini">Nenhuma proposta recebida.</p>}
      {career.offers.map(o => { const p = career.squad.find(x => x.id === o.playerId); const historic = career.transferHistory?.find(x => x.playerId === o.playerId); return <article key={o.id} className="border-b border-border py-3"><b>{p?.name ?? historic?.player ?? "Jogador da proposta"}</b><p className="g-mini">{marketClubName(career, o.fromClub)} · {exactMoney(o.fee)} · Até {o.expires}</p>{p ? <div className="flex gap-2"><Button size="sm" disabled={o.expires < career.date} onClick={() => act(transferPlayer(career, p.id, career.clubId, o.fromClub, { kind: 'buy', fee: o.fee, wage: p.wage, months: 24 }), 'Venda concluída')}>Aceitar</Button><Button size="sm" variant="outline" disabled={o.countered||o.expires<career.date} onClick={async()=>{const value=await promptValue("Novo valor da venda (R$)",String(Math.round(o.fee*1.1)));if(value===null)return;const result=counterIncomingOffer(career,o.id,parseMoneyInput(value));if(result.error)toast.error(result.error);else{update(result.career);toast.info(result.career.offers.some(x=>x.id===o.id)?"Contraproposta aceita. Confirme a venda.":"O clube recusou a contraproposta.");}}}>Contraproposta</Button><Button size="sm" variant="outline" onClick={() => update({ ...career, offers: career.offers.filter(x => x.id !== o.id) })}>Recusar</Button></div> : <div className="flex gap-2"><span className="g-mini">Jogador não localizado no elenco; proposta preservada.</span><Button size="sm" variant="outline" onClick={() => update({ ...career, offers: career.offers.filter(x => x.id !== o.id) })}>Arquivar</Button></div>}</article>; })}
      <h3 className="g-h">NEGOCIAÇÕES ENVIADAS</h3>
      {!career.negotiations?.length && <p className="g-mini">Nenhuma negociação enviada.</p>}
      {career.negotiations?.map(d => <article key={d.id} className="border-b border-border py-3"><b>{negotiationPlayer(career,d)?.name ?? d.playerSnapshot?.name ?? career.transferHistory?.find(x => x.playerId === d.playerId)?.player ?? d.playerId}</b><p className="g-mini">{statusName[d.status]} · {d.kind === 'loan' ? 'Empréstimo' : 'Compra'} · {exactMoney(d.fee)} · {exactMoney(d.wage)}/mês · {d.months} meses · Até {d.expires}</p>{['accepted', 'counter'].includes(d.status) && <Button size="sm" onClick={() => { const p = negotiationPlayer(career,d); if (!p) { toast.error('Jogador não está mais disponível no mercado.'); return; } setSelected(p); setTerms({ ...d, signingBonus: d.signingBonus ?? 0, performanceBonus: d.performanceBonus ?? 0 }); }}><Check /> Negociar contrato</Button>}{['pending', 'counter', 'accepted'].includes(d.status) && <Button className="ml-2" size="sm" variant="outline" onClick={() => update({ ...career, negotiations: (career.negotiations ?? []).map(x => x.id === d.id ? { ...x, status: 'rejected' } : x) })}>Cancelar</Button>}</article>)}
    </>}
    {view === 'contracts' && <>
      <p className="g-mini">Folha mensal simulada: {money(career.squad.reduce((sum, p) => sum + p.wage, 0))}. Empréstimos: salário integral pago pelo clube que recebe. Retorno automático; vaga reservada no clube dono. Elenco mínimo: 16 — renovação de segurança automática no limite.</p>
      {career.squad.map(p => <article key={p.id} className="flex items-center justify-between gap-2 border-b border-border py-3"><div className="min-w-0"><b>{p.name}</b><p className="g-mini">{money(p.wage)}/mês · Até {p.contractUntil ?? 'Renovação pendente'}{career.loans?.some(x => x.playerId === p.id) ? ' · Emprestado' : ''}</p></div><Button size="sm" variant="outline" onClick={() => choose(p)}>Negociar</Button></article>)}
      {career.loans?.map(l => <p key={l.playerId} className="g-mini">{career.squad.find(x => x.id === l.playerId)?.name ?? career.transferHistory?.find(x => x.playerId === l.playerId)?.player ?? l.playerId}: {marketClubName(career, l.owner)} → {marketClubName(career, l.borrower)} · retorno {l.until}</p>)}
    </>}
    {view === 'history' && <>
      <p className="g-mini">Negócios desta carreira — não são transferências oficiais.</p>
      {!career.transferHistory?.length && <p className="g-mini">Nenhum negócio registrado nesta versão; notícias antigas foram preservadas.</p>}
      {career.transferHistory?.map(t => <article key={t.id} className="border-b border-border py-3"><b>{t.player}</b><p className="g-mini">{t.date} · {t.kind === 'loan' ? 'Empréstimo' : t.kind === 'return' ? 'Retorno' : t.kind === 'renew' ? 'Renovação' : t.kind === 'release' ? 'Fim de contrato' : 'Compra/venda'}{t.ai ? ' · Clubes IA' : ''}<br />{marketClubName(career, t.from)} → {marketClubName(career, t.to)} · {money(t.fee)} · {money(t.wage)}/mês{t.until ? ` · Até ${t.until}` : ''}</p></article>)}
    </>}
    {selected && <div className="g-sheet-bg" onClick={() => setSelected(null)}><div className="g-sheet max-h-[90dvh] overflow-y-auto" role="dialog" aria-modal="true" aria-label={`Negociar ${selected.name}`} onClick={e => e.stopPropagation()}>
      <Button variant="ghost" size="icon" className="absolute right-2 top-2" aria-label="Fechar negociação" onClick={() => setSelected(null)}><X /></Button>
      <h3 className="g-title pr-10 break-words">{selected.name}</h3><p className="g-mini">{marketClubName(career, selected.clubId)} · {selected.real ? 'Jogador real' : 'Jogador fictício'}<br />Valores e vínculo abaixo são simulados.</p>
      <div className="flex gap-2"><Button variant={terms.kind === 'buy' ? 'default' : 'outline'} onClick={() => setTerms(t => ({ ...t, kind: 'buy', fee: owned ? Math.round(selected.value * 0.8) : askingFee(career, selected), months: 24 }))}>{owned ? 'Venda' : 'Compra'}</Button><Button variant={terms.kind === 'loan' ? 'default' : 'outline'} disabled={selected.clubId === 'livre'} onClick={() => setTerms(t => ({ ...t, kind: 'loan', fee: owned ? Math.round(selected.value * 0.12) : askingFee(career, selected, 'loan'), months: 6 }))}>Empréstimo</Button></div>
      {owned && <label className="grid gap-1 text-sm">Clube comprador<select aria-label="Clube comprador" className="rounded-md border border-input bg-background p-2 text-foreground" value={buyer} onChange={e => setBuyer(e.target.value)}>{allClubs.filter(x => x.id !== career.clubId).map(x => <option value={x.id} key={x.id}>{x.name}</option>)}</select></label>}
      <label className="grid gap-1 text-sm">{terms.kind === 'loan' ? 'Taxa de empréstimo (R$)' : 'Proposta ao clube (R$)'}<Input aria-label="Valor da proposta" type="text" inputMode="numeric" value={formatMoneyInput(terms.fee)} onChange={e => setTerms(t => ({ ...t, fee: parseMoneyInput(e.target.value) }))} /></label>
      <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-sm">Salário mensal (R$)<Input aria-label="Salário mensal" type="text" inputMode="numeric" value={formatMoneyInput(terms.wage)} onChange={e => setTerms(t => ({ ...t, wage: parseMoneyInput(e.target.value) }))} /></label><label className="grid gap-1 text-sm">Duração (meses)<Input aria-label="Duração do contrato" type="number" min={1} max={terms.kind === 'loan' ? 12 : 60} value={terms.months} onChange={e => setTerms(t => ({ ...t, months: Number(e.target.value) }))} /></label></div>
      {!owned && <div className="grid grid-cols-2 gap-2"><label className="grid gap-1 text-sm">Luvas (R$)<Input aria-label="Luvas" type="text" inputMode="numeric" value={formatMoneyInput(terms.signingBonus ?? 0)} onChange={e => setTerms(t => ({ ...t, signingBonus: parseMoneyInput(e.target.value) }))} /></label><label className="grid gap-1 text-sm">Bônus opcional (R$)<Input aria-label="Bônus opcional" type="text" inputMode="numeric" value={formatMoneyInput(terms.performanceBonus ?? 0)} onChange={e => setTerms(t => ({ ...t, performanceBonus: parseMoneyInput(e.target.value) }))} /></label></div>}
      {!owned && <aside className="cc-finance-advisor rounded-lg border border-border p-3"><div className="flex items-center justify-between gap-2"><b>ASSISTENTE FINANCEIRO</b><span>{terms.fee + (terms.signingBonus ?? 0) > career.balance * .5 ? 'RISCO ALTO' : terms.wage > selected.wage * 1.35 ? 'ATENÇÃO' : 'ANÁLISE FAVORÁVEL'}</span></div><p className="g-mini">{terms.wage < selected.wage ? 'Salário abaixo do vínculo atual: a chance de aceitação é baixa. Considere igualar ou superar o salário atual.' : terms.wage > selected.wage * 1.35 ? 'O salário está mais de 35% acima do atual e pode desequilibrar a folha. Tente negociar uma quantia mais próxima do vínculo vigente.' : 'Salário em uma faixa coerente com o vínculo atual do atleta.'} {terms.fee + (terms.signingBonus ?? 0) > career.balance * .5 ? 'Taxa e luvas comprometem mais da metade do caixa: negócio financeiramente agressivo.' : terms.fee + (terms.signingBonus ?? 0) > career.balance * .25 ? 'Taxa e luvas usam uma parte relevante do caixa; reserve dinheiro para salários e despesas.' : 'Investimento inicial controlado em relação ao caixa disponível.'}</p><div className="cc-finance-metrics"><span>Taxa + luvas <b>{money(terms.fee + (terms.signingBonus ?? 0))}</b></span><span>Folha anual <b>{money(terms.wage * 12)}</b></span><span>Compromisso no 1º ano <b>{money(terms.fee + (terms.signingBonus ?? 0) + terms.wage * 12)}</b></span></div><p className="g-mini">Sugestão: salário de {money(Math.max(selected.wage, Math.round(selected.wage * 1.05)))} por mês e luvas de até {money(Math.min(Math.round(selected.value * .05), Math.max(0, Math.round(career.balance * .05))))}. Análise baseada nos valores simulados desta carreira.</p></aside>}
      {owned ? <><Button onClick={() => act(transferPlayer(career, selected.id, career.clubId, buyer, terms), terms.kind === 'loan' ? 'Empréstimo concluído' : 'Venda concluída')}><ArrowLeftRight /> Oferecer ao clube</Button><Button variant="outline" onClick={() => act(renewContract(career, selected.id, terms.wage, terms.months), 'Contrato renovado')}>Renovar com seu clube</Button></> : (acceptedDeal ? <Button onClick={() => act(acceptNegotiation(career, acceptedDeal.id, terms), 'Contrato assinado! Reforço confirmado.')}><Check /> Assinar contrato</Button> : <Button onClick={() => act(proposeDeal(career, selected.id, terms), 'Proposta enviada; o clube responderá no próximo dia')}><Send /> Enviar proposta ao clube</Button>)}
    </div></div>}
  </div>;
}