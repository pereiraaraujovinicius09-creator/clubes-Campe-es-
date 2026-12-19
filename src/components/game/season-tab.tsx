import "@/components/aether/sharingan-detail.css";
import "./season-compact.css";
import {reportRows} from "@/lib/game/match-report";
import { useMemo, useState } from 'react';
import { Trophy, FastForward, CalendarDays } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { computeTable, DEFAULT_TIEBREAKERS, IMPLEMENTED_TIEBREAKERS, calendarSimulationMaxDate, addDays, type CareerV2, type Fixture } from '@/lib/game/career';
import { allFixtures, careerClub, competitionRules, divisionOf, leaders, seasonTable } from '@/lib/game/seasons';
import { Crest } from './onboarding';
import {calendarDistance,dateSimulationDuration} from "@/lib/game/season-pace";
import {LeagueOffice} from "./league-office";
import {confirmedCompetitionGroups,standingZones,ZONE_LABEL,type ZoneMark} from '@/lib/game/standing-zones';
function Position({rank,marks=[]}:{rank:number;marks?:ZoneMark[]}){
 return <span className="cc-zone-position" title={marks.map(m=>m.label).join(" · ")} aria-label={rank+"º"+(marks.length?" · "+marks.map(m=>m.label).join(" · "):"")}><span>{rank}</span>{marks.length>1&&<span className="cc-zone-dots">{marks.slice(1).map(m=><i key={m.zone} data-zone={m.zone}/>)}</span>}</span>;
}
function ZoneLegend({zones}:{zones:Record<string,ZoneMark[]>}){
 const marks=[...new Set(Object.values(zones).flatMap(x=>x.map(m=>m.zone)))];
 if(!marks.length)return null;
 return <div className="cc-zone-legend"><div>{marks.map(zone=><span key={zone}><i data-zone={zone}/>{ZONE_LABEL[zone]}</span>)}</div><small>Faixas de classificação projetadas · campeão apenas após a decisão.</small></div>;
}

