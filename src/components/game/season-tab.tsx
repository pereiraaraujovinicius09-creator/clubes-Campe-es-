import { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { type CareerV2, type Fixture } from '@/lib/game/career';
import { careerClub, divisionOf, leaders, seasonTable } from '@/lib/game/seasons';
import { dataPackCompetitionCatalog, dataPackCountryCatalog, dataPackClubCatalog } from '@/lib/game/datapack';
import { Crest } from './onboarding';

function ImportedCompetitions({ career }: { career: CareerV2 }) {
  const catalog = useMemo(() => dataPackCompetitionCatalog(), []);
  const clubs = useMemo(() => new Map(dataPackClubCatalog().map(c => [c.id,c])), []);
  const countries = useMemo(() => dataPackCountryCatalog(), []);
  const [country, setCountry] = useState('mine');
  const [selected, setSelected] = useState('');
  const available = catalog.filter(c => country === 'all' || (country === 'mine' ? c.teamIds.includes(career.clubId) : c.country === country));
  const comp = available.find(c => c.id === selected) ?? available[0];
  return <section className="g-stack">
    <h3 className="g-h"><Trophy /> COMPETIÇÕES DO DATAPACK</h3>
    <select className="bg-background text-foreground border rounded p-2" value={country} onChange={e => {setCountry(e.target.value);setSelected('');}}>
      <option value="mine">Meu clube</option><option value="all">Todas as competições</option>
      {[...new Set(catalog.map(c=>c.country).filter(Boolean))].map(id=><option key={id} value={id}>{catalog.find(c=>c.country===id)?.raw.countryName as string || countries.find(c=>c.name===id)?.name || (id==='0'?'Internacionais':id)}</option>)}
    </select>
    <select className="bg-background text-foreground border rounded p-2" value={comp?.id ?? ''} onChange={e=>setSelected(e.target.value)}>
      {['league','cup','international','national'].map(kind=><optgroup key={kind} label={({league:'Ligas e divisões',cup:'Copas',international:'Internacionais',national:'Seleções'})[kind]}>{available.filter(c=>c.type===kind).map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</optgroup>)}
    </select>
    {comp ? <><h2 className="g-title">{comp.name}</h2><p className="g-mini">{comp.teamIds.length} clubes cadastrados · {comp.stages?.length ?? 0} fases</p>
    {comp.stages?.map(stage=><section key={stage.id} className="g-stack"><h3 className="g-h">{stage.name}</h3><p className="g-mini">{stage.groups>0 ? stage.groups+' grupos · ':''}{stage.legs} jogo(s) por confronto · {stage.cycles} ciclo(s)</p><div className="g-news">{stage.teamIds.map(id=>{const club=clubs.get(id);return club?<div key={id} className="flex items-center gap-2 py-1"><Crest club={club} size={24}/>{club.name}</div>:null;})}</div>{!stage.teamIds.length&&<p className="g-mini">Participantes não definidos no DataPack para esta fase.</p>}</section>)}</>:<p>Nenhuma competição cadastrada para este filtro.</p>}
  </section>;
}
export function SeasonTab(props: { career: CareerV2; update: (c: CareerV2) => void; calendar?: boolean }) {
  if (!props.calendar && dataPackCompetitionCatalog().length) return <ImportedCompetitions career={props.career}/>;
  return <LegacySeasonTab {...props}/>;
}
function LegacySeasonTab({ career, calendar = false }: { career: CareerV2; update: (c: CareerV2) => void; calendar?: boolean }) {
  const [view, setView] = useState(calendar ? 'jogos' : 'tabela');
  const [division, setDivision] = useState(divisionOf(career));
  const [round, setRound] = useState(1);
  const [archive, setArchive] = useState('atual');
  const [calendarMonth, setCalendarMonth] = useState(career.date.slice(0, 7));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(career.date);
  const state = career.seasonState;
  const past = state?.history.find(h => h.year === archive);
  const fixtures = past?.fixtures ?? career.fixtures;
  const cup = past?.cup ?? state?.cup ?? [];
  const league = fixtures.filter(f => (f.division ?? 'A') === division);
  const table = past?.tables[division] ?? seasonTable(career, division);
  const stats = useMemo(() => leaders([...league, ...cup]), [fixtures, cup, division]);
  const maxRound = Math.max(1, ...league.map(f => f.round));
  const games = calendar ? [...fixtures, ...cup].filter(f => f.home === career.clubId || f.away === career.clubId).sort((a,b) => a.date.localeCompare(b.date)) : league.filter(f => f.round === round);
  const monthStart = new Date(calendarMonth + '-01T00:00:00Z');
  const monthName = monthStart.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthOffset = monthStart.getUTCDay();
  const monthCount = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate();
  const calendarCells = [...Array(monthOffset).fill(null), ...Array.from({ length: monthCount }, (_, i) => i + 1)];
  const monthGames = games.filter(f => f.date.startsWith(calendarMonth));
  const moveMonth = (amount: number) => { const d = new Date(calendarMonth + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + amount); const next = d.toISOString().slice(0, 7); setCalendarMonth(next); setSelectedCalendarDate(next + '-01'); };
  return <div className="g-stack g-season-screen">
    <section>
      <h3 className="g-h"><Trophy /> TEMPORADA {past?.year ?? career.season}</h3>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <select aria-label="Temporada" className="bg-background text-foreground border border-border rounded px-3 py-2" value={archive} onChange={e => setArchive(e.target.value)}>
          <option value="atual">{career.season} · Atual</option>
          {state?.history.map(h => <option key={h.year} value={h.year}>{h.year} · Histórico</option>)}
        </select>
        <select aria-label="Divisão" className="bg-background text-foreground border border-border rounded px-3 py-2" value={division} onChange={e => { setDivision(e.target.value); setRound(1); }}>
          <option value="A">Série A</option><option value="B">Série B · simulação</option>
        </select>
      </div>
      <div className="flex flex-wrap gap-1 mb-3">
        {[["tabela", "Tabela"], ["jogos", "Jogos"], ["gols", "Artilharia"], ["assist", "Assistências"], ["copa", "Copa"]].map(([key, label]) => <Button key={key} size="sm" variant={view === key ? 'default' : 'outline'} onClick={() => setView(key ?? 'tabela')}>{label}</Button>)}
      </div>
      <p className="g-mini">Carreira simulada · {past ? 'Temporada arquivada' : `${league.filter(f => f.hg != null).length}/${league.length} partidas da liga`} · Copa da carreira simulada</p>
      {(view === 'tabela') && <>
        <div className="g-table">
          <div className="g-tr g-th"><span>#</span><span>Clube</span><span>J</span><span>V</span><span>E</span><span>D</span><span>SG</span><span>P</span></div>
          {table.map((row, i) => <div key={row.clubId} className={`g-tr ${i >= table.length - 4 && division === 'A' ? 'g-z-reb' : i < 4 && division === 'B' ? 'g-z-lib' : ''} ${row.clubId === career.clubId ? 'g-tr-me' : ''}`}>
            <span>{i + 1}</span><span className="g-club-cell"><Crest club={careerClub(career, row.clubId)} size={22} /><b>{careerClub(career, row.clubId).name}</b></span><span>{row.p}</span><span>{row.w}</span><span>{row.d}</span><span>{row.l}</span><span>{row.gf - row.ga}</span><span className="g-pts">{row.pts}</span>
          </div>)}
        </div>
        <p className="g-mini">{division === 'A' ? 'Últimos 4: rebaixamento para a Série B na próxima temporada.' : 'Primeiros 4: acesso à Série A na próxima temporada. Clubes da divisão inicial são fictícios.'}</p>
      </>}
      {view === 'jogos' && <>
        {!calendar && <div className="g-round-nav"><Button variant="outline" size="icon" aria-label="Rodada anterior" disabled={round <= 1} onClick={() => setRound(round - 1)}>‹</Button><b>RODADA {round}/{maxRound}</b><Button variant="outline" size="icon" aria-label="Próxima rodada" disabled={round >= maxRound} onClick={() => setRound(round + 1)}>›</Button></div>}
        {calendar ? <div className="cc-calendar">
          <header className="cc-calendar-head"><Button size="icon" variant="outline" onClick={() => moveMonth(-1)} aria-label="Mês anterior">‹</Button><b>{monthName}</b><Button size="icon" variant="outline" onClick={() => moveMonth(1)} aria-label="Próximo mês">›</Button></header>
          <div className="cc-calendar-grid">{['DOM','SEG','TER','QUA','QUI','SEX','SÁB'].map(d => <span className="cc-calendar-weekday" key={d}>{d}</span>)}
            {calendarCells.map((day, i) => { const date = day ? calendarMonth + '-' + String(day).padStart(2,'0') : ''; const dayGames = monthGames.filter(f => f.date === date); return <button type="button" key={date || 'blank-' + i} disabled={!day} onClick={() => day && setSelectedCalendarDate(date)} className={'cc-calendar-day ' + (date === career.date ? 'is-today ' : '') + (date === selectedCalendarDate ? 'is-selected ' : '') + (dayGames.length ? 'has-game' : '')}><b>{day ?? ''}</b>{dayGames.map(f => <span className="cc-calendar-match" key={f.competition + '-' + f.round + '-' + f.home + '-' + f.away}><small>{f.competition === 'cup' ? 'COPA' : 'ROD. ' + f.round}</small><strong>{careerClub(career, f.home === career.clubId ? f.away : f.home).short}</strong><span>{f.hg == null ? 'VS' : (f.home === career.clubId ? f.hg : f.ag) + '–' + (f.home === career.clubId ? f.ag : f.hg)}</span></span>)}</button>; })}
          </div>
          <p className="g-mini">Calendário da carreira · {monthGames.length} compromisso(s) neste mês. Dia selecionado: {selectedCalendarDate}.</p>
          <h4 className="cc-calendar-day-title">COMPROMISSOS DO DIA</h4>
          {monthGames.some(f => f.date === selectedCalendarDate) ? <FixtureList career={career} fixtures={monthGames.filter(f => f.date === selectedCalendarDate)} /> : <p className="g-mini">Nenhuma partida marcada para este dia.</p>}
        </div> : <FixtureList career={career} fixtures={games} />}
      </>}
      {(view === 'gols' || view === 'assist') && <>
        <ul className="g-news">{[...stats].sort((a,b) => view === 'assist' ? b.assists - a.assists : b.goals - a.goals).filter(p => view === 'assist' ? p.assists > 0 : p.goals > 0).slice(0, 30).map((p,i) => <li key={p.playerId}><b>{i + 1}. {p.player} · {view === 'assist' ? p.assists : p.goals}</b><p>{careerClub(career,p.clubId).name} · {p.goals} gols · {p.assists} assistências</p></li>)}</ul>
        {!stats.length && <p className="g-mini">Nenhum lance registrado nesta temporada.</p>}
        <p className="g-mini">Estatísticas simuladas da liga selecionada e da copa. Partidas antigas sem lances salvos não são reconstruídas.</p>
      </>}
      {view === 'copa' && <>{[1,2,3,4].map(r => <div key={r}><h3 className="g-h">{['Oitavas', 'Quartas', 'Semifinal', 'Final'][r-1]}</h3><FixtureList career={career} fixtures={cup.filter(f => f.round === r)} />{!cup.some(f => f.round === r) && <p className="g-mini">Aguardando classificados.</p>}</div>)}</>}
      {past && <p className="g-mini">Rebaixados: {past.relegated.map(id => careerClub(career,id).name).join(', ')} · Promovidos: {past.promoted.map(id => careerClub(career,id).name).join(', ')}</p>}
    </section>
  </div>;
}
function FixtureList({ career, fixtures }: { career: CareerV2; fixtures: Fixture[] }) {
  return <ul className="g-news">{fixtures.map(f => <li key={`${f.competition}:${f.round}:${f.home}:${f.away}`}>
    <b>{careerClub(career,f.home).short} {f.hg == null ? '×' : `${f.hg} - ${f.ag}`} {careerClub(career,f.away).short}</b>
    <p>{f.date} · {f.competition === 'cup' ? 'Copa' : `R${f.round}`} · Calendário {f.scheduleSource === 'API-Football' ? 'oficial' : 'simulado'}{f.hg != null ? ' · Resultado simulado' : ''}</p>
    {f.penalties && <p>Pênaltis: {f.penalties[0]} - {f.penalties[1]} · {f.winner ? careerClub(career,f.winner).name : ''}</p>}
    {!!f.goals?.length && <p>{f.goals.map(g => `${g.minute}' ${g.player}${g.assist ? ` (${g.assist})` : ''}`).join(' · ')}</p>}
  </li>)}</ul>;
}