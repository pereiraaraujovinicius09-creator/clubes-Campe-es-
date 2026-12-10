import {reportRows} from "@/lib/game/match-report";
import { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { computeTable, DEFAULT_TIEBREAKERS, IMPLEMENTED_TIEBREAKERS, type CareerV2, type Fixture } from '@/lib/game/career';
import { allFixtures, careerClub, competitionRules, divisionOf, leaders, seasonTable } from '@/lib/game/seasons';
import { Crest } from './onboarding';
import {confirmedCompetitionGroups,standingZones,ZONE_LABEL,type ZoneMark} from '@/lib/game/standing-zones';
function Position({rank,marks=[]}:{rank:number;marks?:ZoneMark[]}){
 return <span className="cc-zone-position" title={marks.map(m=>m.label).join(" · ")} aria-label={rank+"º"+(marks.length?" · "+marks.map(m=>m.label).join(" · "):"")}><span>{rank}</span>{marks.length>1&&<span className="cc-zone-dots">{marks.slice(1).map(m=><i key={m.zone} data-zone={m.zone}/>)}</span>}</span>;
}
function ZoneLegend({zones}:{zones:Record<string,ZoneMark[]>}){
 const marks=[...new Set(Object.values(zones).flatMap(x=>x.map(m=>m.zone)))];
 if(!marks.length)return null;
 return <div className="cc-zone-legend"><div>{marks.map(zone=><span key={zone}><i data-zone={zone}/>{ZONE_LABEL[zone]}</span>)}</div><small>Faixas de classificação projetadas · campeão apenas após a decisão.</small></div>;
}

export function SeasonTab(props: { career: CareerV2; update: (c: CareerV2) => void; calendar?: boolean }) {
  return props.calendar ? <LegacySeasonTab {...props}/> : <CompetitionCenter career={props.career}/>;
}
function CompetitionCenter({career}:{career:CareerV2}) {
 const fixtures=useMemo(()=>allFixtures(career),[career]);
 const groups=useMemo(()=>confirmedCompetitionGroups(career,fixtures),[career,fixtures]);
 const [selected,setSelected]=useState('');
 const [view,setView]=useState('table');
 const [round,setRound]=useState(0);
 const active=groups.find(([id])=>id===selected)??groups.find(([,rows])=>rows.some(f=>f.home===career.clubId||f.away===career.clubId))??groups[0];
 const rows=active?.[1]??[];
 const name=(id:string,fs:Fixture[])=>fs[0]?.competitionName??(id==='cup'?'Copa': 'Divisão '+id);
 const league=rows.filter(f=>f.competition!=='cup');
 const teams=[...new Set(league.flatMap(f=>[f.home,f.away]))].filter(id=>id!=='BYE');
 const rules=active?competitionRules(career,active[0]):undefined;
 const table=computeTable(league,teams,rules);
 const zones=standingZones(career,active?.[0]??"",table,rows);
 const phaseGroups=[...new Set(league.filter(f=>f.formatGroup).map(f=>f.formatPhase+"|"+f.formatGroup))];
 const groupTables=phaseGroups.map(key=>{const [phase,group]=key.split("|");const fs=league.filter(f=>f.formatPhase===phase&&f.formatGroup===group);const ids=[...new Set(fs.flatMap(f=>[f.home,f.away]))];return {key,phase,group,table:computeTable(phase==="Fase decisiva"&&!/brasileir.*serie c/i.test(rows[0]?.competitionName??"")?league.filter(f=>ids.includes(f.home)&&ids.includes(f.away)):fs,ids,rules)};});
 const criteria=rules?.tiebreakers?.length?rules.tiebreakers:[...DEFAULT_TIEBREAKERS];
 const labels:Record<string,string>={wins:'Vitórias',goalDifference:'Saldo de gols',goalsFor:'Gols marcados',awayWins:'Vitórias fora',headToHeadPoints:'Pontos no confronto direto',headToHeadGoalDifference:'Saldo no confronto direto',headToHeadAwayGoals:'Gols fora no confronto direto',disciplinaryPoints:'Disciplina',neutralPlayoff:'Jogo de desempate',drawingLots:'Sorteio'};
 const rounds=[...new Set(rows.map(f=>f.round))].sort((a,b)=>a-b);
 const current=rounds.includes(round)?round:rounds.find(n=>rows.some(f=>f.round===n&&f.hg==null))??rounds.at(-1)??1;
 const stats=leaders(rows);
 return <section className="g-stack"><div className="g-tile"><h2 className="g-title">MINHAS COMPETIÇÕES</h2><p>Temporada {career.season} · {groups.length} competições confirmadas</p></div><div className="flex flex-wrap gap-2">{groups.map(([id,fs])=><Button key={id} variant={active?.[0]===id?'default':'outline'} onClick={()=>{setSelected(id);setRound(0);setView('table')}}>{name(id,fs)}</Button>)}</div>{active?<><h2 className="g-title">{name(active[0],rows)}</h2>{league.length>0&&<details className="cc-archived-report"><summary>Regulamento e critérios da tabela</summary><p>Vitória: {rules?.points?.[0]??3} pontos · Empate: {rules?.points?.[1]??1} · Derrota: {rules?.points?.[2]??0}</p><ol className="list-decimal pl-5">{criteria.map((criterion,i)=><li key={i}>{labels[criterion]??criterion}{!(IMPLEMENTED_TIEBREAKERS as readonly string[]).includes(criterion)&&" (ainda não simulado)"}</li>)}</ol><p>Quando os critérios implementados não resolvem o empate, a exibição usa ordem alfabética provisória. {rules?.referenceSeason?"Referência cadastrada: "+rules.referenceSeason+". ":"Regulamento padrão da simulação. "} {rules?.source&&<a href={rules.source} target="_blank" rel="noreferrer">Fonte cadastrada</a>}</p></details>}<p>{rows.filter(f=>f.hg!=null&&f.home!=="BYE"&&f.away!=="BYE").length} de {rows.filter(f=>f.home!=="BYE"&&f.away!=="BYE").length} partidas concluídas{rows.some(f=>f.away==="BYE")?" · inclui avanços automáticos na chave":""}</p><div className="flex flex-wrap gap-2">{[['table',league.length?'Classificação':'Fases'],...(rows.some(f=>f.competition==='cup')&&league.length?[['knockout','Mata-mata']]:[]),['games','Rodadas'],['goals','Artilharia'],['assist','Assistências']].map(([key,label])=><Button key={key} variant={view===key?'default':'outline'} onClick={()=>setView(key)}>{label}</Button>)}</div>{view==='table'&&(league.length?<><div className="g-table cc-zoned-table"><div className="g-tr g-th"><span>#</span><span>Clube</span><span>J</span><span>V</span><span>E</span><span>D</span><span>SG</span><span>P</span></div>{table.map((p,i)=><div key={p.clubId} className={'g-tr '+(p.clubId===career.clubId?'g-tr-me':'')} data-zone={zones[p.clubId]?.[0]?.zone}><Position rank={i+1} marks={zones[p.clubId]}/><span className="g-club-cell"><Crest club={careerClub(career,p.clubId)} size={22}/><b>{careerClub(career,p.clubId).name}</b></span><span>{p.p}</span><span>{p.w}</span><span>{p.d}</span><span>{p.l}</span><span>{p.gf-p.ga}</span><span>{p.pts}</span></div>)}</div><ZoneLegend zones={zones}/></>:rounds.map(n=><section key={n}><h3>Fase {n}</h3><FixtureList career={career} fixtures={rows.filter(f=>f.round===n)}/></section>))}{view==='table'&&groupTables.length>0&&<div className="g-stack">{groupTables.map(g=>{const gz=standingZones(career,active?.[0]??"",g.table,rows,g.group,g.phase);return <section key={g.key}><h3>{g.phase} · {g.group}</h3><div className="g-table cc-zoned-table cc-group-table">{g.table.map((p,i)=><div key={p.clubId} data-zone={gz[p.clubId]?.[0]?.zone} className={'g-tr '+(p.clubId===career.clubId?'g-tr-me':'')}><Position rank={i+1} marks={gz[p.clubId]}/><span>{careerClub(career,p.clubId).name}</span><span>{p.p} J</span><span>{p.pts} P</span></div>)}</div><ZoneLegend zones={gz}/></section>;})}</div>}{view==='knockout'&&[...new Set(rows.filter(f=>f.competition==='cup').map(f=>f.formatPhase??"Fase "+f.round))].map(phase=><section key={phase}><h3>{phase}</h3><FixtureList career={career} fixtures={rows.filter(f=>f.competition==='cup'&&(f.formatPhase??"Fase "+f.round)===phase)}/></section>)}{view==='games'&&<><div className="g-round-nav"><Button disabled={current===rounds[0]} onClick={()=>setRound(rounds[rounds.indexOf(current)-1]??current)}>‹</Button><b>Rodada {current}</b><Button disabled={current===rounds.at(-1)} onClick={()=>setRound(rounds[rounds.indexOf(current)+1]??current)}>›</Button></div><FixtureList career={career} fixtures={rows.filter(f=>f.round===current)}/></>}{(view==='goals'||view==='assist')&&<ul className="g-news">{[...stats].sort((a,b)=>view==='goals'?b.goals-a.goals:b.assists-a.assists).slice(0,30).map(p=><li key={p.playerId}>{p.player} · {careerClub(career,p.clubId).name} · {view==='goals'?p.goals:p.assists}</li>)}</ul>}</>:<p>Nenhuma competição confirmada nesta temporada.</p>}</section>;
}
function LegacySeasonTab({ career, calendar = false }: { career: CareerV2; update: (c: CareerV2) => void; calendar?: boolean }) {
  const [view, setView] = useState(calendar ? 'jogos' : 'tabela');
  const [selectedDivision, setDivision] = useState(divisionOf(career));
  const [round, setRound] = useState(1);
  const [archive, setArchive] = useState('atual');
  const [calendarMonth, setCalendarMonth] = useState(career.date.slice(0, 7));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(career.date);
  const state = career.seasonState;
  const past = state?.history.find(h => h.year === archive);
  const fixtures = past?.fixtures ?? allFixtures(career).filter(f=>f.competition!=='cup');
  const cup = past?.cup ?? allFixtures(career).filter(f=>f.competition==='cup');
  const divisions=confirmedCompetitionGroups(career,fixtures,!!past).map(([id,rows])=>({id,name:rows[0]?.competitionName??(id==="A"?"Série A":id==="B"?"Série B":"Divisão "+id)}));
  const division=divisions.some(x=>x.id===selectedDivision)?selectedDivision:divisions[0]?.id??divisionOf(career);
  const league = fixtures.filter(f => (f.division ?? f.competitionId ?? 'A') === division);
  const table = past?.tables[division] ?? seasonTable(career, division);
  const zones=standingZones(career,division,table,league,undefined,undefined,!!past);
  const ownCups=confirmedCompetitionGroups(career,cup,!!past).flatMap(([,rows])=>rows);
  const stats = useMemo(() => leaders([...league, ...cup]), [fixtures, cup, division]);
  const maxRound = Math.max(1, ...league.map(f => f.round));
  const games = calendar ? [...fixtures, ...cup].filter(f => f.home === career.clubId || f.away === career.clubId).sort((a,b) => a.date.localeCompare(b.date)) : league.filter(f => f.round === round);
  const monthStart = new Date(calendarMonth + '-01T00:00:00Z');
  const monthName = monthStart.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthOffset = monthStart.getUTCDay();
  const monthCount = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate();
  const calendarCells = [...Array(monthOffset).fill(null), ...Array.from({ length: monthCount }, (_, i) => i + 1)];
  const monthGames = games.filter(f => f.date.startsWith(calendarMonth)&&f.home!=="BYE"&&f.away!=="BYE");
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
          {divisions.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-1 mb-3">
        {[["tabela", "Tabela"], ["jogos", "Jogos"], ["gols", "Artilharia"], ["assist", "Assistências"], ["copa", "Copa"]].map(([key, label]) => <Button key={key} size="sm" variant={view === key ? 'default' : 'outline'} onClick={() => setView(key ?? 'tabela')}>{label}</Button>)}
      </div>
      <p className="g-mini">Carreira simulada · {past ? 'Temporada arquivada' : `${league.filter(f => f.hg != null).length}/${league.length} partidas da liga`} · Copa da carreira simulada</p>
      {(view === 'tabela') && <>
        <div className="g-table">
          <div className="g-tr g-th"><span>#</span><span>Clube</span><span>J</span><span>V</span><span>E</span><span>D</span><span>SG</span><span>P</span></div>
          {table.map((row, i) => <div key={row.clubId} className={`g-tr ${row.clubId === career.clubId ? 'g-tr-me' : ''}`} data-zone={zones[row.clubId]?.[0]?.zone}>
            <Position rank={i+1} marks={zones[row.clubId]}/><span className="g-club-cell"><Crest club={careerClub(career, row.clubId)} size={22} /><b>{careerClub(career, row.clubId).name}</b></span><span>{row.p}</span><span>{row.w}</span><span>{row.d}</span><span>{row.l}</span><span>{row.gf - row.ga}</span><span className="g-pts">{row.pts}</span>
          </div>)}
        </div>
        <ZoneLegend zones={zones}/>
      </>}
      {view === 'jogos' && <>
        {!calendar && <div className="g-round-nav"><Button variant="outline" size="icon" aria-label="Rodada anterior" disabled={round <= 1} onClick={() => setRound(round - 1)}>‹</Button><b>RODADA {round}/{maxRound}</b><Button variant="outline" size="icon" aria-label="Próxima rodada" disabled={round >= maxRound} onClick={() => setRound(round + 1)}>›</Button></div>}
        {calendar ? <div className="cc-calendar">
          <header className="cc-calendar-head"><Button size="icon" variant="outline" onClick={() => moveMonth(-1)} aria-label="Mês anterior">‹</Button><b>{monthName}</b><Button size="icon" variant="outline" onClick={() => moveMonth(1)} aria-label="Próximo mês">›</Button></header>
          <div className="cc-calendar-grid">{['DOM','SEG','TER','QUA','QUI','SEX','SÁB'].map(d => <span className="cc-calendar-weekday" key={d}>{d}</span>)}
            {calendarCells.map((day, i) => { const date = day ? calendarMonth + '-' + String(day).padStart(2,'0') : ''; const dayGames = monthGames.filter(f => f.date === date); return <button type="button" key={date || 'blank-' + i} disabled={!day} onClick={() => day && setSelectedCalendarDate(date)} className={'cc-calendar-day ' + (date === career.date ? 'is-today ' : '') + (date === selectedCalendarDate ? 'is-selected ' : '') + (dayGames.length ? 'has-game' : '')}><b>{day ?? ''}</b>{dayGames.map(f => <span className="cc-calendar-match" key={f.competition + '-' + f.round + '-' + f.home + '-' + f.away}><small>{f.competitionName ?? (f.competition === 'cup' ? 'COPA' : 'ROD. ' + f.round)}</small><span className="cc-calendar-opponent"><Crest club={careerClub(career, f.home === career.clubId ? f.away : f.home)} size={24}/><strong>{careerClub(career, f.home === career.clubId ? f.away : f.home).short}</strong></span><span>{f.hg == null ? 'VS' : (f.home === career.clubId ? f.hg : f.ag) + '–' + (f.home === career.clubId ? f.ag : f.hg)}</span></span>)}</button>; })}
          </div>
          <div className="cc-calendar-summary"><span>{monthGames.length} jogos no mês</span><span>{monthGames.filter(f=>f.hg!=null).length} disputados</span><span>{monthGames.filter(f=>f.hg==null).length} restantes</span></div>
          <h4 className="cc-calendar-day-title">COMPROMISSOS DO DIA</h4>
          {monthGames.some(f => f.date === selectedCalendarDate) ? <FixtureList career={career} fixtures={monthGames.filter(f => f.date === selectedCalendarDate)} /> : <p className="g-mini">Nenhuma partida marcada para este dia.</p>}
        </div> : <FixtureList career={career} fixtures={games} />}
      </>}
      {(view === 'gols' || view === 'assist') && <>
        <ul className="g-news">{[...stats].sort((a,b) => view === 'assist' ? b.assists - a.assists : b.goals - a.goals).filter(p => view === 'assist' ? p.assists > 0 : p.goals > 0).slice(0, 30).map((p,i) => <li key={p.playerId}><b>{i + 1}. {p.player} · {view === 'assist' ? p.assists : p.goals}</b><p>{careerClub(career,p.clubId).name} · {p.goals} gols · {p.assists} assistências</p></li>)}</ul>
        {!stats.length && <p className="g-mini">Nenhum lance registrado nesta temporada.</p>}
        <p className="g-mini">Estatísticas simuladas da liga selecionada e da copa. Partidas antigas sem lances salvos não são reconstruídas.</p>
      </>}
      {view === 'copa' && <>{confirmedCompetitionGroups(career,ownCups,!!past).map(([id,fs])=><section key={id}><h3 className="g-h">{fs[0]?.competitionName??"Copa"}</h3>{[...new Set(fs.map(f=>f.round))].map(r=><div key={r}><h4>Fase {r}</h4><FixtureList career={career} fixtures={fs.filter(f=>f.round===r)}/></div>)}</section>)}{!ownCups.length&&<p className="g-mini">Nenhuma copa confirmada.</p>}</>}
      {past && <p className="g-mini">Rebaixados: {past.relegated.map(id => careerClub(career,id).name).join(', ')} · Promovidos: {past.promoted.map(id => careerClub(career,id).name).join(', ')}</p>}
    </section>
  </div>;
}
function FixtureList({ career, fixtures }: { career: CareerV2; fixtures: Fixture[] }) {
  return <ul className="g-news">{fixtures.map(f => <li key={`${f.competition}:${f.round}:${f.home}:${f.away}`}>
    <b>{f.away==="BYE"||f.home==="BYE"?careerClub(career,f.winner??(f.home==="BYE"?f.away:f.home)).name+" · Avanço automático":careerClub(career,f.home).short+" "+(f.hg==null?"×":f.hg+" - "+f.ag)+" "+careerClub(career,f.away).short}</b>
    <p>{f.date} · {f.competition === 'cup' ? 'Copa' : `R${f.round}`} · Calendário {f.scheduleSource === 'API-Football' ? 'oficial' : 'simulado'}{f.away==='BYE'||f.home==='BYE'?' · Folga de chave, sem jogo disputado':f.hg != null ? ' · Resultado simulado' : ''}</p>
    {f.report&&<details className="cc-archived-report"><summary>Relatório {f.report.mode==="live"?"ao vivo":"simulação rápida"}</summary><div className="cc-result-stats">{reportRows(f.report).map(row=><div key={row.label}><b>{row.home}</b><span>{row.label}</span><b>{row.away}</b></div>)}</div>{f.report.shots&&<details><summary>Finalizações registradas ({f.report.shots.length})</summary>{f.report.shots.map((s,i)=><p key={i}>{s.minute}′ · {careerClub(career,f[s.side]).short} · {s.outcome==="goal"?"Gol":s.outcome==="saved"?"Defesa":"Fora"} · xG {s.xg.toFixed(2)}{s.distance!=null?' · '+s.distance.toFixed(1)+' m estimados':''}</p>)}</details>}</details>}
    {f.penalties && <p>Pênaltis: {f.penalties[0]} - {f.penalties[1]} · {f.winner ? careerClub(career,f.winner).name : ''}</p>}
    {!!f.goals?.length && <p>{f.goals.map(g => `${g.minute}' ${g.player}${g.assist ? ` (${g.assist})` : ''}`).join(' · ')}</p>}
  </li>)}</ul>;
}