export function SeasonTab(props: { career: CareerV2; update: (c: CareerV2) => void; calendar?: boolean; onSimulateUntil?:(date:string)=>void }) {
  return props.calendar ? <LegacySeasonTab {...props}/> : <LeagueOffice career={props.career} update={props.update}/>;
}
function LegacySeasonTab({ career, calendar = false,onSimulateUntil }: { career: CareerV2; update: (c: CareerV2) => void; calendar?: boolean;onSimulateUntil?:(date:string)=>void }) {
  const [view, setView] = useState(calendar ? 'jogos' : 'tabela');
  const [selectedDivision, setDivision] = useState(divisionOf(career));
  const [round, setRound] = useState(1);
  const [archive, setArchive] = useState('atual');
  const [calendarMonth, setCalendarMonth] = useState(career.date.slice(0, 7));
  const [selectedCalendarDate, setSelectedCalendarDate] = useState(career.date);
  const [confirmTarget,setConfirmTarget]=useState(false);
  const maxSimulationDate=useMemo(()=>calendarSimulationMaxDate(career),[career]);
  const daysToTarget=calendarDistance(career.date,selectedCalendarDate);
  const canSimulate=!!onSimulateUntil&&archive==="atual"&&daysToTarget>0&&selectedCalendarDate<=maxSimulationDate;
  const durationSeconds=Math.ceil(dateSimulationDuration(career.date,selectedCalendarDate)/1000);
  const estimate=durationSeconds>=60?Math.floor(durationSeconds/60)+" min"+(durationSeconds%60?" "+durationSeconds%60+" s":""):durationSeconds+" s";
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
  const stats = useMemo(() => view==="gols"||view==="assist"?leaders([...league, ...cup]):[], [fixtures, cup, division,view]);
  const maxRound = Math.max(1, ...league.map(f => f.round));
  const games = calendar ? [...fixtures, ...cup].filter(f => f.home === career.clubId || f.away === career.clubId).sort((a,b) => a.date.localeCompare(b.date)) : league.filter(f => f.round === round);
  const monthStart = new Date(calendarMonth + '-01T00:00:00Z');
  const monthName = monthStart.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const monthOffset = monthStart.getUTCDay();
  const monthCount = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0)).getUTCDate();
  const calendarCells = [...Array(monthOffset).fill(null), ...Array.from({ length: monthCount }, (_, i) => i + 1)];
  const monthGames = games.filter(f => f.date.startsWith(calendarMonth)&&f.home!=="BYE"&&f.away!=="BYE");
  const moveMonth = (amount: number) => { const d = new Date(calendarMonth + '-01T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + amount); const next = d.toISOString().slice(0, 7); setCalendarMonth(next); setSelectedCalendarDate(next + '-01');setConfirmTarget(false); };
  if(calendar) return <section className="cc-console-calendar cc-calendar-next nx-calendar ae-calendar sg-calendar-detail" data-sharingan-screen="calendar" data-aether-department="calendar"><div className="nx-calendar-top sg-calendar-header"><div><small>TEMPORADA {career.season} / PLANEJAMENTO</small><b>Agenda de competições</b></div><div className="nx-calendar-legend"><span><i/>Partida</span><span><i/>Hoje</span></div><button type="button" onClick={()=>{setArchive("atual");setCalendarMonth(career.date.slice(0,7));setSelectedCalendarDate(career.date);setConfirmTarget(false);}}>Hoje</button></div><div className="sc-calendar-board"><section className="sc-month"><header className="sc-month-head"><button aria-label="Mês anterior" onClick={()=>moveMonth(-1)}>‹</button><h2>{monthName}</h2><button aria-label="Próximo mês" onClick={()=>moveMonth(1)}>›</button><select aria-label="Temporada" value={archive} onChange={e=>setArchive(e.target.value)}><option value="atual">{career.season} · Atual</option>{state?.history.map(h=><option key={h.year} value={h.year}>{h.year} · Histórico</option>)}</select></header><div className="sc-month-grid" style={{gridTemplateRows:"18px repeat("+Math.ceil(calendarCells.length/7)+",minmax(0,1fr))"}}>{["DOM","SEG","TER","QUA","QUI","SEX","SÁB"].map(d=><span className="sc-weekday" key={d}>{d}</span>)}{calendarCells.map((day,i)=>{const date=day?calendarMonth+"-"+String(day).padStart(2,"0"):"",fs=monthGames.filter(f=>f.date===date),first=fs[0];return <button className={"sc-day"+(date===career.date?" is-today":"")+(date===selectedCalendarDate?" is-selected":"")+(fs.length?" has-game":"")} key={date||"blank-"+i} disabled={!day} aria-label={day?date+(fs.length?" · "+fs.length+" partida(s)":""):undefined} aria-pressed={!!day&&date===selectedCalendarDate} onClick={()=>{if(day){setSelectedCalendarDate(date);setConfirmTarget(false);}}}><b>{day??""}</b>{first&&<span className="sc-day-match"><Crest club={careerClub(career,first.home===career.clubId?first.away:first.home)} size={13}/><small>{careerClub(career,first.home===career.clubId?first.away:first.home).short}{fs.length>1?" +"+(fs.length-1):""}</small></span>}</button>})}</div><footer className="sc-month-summary"><span>{monthGames.length} jogos no mês</span><span>{monthGames.filter(f=>f.hg!=null).length} disputados</span><span>{monthGames.filter(f=>f.hg==null).length} restantes</span></footer></section><section className="sc-day-panel sg-calendar-agenda"><header><div><small>DIA SELECIONADO</small><h3>{selectedCalendarDate.split("-").reverse().join("/")}</h3></div>{onSimulateUntil&&archive==="atual"&&<input type="date" aria-label="Data final da simulação" value={selectedCalendarDate} min={career.date} max={maxSimulationDate} onChange={e=>{if(e.target.value){setSelectedCalendarDate(e.target.value);setCalendarMonth(e.target.value.slice(0,7));setConfirmTarget(false);}}}/>}</header>{onSimulateUntil&&archive==="atual"&&<div className="sc-quick">{[7,30,90].map(n=><button key={n} disabled={addDays(career.date,n)>maxSimulationDate} onClick={()=>{const d=addDays(career.date,n);setSelectedCalendarDate(d);setCalendarMonth(d.slice(0,7));setConfirmTarget(false);}}>+{n} dias</button>)}<button onClick={()=>{setSelectedCalendarDate(maxSimulationDate);setCalendarMonth(maxSimulationDate.slice(0,7));setConfirmTarget(false);}}>Fim da temporada</button></div>}<div className="sc-day-scroll"><h4>COMPROMISSOS DO DIA</h4>{monthGames.some(f=>f.date===selectedCalendarDate)?<FixtureList career={career} fixtures={monthGames.filter(f=>f.date===selectedCalendarDate)}/>:<p>Nenhuma partida marcada para este dia.</p>}{canSimulate&&<div className="sc-sim-kpis"><div><small>Dias a avançar</small><b>{daysToTarget}</b></div><div><small>Tempo estimado</small><b>{estimate}</b></div><div><small>Jogos marcados</small><b>{games.filter(f=>f.hg==null&&f.date<=selectedCalendarDate&&f.home!=="BYE"&&f.away!=="BYE").length}</b></div></div>}{past&&<p>Rebaixados: {past.relegated.map(id=>careerClub(career,id).name).join(", ")} · Promovidos: {past.promoted.map(id=>careerClub(career,id).name).join(", ")}</p>}</div>{onSimulateUntil&&archive==="atual"&&<footer className="sc-sim-footer"><button className="sc-simulate" disabled={!canSimulate} onClick={()=>setConfirmTarget(true)}><FastForward size={16}/> Simular até esta data</button>{!canSimulate&&<small>Escolha uma data futura válida.</small>}</footer>}</section></div>{confirmTarget&&canSimulate&&<div className="sc-confirm-overlay" role="dialog" aria-modal="true" aria-label="Confirmar simulação"><section><h3>Simular até {selectedCalendarDate.split("-").reverse().join("/")}?</h3><p>Os jogos serão simulados automaticamente. O progresso será salvo e você poderá interromper a simulação.</p><div><button onClick={()=>setConfirmTarget(false)}>Voltar</button><button className="sc-simulate" onClick={()=>{setConfirmTarget(false);onSimulateUntil?.(selectedCalendarDate);}}>CONFIRMAR</button></div></section></div>}</section>;
  return <div className={"g-stack g-season-screen"+(calendar?" cc-console-calendar":"")}>
    <section>
      <div className="cc-calendar-filters"><h3 className="g-h"><Trophy /> {past?.year ?? career.season}</h3>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <select aria-label="Temporada" className="bg-background text-foreground border border-border rounded px-3 py-2" value={archive} onChange={e => setArchive(e.target.value)}>
          <option value="atual">{career.season} · Atual</option>
          {state?.history.map(h => <option key={h.year} value={h.year}>{h.year} · Histórico</option>)}
        </select>
        {!calendar&&<select aria-label="Divisão" className="bg-background text-foreground border border-border rounded px-3 py-2" value={division} onChange={e => { setDivision(e.target.value); setRound(1); }}>
          {divisions.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}
        </select>}
      </div></div>
      {!calendar&&<><div className="flex flex-wrap gap-1 mb-3">
        {[["tabela", "Tabela"], ["jogos", "Jogos"], ["gols", "Artilharia"], ["assist", "Assistências"], ["copa", "Copa"]].map(([key, label]) => <Button key={key} size="sm" variant={view === key ? 'default' : 'outline'} onClick={() => setView(key ?? 'tabela')}>{label}</Button>)}
      </div>
      <p className="g-mini">Carreira simulada · {past ? 'Temporada arquivada' : `${league.filter(f => f.hg != null).length}/${league.length} partidas da liga`} · Copa da carreira simulada</p></>}
      {(view === 'tabela') && <>
        <div className="g-table">
          <div className="g-tr g-th"><span>#</span><span>Clube</span><span>J</span><span>V</span><span>E</span><span>D</span><span>SG</span><span>P</span></div>
          {table.map((row, i) => <div key={row.clubId} className={`g-tr ${row.clubId === career.clubId ? 'g-tr-me' : ''}`} data-zone={zones[row.clubId]?.[0]?.zone}>
            <Position rank={i+1} marks={zones[row.clubId]??[]}/><span className="g-club-cell"><Crest club={careerClub(career, row.clubId)} size={22} /><b>{careerClub(career, row.clubId).name}</b></span><span>{row.p}</span><span>{row.w}</span><span>{row.d}</span><span>{row.l}</span><span>{row.gf - row.ga}</span><span className="g-pts">{row.pts}</span>
          </div>)}
        </div>
        <ZoneLegend zones={zones}/>
      </>}
      {view === 'jogos' && <>
        {!calendar && <div className="g-round-nav"><Button variant="outline" size="icon" aria-label="Rodada anterior" disabled={round <= 1} onClick={() => setRound(round - 1)}>‹</Button><b>RODADA {round}/{maxRound}</b><Button variant="outline" size="icon" aria-label="Próxima rodada" disabled={round >= maxRound} onClick={() => setRound(round + 1)}>›</Button></div>}
        {calendar ? <div className="cc-calendar cc-calendar-split"><div className="cc-calendar-month-pane">
          <header className="cc-calendar-head"><Button size="icon" variant="outline" onClick={() => moveMonth(-1)} aria-label="Mês anterior">‹</Button><b>{monthName}</b><Button size="icon" variant="outline" onClick={() => moveMonth(1)} aria-label="Próximo mês">›</Button></header>
          <div className="cc-calendar-grid">{['DOM','SEG','TER','QUA','QUI','SEX','SÁB'].map(d => <span className="cc-calendar-weekday" key={d}>{d}</span>)}
            {calendarCells.map((day, i) => { const date = day ? calendarMonth + '-' + String(day).padStart(2,'0') : ''; const dayGames = monthGames.filter(f => f.date === date); return <button type="button" key={date || 'blank-' + i} disabled={!day} onClick={() => {if(day){setSelectedCalendarDate(date);setConfirmTarget(false);}}} className={'cc-calendar-day ' + (date === career.date ? 'is-today ' : '') + (date === selectedCalendarDate ? 'is-selected ' : '') + (dayGames.length ? 'has-game' : '')}><b>{day ?? ''}</b>{dayGames.map(f => <span className="cc-calendar-match" key={f.competition + '-' + f.round + '-' + f.home + '-' + f.away}><small>{f.competitionName ?? (f.competition === 'cup' ? 'COPA' : 'ROD. ' + f.round)}</small><span className="cc-calendar-opponent"><Crest club={careerClub(career, f.home === career.clubId ? f.away : f.home)} size={24}/><strong>{careerClub(career, f.home === career.clubId ? f.away : f.home).short}</strong></span><span>{f.hg == null ? 'VS' : (f.home === career.clubId ? f.hg : f.ag) + '–' + (f.home === career.clubId ? f.ag : f.hg)}</span></span>)}</button>; })}
          </div>
          <div className="cc-calendar-summary"><span>{monthGames.length} jogos no mês</span><span>{monthGames.filter(f=>f.hg!=null).length} disputados</span><span>{monthGames.filter(f=>f.hg==null).length} restantes</span></div></div><div className="cc-calendar-detail-pane">
          {onSimulateUntil&&archive==="atual"&&<section className="cc-date-sim-box">
            <header><CalendarDays size={19}/><b>SIMULAR ATÉ UMA DATA</b></header>
            <div className="cc-date-quick">{[7,30,90].map(n=><Button key={n} size="sm" variant="outline" disabled={addDays(career.date,n)>maxSimulationDate} onClick={()=>{const d=addDays(career.date,n);setSelectedCalendarDate(d);setCalendarMonth(d.slice(0,7));setConfirmTarget(false);}}>+{n} dias</Button>)}<Button size="sm" variant="outline" onClick={()=>{setSelectedCalendarDate(maxSimulationDate);setCalendarMonth(maxSimulationDate.slice(0,7));setConfirmTarget(false);}}>Fim da temporada</Button></div>
            <label>Data escolhida<input type="date" aria-label="Data final da simulação" value={selectedCalendarDate} min={career.date} max={maxSimulationDate} onChange={e=>{if(e.target.value){setSelectedCalendarDate(e.target.value);setCalendarMonth(e.target.value.slice(0,7));setConfirmTarget(false);}}}/></label>
            {canSimulate?<><div className="cc-date-sim-metrics"><span><small>Dias a avançar</small><b>{daysToTarget}</b></span><span><small>Tempo estimado</small><b>{estimate}</b></span><span><small>Jogos já marcados</small><b>{games.filter(f=>f.hg==null&&f.date<=selectedCalendarDate&&f.home!=="BYE"&&f.away!=="BYE").length}</b></span></div>
            <details><summary>Como funciona</summary><p>As partidas até a data escolhida serão simuladas automaticamente, incluindo novas fases de copas. Você pode parar e salvar.</p></details>
            <Button className="g-btn g-btn-play" onClick={()=>setConfirmTarget(true)}><FastForward size={17}/> SIMULAR ATÉ ESTA DATA</Button></>:<p>Escolha um dia futuro no calendário da temporada atual.</p>}
            {confirmTarget&&canSimulate&&<div className="cc-date-confirm" role="dialog" aria-label="Confirmar simulação"><b>Simular até {selectedCalendarDate.split("-").reverse().join("/")}?</b><p>Você não poderá escolher os resultados das partidas simuladas. O progresso será salvo automaticamente.</p><div><Button variant="outline" onClick={()=>setConfirmTarget(false)}>Voltar</Button><Button onClick={()=>{setConfirmTarget(false);onSimulateUntil(selectedCalendarDate);}}>CONFIRMAR</Button></div></div>}
          </section>}
          <h4 className="cc-calendar-day-title">COMPROMISSOS DO DIA</h4>
          {monthGames.some(f => f.date === selectedCalendarDate) ? <FixtureList career={career} fixtures={monthGames.filter(f => f.date === selectedCalendarDate)} /> : <p className="g-mini">Nenhuma partida marcada para este dia.</p>}
        </div></div> : <FixtureList career={career} fixtures={games} />}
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