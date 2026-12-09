import type { MatchReport } from "@/lib/game/match-report";
import { DEFAULT_TACTICS, tacticalStrength } from "@/lib/game/tactics";
import { playerAttributes } from "@/lib/game/player-traits";
import { useState, useEffect, useRef, useMemo } from "react";
import "./game-redesign.css";
import "../arena.css";
import { ProgressLoading } from "@/components/ui/progress-loading";
import { Trophy, Home, CalendarDays, ListOrdered, Shirt, ArrowLeftRight, Building2, Play, FastForward, SkipForward, Newspaper, Wallet, X, CloudCheck, CloudUpload, RefreshCw, Swords, Briefcase, Coins, LogOut } from "lucide-react";
import { toast } from "sonner";
import { CLUBS, clubById } from "@/lib/game/clubs";
import { dataPackClubCatalog } from "@/lib/game/datapack";
import {
  ensurePotential, eligiblePlayers, disciplineKey, matchEleven, matchLineStrength, advanceDay, advanceToMatch, advanceToSeasonEnd, aiSquad, bestEleven, completeRound, computeTable, createCareer, currentRound,
  ensureFields, money, nextFixture, sellPlayer, squadFromApi, teamRating, type CareerV2, type Player, type Pos, type MatchDiscipline,
} from "@/lib/game/career";
import { Button } from "@/components/ui/button";
import stadiumPhoto from "@/assets/career-stadium.jpg";
import { TacticalEditor } from "./tactical-editor";
import { simulateDetailedMatch } from "@/lib/career/simulation";
import { loadSlotCareer, saveSlotCareer, getSlotSaveStatus, subscribeSlotSave, retrySlotSave, setActiveSlot, type SaveStatus } from "@/lib/game/career-slot-storage";
import { LiveMatch } from "@/components/live-match";
import { liveSeed, liveStorageKey, loadLive } from "@/lib/match/live-lock";
import { ovrTier } from "@/lib/game/ovr-tier";
import { Crest, Onboarding } from "./onboarding";
import { ClubTab } from "./club-tab";
import { WorldMarket } from "./world-market";
import { SeasonTab } from "./season-tab";
import { AcademyTab } from "./academy-tab";
import { TacticsTab } from "./tactics-tab";
import { StaffTab } from "./staff-tab";
import { BuxShop } from "./bux-shop";
import { buffEffect } from "@/lib/game/bux";
import { allFixtures, careerClub, divisionOf, initializeSeason, leaders, seasonFinished, seasonTable, startNextSeason, type Goal } from "@/lib/game/seasons";
import { MENTALITY_LABEL, PERSONALITY_COLOR, PERSONALITY_LABEL } from "@/lib/game/player-traits";

type Tab = "treino" | "inicio" | "elenco" | "tatica" | "equipe" | "calendario" | "tabela" | "mercado" | "financas" | "clube" | "bux";
const DEFAULT_TACTICAL_POINTS = [{x:8,y:50},{x:25,y:16},{x:22,y:38},{x:22,y:62},{x:25,y:84},{x:43,y:28},{x:40,y:50},{x:43,y:72},{x:69,y:18},{x:74,y:50},{x:69,y:82}];
const fmtDate = (d: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "2-digit", month: "short" }) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { ...opts, timeZone: "UTC" });

type Props = { slotId: string | null; userId: string | null };

export function Game({ slotId, userId }: Props) {
  const [career, setCareer] = useState<CareerV2 | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [tab, setTab] = useState<Tab>("inicio");
  const [live, setLive] = useState<CareerV2 | null>(null);
  const [quickResult, setQuickResult] = useState<{home:string;away:string;hg:number;ag:number;star:Player;rating:number;homeXg:number;awayXg:number;homeFormation:string;awayFormation:string;report:ReturnType<typeof simulateUserFixture>;goals:Goal[]}|null>(null);
  const rowId = useRef<string | null>(slotId);
  const [saveState, setSaveState] = useState<SaveStatus>(() => getSlotSaveStatus(slotId, userId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [tab, !!career]);

  useEffect(() => subscribeSlotSave(slotId, userId, () => setSaveState(getSlotSaveStatus(slotId, userId))), [slotId, userId]);
  useEffect(() => {
    const retry = () => { void retrySlotSave(slotId, userId, career).catch(() => {}); };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [slotId, userId, career]);

  useEffect(() => {
    let off = false;
    setLoading(true); setLoadError(null);
    loadSlotCareer(slotId, userId).then((r) => { if (off) return; setCareer(r.career ? ensureFields(r.career) : null); rowId.current = r.rowId ?? slotId ?? null; })
      .catch((error: unknown) => { if (!off) { const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error); setLoadError(detail); toast.error("Não foi possível carregar sua carreira. Seus dados não foram alterados."); } })
      .finally(() => !off && setLoading(false));
    return () => { off = true; };
  }, [slotId, userId, loadAttempt]);

  // Recover the exact running fixture before exposing career actions.
  useEffect(() => {
    if (!career || live) return;
    const nf = nextFixture(career);
    if (nf && loadLive(liveStorageKey(liveSeed(career.season, nf.competition, nf.round, nf.home, nf.away), JSON.stringify([slotId ?? "guest", career.manager, career.clubId])))) setLive(structuredClone(career));
  }, [career, live, slotId]);

  // Clubes adversários são resolvidos sob demanda por aiSquad():
  // primeiro usa o DataPack local e, se não houver elenco, gera um elenco leve.
  // Não dispara consultas em série para todos os clubes ao abrir uma carreira.
  const queueSave = (c: CareerV2) => {
    void saveSlotCareer(slotId, userId, c).then((id) => { rowId.current = id ?? slotId ?? null; }).catch(() => {
      toast.error(userId ? "Carreira guardada neste aparelho. A sincronização será tentada novamente." : "Não foi possível salvar neste aparelho.");
    });
  };

  const update = (c: CareerV2) => {
    setCareer(c);
    queueSave(c);
  };

  const start = async (manager: string, clubId: string) => {
    setBusy(true);
    let real: Player[] | undefined;
    try {
      const club = clubById(clubId);
      const res = await fetch(`/api/football/squad?teamId=${club.apiId}`);
      if (res.ok) { const data = await res.json(); real = squadFromApi(clubId, club.rating, data.players ?? []); }
    } catch { /* fall back to generated squad */ }
    const c = initializeSeason(createCareer(manager, clubId, real));
    queueSave(c);
    setCareer(c); setBusy(false);
  };

  if (loading) return <ProgressLoading title="ABRINDO SUA CARREIRA" description="Carregando seu elenco, temporada e progresso salvo..." />;
  if (loadError) return <div className="g-loading"><div className="g-stack"><p>Não foi possível recuperar sua carreira.</p><pre className="max-w-full whitespace-pre-wrap break-words rounded-md border border-destructive/30 bg-destructive/5 p-3 text-left text-xs">{loadError}</pre><Button onClick={() => setLoadAttempt((n) => n + 1)}><RefreshCw /> Tentar novamente</Button></div></div>;
  if (!career) return <Onboarding onStart={start} busy={busy} userId={userId} />;

  const club = dataPackClubCatalog().find((item) => item.id === career.clubId) ?? clubById(career.clubId);
  const nf = nextFixture(career);
  const matchDay = !!nf && career.date >= nf.date;

  const onAdvance = () => {
    const r = advanceDay(career);
    if (r.blocked) { toast(r.blocked); return; }
    update(r.career);
  };

  const exitCareer = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await saveSlotCareer(slotId, userId, career);
      const status = getSlotSaveStatus(slotId, userId);
      if (userId && (status === "pending" || status === "error")) {
        toast.info("Progresso salvo neste aparelho. A sincronização com a nuvem será retomada quando a conexão voltar.");
      } else {
        toast.success("Progresso salvo! Você saiu da carreira.");
      }
      setActiveSlot(null, userId);
      window.location.replace("/career-select");
    } catch {
      setLeaving(false);
      toast.error("Não foi possível confirmar o salvamento. Tente novamente antes de sair.");
    }
  };

  return (
    <div className="g-app g-shell arena-career">
      <header className="g-top arena-career-bar">
        <Crest club={club} size={42} />
        <div className="g-top-info"><b>{club.name}</b><span>{career.manager} · {fmtDate(career.date, { day: "2-digit", month: "short", year: "numeric" })}</span></div>
        <div className="g-top-season"><span>TEMPORADA</span><b>{career.season}</b></div>
        <div className="g-cash"><Wallet /> {money(career.balance)}</div>
        <Button className="g-exit-career" variant="outline" disabled={leaving} onClick={exitCareer}><LogOut size={16} /><span>{leaving ? "SALVANDO..." : "SALVAR E SAIR"}</span></Button>
      </header>

      <div className="g-workspace arena-workspace">
        <nav className="g-nav g-side-nav arena-departments" aria-label="Navegação da carreira">
          {([["inicio",Home,"Início"],["elenco",Shirt,"Elenco"],["calendario",CalendarDays,"Jogos"],["mercado",ArrowLeftRight,"Mercado"],["clube",Building2,"Clube"]] as const).map(([key,Icon,label])=>{
            const active=tab===key||(key==="elenco"&&["tatica","equipe","treino"].includes(tab))||(key==="calendario"&&tab==="tabela")||(key==="clube"&&["financas","bux"].includes(tab));
            return <Button variant="ghost" key={key} className={active?"on":""} aria-current={active?"page":undefined} onClick={()=>setTab(key)}><Icon/><span>{label}</span>{key==="mercado"&&career.offers.length>0&&<i className="g-badge">{career.offers.length}</i>}</Button>;
          })}
        </nav>

        <div className="g-stage arena-stage">
          <div className="g-save-status" role="status" aria-live="polite">
            <span className={saveState === "saving" ? "is-saving" : ""}>{saveState === "saving" ? <CloudUpload size={14} /> : <CloudCheck size={14} />}</span>
            <span>{saveState === "saving" ? "Salvando alterações…" : saveState === "pending" ? "Salvo no aparelho · sincronização pendente" : saveState === "error" ? "Falha no salvamento" : userId ? "Sincronizado na nuvem" : "Salvo neste aparelho"}</span>
            {(saveState === "pending" || saveState === "error") && <Button variant="ghost" size="icon" title="Tentar salvar novamente" aria-label="Tentar salvar novamente" onClick={() => { if (career) queueSave(career); }}><RefreshCw /></Button>}
          </div>
          <main className="g-main arena-career-content">
            <div className="g-page-heading"><div><span className="g-page-kicker">CENTRAL DO TREINADOR</span><h1>{({ treino: 'Treinamento', inicio: 'Visão geral', calendario: 'Calendário', tabela: 'Calendário', elenco: 'Meu Plantel', mercado: 'Mercado de transferências', clube: 'Diretoria', financas: 'Diretoria', tatica: 'Meu Plantel', equipe: 'Meu Plantel', bux: 'BUX Diário' })[tab]}</h1><p>{club.name} <i /> Temporada {career.season}</p></div><span>SÉRIE {divisionOf(career)}</span></div>
            {tab === "inicio" && <HomeTab career={career} matchDay={matchDay} onAdvance={onAdvance} onSkip={() => update(advanceToMatch(career))} onPlay={() => setLive(structuredClone(career))} onSimulate={() => {
 const simulation=simulateUserFixture(career);
 const score:[number,number]=[simulation.homeGoals,simulation.awayGoals];
 if(nf){
  const next=completeRound(career,score[0],score[1],simulation.goals,undefined,undefined,undefined,simulation.savedReport);
  const fixture=allFixtures(next).find(f=>f.round===nf.round&&f.home===nf.home&&f.away===nf.away&&f.competition===nf.competition&&f.competitionId===nf.competitionId&&f.id===nf.id);
  const goals=fixture?.goals??[];
  const opponentId=nf.home===career.clubId?nf.away:nf.home;
  const candidates=[...matchEleven(career),...bestEleven(aiSquad(career,opponentId),"4-4-2")];
  let state=(career.season+":"+nf.round+":"+nf.home+":"+nf.away+":"+score.join("-")).split("").reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,2166136261);
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const scored=new Map<string,number>(); goals.forEach(g=>scored.set(g.playerId,(scored.get(g.playerId)??0)+1));
  const weighted=candidates.map(p=>({p,weight:Math.max(1,p.rating-45)+(scored.get(p.id)??0)*30+random()*24}));
  const total=weighted.reduce((sum,x)=>sum+x.weight,0);let roll=random()*total;
  const star=weighted.find(x=>(roll-=x.weight)<=0)?.p??candidates[0];
  if (!star) { update(next); return; }
  const starGoals=scored.get(star.id)??0;
  const rating=Math.min(9.8,Math.max(6.1,6.25+(star.rating-65)*0.055+starGoals*0.85+random()*1.05));
  update(next);setQuickResult({home:careerClub(career,nf.home).name,away:careerClub(career,nf.away).name,hg:score[0],ag:score[1],star,rating,homeXg:simulation.homeXg,awayXg:simulation.awayXg,homeFormation:simulation.homeFormation,awayFormation:simulation.awayFormation,report:simulation,goals});
 }
}} onNext={() => { const result = startNextSeason(career); if (result.error) toast.error(result.error); else update(result.career); }} goto={setTab} updateCareer={update} />}
            {(tab === "calendario" || tab === "tabela") && <div style={{display:"grid",gap:24}}><SeasonTab career={career} update={update} calendar /><section style={{display:"grid",gap:12}}><h2 style={{fontSize:20,fontWeight:700}}>Competições</h2><SeasonTab career={career} update={update} /></section></div>}
            
            {(["elenco","equipe","tatica","treino"] as Tab[]).includes(tab) && <div role="tablist" aria-label="Meu Plantel" style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>{([["elenco","Elenco"],["tatica","Tática"],["treino","Treino"],["equipe","Comissão"]] as const).map(([key,label])=><Button key={key} role="tab" aria-selected={tab===key} variant={tab===key?"default":"outline"} onClick={()=>setTab(key)}>{label}</Button>)}</div>}
            {tab === "treino" && <TrainingTab career={career} update={update} />}
            {["clube","financas","bux"].includes(tab)&&<div role="tablist" aria-label="Clube" className="g-club-switch"><Button role="tab" aria-selected={tab!=="bux"} variant="ghost" onClick={()=>setTab("clube")}>Gestão</Button><Button role="tab" aria-selected={tab==="bux"} variant="ghost" onClick={()=>setTab("bux")}>BUX Diário</Button></div>}
            {tab === "elenco" && <SquadTab career={career} update={update} />}
            {tab === "mercado" && <WorldMarket career={career} update={update} />}
            {(tab === "clube" || tab === "financas") && <ClubTab career={career} update={update} userId={userId} initialSub="financas" />}
            {tab === "tatica" && <TacticsTab career={career} update={update} />}
            {tab === "equipe" && <StaffTab career={career} update={update} />}
            {tab === "bux" && <BuxShop career={career} update={update} userId={userId} />}
          </main>
        </div>
      </div>

      {quickResult && <div className="cc-quick-result-overlay"><section className="cc-quick-result"><span className="cc-quick-result-kicker">RESULTADO DA PARTIDA</span><h2>APITO FINAL</h2><div className="cc-quick-result-score"><b>{quickResult.home}</b><strong>{quickResult.hg} <i>×</i> {quickResult.ag}</strong><b>{quickResult.away}</b></div><div className="cc-result-analysis"><div><b>{quickResult.homeXg.toFixed(2)} × {quickResult.awayXg.toFixed(2)}</b><span>xG das finalizações</span></div><div><b>{quickResult.homeFormation} × {quickResult.awayFormation}</b><span>Formações utilizadas</span></div></div><div className="cc-result-stats" aria-label="Estatísticas da partida">
  {([["Finalizações",quickResult.report.home.shots.length,quickResult.report.away.shots.length],["No alvo",quickResult.report.home.target,quickResult.report.away.target],["Força dos titulares",quickResult.report.homeRating.toFixed(1),quickResult.report.awayRating.toFixed(1)],["Expectativa pré-jogo",quickResult.report.homeExpected.toFixed(2),quickResult.report.awayExpected.toFixed(2)]] as const).map(([label,h,a])=><div key={label}><b>{h}</b><span>{label}</span><b>{a}</b></div>)}
 </div><details className="cc-result-details"><summary>Lances e explicação do resultado</summary><p>O motor calcula chances com base no ataque, na defesa adversária, na formação, na energia dos titulares e no mando. Cada finalização tem uma probabilidade de gol. O xG soma essas probabilidades, não garante o placar.</p>{quickResult.goals.map((g,i)=><p key={i}>{g.minute}′ · Gol de {g.player}{g.assist?" · Assistência: "+g.assist:""}</p>)}{!quickResult.goals.length&&<p>Não houve gols.</p>}</details><div className="cc-quick-result-star"><span>CRAQUE DA PARTIDA</span><b>{quickResult.star.name}</b><strong>NOTA {quickResult.rating.toFixed(1)}</strong></div><Button onClick={() => setQuickResult(null)}>CONTINUAR</Button></section></div>}
      {live && <LiveFixture career={live} scope={JSON.stringify([slotId ?? "guest", live.manager, live.clubId])} onDone={(hg, ag, goals, squadState, lineupIds, lineupPositions, playedMinutes, cards, report) => {
        const nextCareer = { ...career, lineupIds, lineupPositions, squad: career.squad.map(p => { const state = squadState.find(x => x.id === p.id); return state ? { ...p, energy: state.energy, injured: state.injured, injuryDays: state.injuryDays } : p; }) };
        update(completeRound(nextCareer, hg, ag, goals, undefined, playedMinutes, cards, report));
      }} onClose={() => setLive(null)} />}
    </div>
  );
}

function simulateUserFixture(career: CareerV2) {
  const nf=nextFixture(career);
  const ownHome=nf?.home===career.clubId;
  const homeFormation=ownHome?career.formation:"4-4-2",awayFormation=ownHome?"4-4-2":career.formation;
  const home=ownHome?matchEleven(career):bestEleven(nf?aiSquad(career,nf.home):[],homeFormation);
  const away=ownHome?bestEleven(nf?aiSquad(career,nf.away):[],awayFormation):matchEleven(career);
  const tactics={...DEFAULT_TACTICS,...career.teamTactics,formation:career.formation};
  const rival={...DEFAULT_TACTICS,formation:"4-4-2" as const};
  const hT=ownHome?tactics:rival,aT=ownHome?rival:tactics;
  const energy=(players:Player[])=>players.reduce((n,p)=>n+(p.energy??100),0)/Math.max(1,players.length);
  const h=tacticalStrength(matchLineStrength(home,homeFormation),hT,aT,energy(home)),a=tacticalStrength(matchLineStrength(away,awayFormation),aT,hT,energy(away));
  const seed=`${career.season}:${nf?.competitionId??nf?.competition}:${nf?.round}:${nf?.home}:${nf?.away}`;
  const result=simulateDetailedMatch(h.overall,a.overall,seed,{home:h,away:a});
  const goals:Goal[]=[];
  if(nf)for(const side of ["home","away"] as const){
    const xi=(side==="home"?home:away).filter(p=>p.pos!=="GOL");
    const weighted=xi.flatMap(p=>Array(p.pos==="ATA"?5:p.pos==="MEI"?3:1).fill(p) as Player[]);
    for(const shot of result[side].shots.filter(s=>s.outcome==="goal")){
      const hash=[...seed+":"+side+":"+shot.minute+":"+goals.length].reduce((n,ch)=>(Math.imul(n,31)+ch.charCodeAt(0))>>>0,0);
      const scorer=weighted[hash%weighted.length];if(!scorer)continue;
      const options=xi.filter(p=>p.id!==scorer.id);
      const assist=hash%4!==0?options[(hash>>>8)%options.length]:undefined;
      goals.push({clubId:nf[side],playerId:scorer.id,player:scorer.name,minute:shot.minute,...(assist?{assistId:assist.id,assist:assist.name}:{})});
    }
  }
  const savedReport:MatchReport={version:1,mode:"quick",home:{shots:result.home.shots.length,target:result.home.target,xg:result.homeXg,formation:homeFormation,rating:result.homeRating,expected:result.homeExpected,saves:result.away.target-result.awayGoals},away:{shots:result.away.shots.length,target:result.away.target,xg:result.awayXg,formation:awayFormation,rating:result.awayRating,expected:result.awayExpected,saves:result.home.target-result.homeGoals},shots:[...result.home.shots.map(s=>({...s,side:"home" as const})),...result.away.shots.map(s=>({...s,side:"away" as const}))].sort((a,b)=>a.minute-b.minute)};
  return {...result,homeFormation,awayFormation,savedReport,goals:goals.sort((a,b)=>a.minute-b.minute)};
}
function LiveFixture({ career, scope, onDone, onClose }: { career: CareerV2; scope: string; onDone: (hg: number, ag: number, goals: Goal[], squadState: {id:string;energy:number;injured:boolean;injuryDays:number}[], lineupIds: string[], lineupPositions:Record<string,{x:number;y:number}>,playedMinutes?:Record<string,number>,cards?:MatchDiscipline,report?:MatchReport) => void; onClose: () => void }) {
  const nf = nextFixture(career);
  const done = useRef(false);
  if (!nf) return null;
  const isHome = nf.home === career.clubId;
  const home = careerClub(career, nf.home), away = careerClub(career, nf.away);
  const order = (sq: Player[], formation: CareerV2['formation'], manualIds?: string[]) => { const manual = (manualIds ?? []).map(id => sq.find(p => p.id === id)).filter((p): p is Player => !!p && !p.injured); const xi = manual.length === 11 ? manual : bestEleven(sq.filter(p=>!p.injured), formation); return [...xi, ...sq.filter(p => !xi.includes(p)).sort((a,b) => b.rating-a.rating).slice(0,7)]; };
  const hs = isHome ? eligiblePlayers(career) : aiSquad(career,nf.home), as = isHome ? aiSquad(career,nf.away) : eligiblePlayers(career);
  const fx = buffEffect(career.buxBuffs ?? [], career.date);
  const boost = fx.energyDrainMult < 1 || fx.halftimeEnergyBonus > 0 ? { energyDrainMult: fx.energyDrainMult, halftimeEnergyBonus: fx.halftimeEnergyBonus } : undefined;
  return <LiveMatch
    home={{ name: home.name, short: home.short, color: home.color, color2: home.color2, rating: teamRating(hs) }}
    away={{ name: away.name, short: away.short, color: away.color, color2: away.color2, rating: teamRating(as) }}
    homeSquad={order(hs,isHome ? career.formation : '4-4-2',isHome?career.lineupIds:undefined)} awaySquad={order(as,isHome ? '4-4-2' : career.formation,!isHome?career.lineupIds:undefined)}
    homeFormation={isHome ? career.formation : '4-4-2'} awayFormation={isHome ? '4-4-2' : career.formation} {...(career.lineupPositions ? isHome ? { homePositions: career.lineupPositions } : { awayPositions: career.lineupPositions } : {})} managedSide={isHome ? 'home' : 'away'}
    tactics={{...DEFAULT_TACTICS,...career.teamTactics,formation:career.formation}}
    {...(boost ? { boost } : {})}
    seed={liveSeed(career.season, nf.competition, nf.round, nf.home, nf.away)}
    storageKey={liveStorageKey(liveSeed(career.season, nf.competition, nf.round, nf.home, nf.away), scope)}
    onFinish={(score) => { if (done.current) return; done.current = true; onDone(score.home,score.away,score.goals.map(g => ({ ...g, clubId: g.side === 'home' ? nf.home : nf.away })), score.squad,score.lineupIds,score.positions,score.playedMinutes,score.cards,score.report); }} onClose={onClose}
  />;
}


function MatchPreGame({career,fixture,onBack,onPlay,onSimulate,updateCareer}:{career:CareerV2;fixture:NonNullable<ReturnType<typeof nextFixture>>;onBack:()=>void;onPlay:()=>void;onSimulate:()=>void;updateCareer:(c:CareerV2)=>void}){
 const home=careerClub(career,fixture.home),away=careerClub(career,fixture.away);
 const homeSquad=fixture.home===career.clubId?eligiblePlayers(career):aiSquad(career,fixture.home);
 const awaySquad=fixture.away===career.clubId?eligiblePlayers(career):aiSquad(career,fixture.away);
 const homeManual=fixture.home===career.clubId?(career.lineupIds??[]).filter(id=>!homeSquad.find(p=>p.id===id)?.injured):[]; const homeXI=homeManual.length===11?homeManual.map(id=>homeSquad.find(p=>p.id===id)).filter((p):p is Player=>!!p):bestEleven(homeSquad,fixture.home===career.clubId?career.formation:"4-4-2");
 const awayManual=fixture.away===career.clubId?(career.lineupIds??[]).filter(id=>!awaySquad.find(p=>p.id===id)?.injured):[]; const awayXI=awayManual.length===11?awayManual.map(id=>awaySquad.find(p=>p.id===id)).filter((p):p is Player=>!!p):bestEleven(awaySquad,fixture.away===career.clubId?career.formation:"4-4-2");
 const Lineup=({players,clubName}:{players:Player[];clubName:string})=><div className="cc-pregame-team"><h3>{clubName}</h3>{players.map((p,i)=><div key={p.id}><span>{i+1}</span><b>{p.name}</b><small>{p.pos}</small><strong>{p.rating}</strong></div>)}</div>;
 return <section className="cc-pregame">
  <div className="cc-pregame-head"><button onClick={onBack}>← VOLTAR</button><span>PRÉ-JOGO · {fixture.competition==="cup"?"COPA":"CAMPEONATO"}</span><small>{fmtDate(fixture.date)}</small></div>
  <div className="cc-pregame-versus"><div><Crest club={home} size={58}/><b>{home.name}</b><small>{fixture.home===career.clubId?"MANDANTE":"VISITANTE"}</small></div><strong>VS</strong><div><Crest club={away} size={58}/><b>{away.name}</b><small>{fixture.away===career.clubId?"SEU CLUBE":"ADVERSÁRIO"}</small></div></div>
  <div className="cc-pregame-lineups">
   <div className="cc-pregame-edit"><h3>ESCALAÇÃO · {home.name}</h3>{fixture.home===career.clubId?<TacticalEditor title={home.name+" · "+career.formation} players={homeXI.map(p=>({id:p.id,name:p.name,pos:p.pos,rating:p.rating,...(p.stamina === undefined ? {} : {stamina:p.stamina}),...(p.energy === undefined ? {} : {energy:p.energy}),...(p.injured === undefined ? {} : {injured:p.injured})}))} bench={eligiblePlayers(career).filter(p=>!homeXI.some(x=>x.id===p.id)).map(p=>({id:p.id,name:p.name,pos:p.pos,rating:p.rating,...(p.stamina === undefined ? {} : {stamina:p.stamina}),...(p.energy === undefined ? {} : {energy:p.energy}),...(p.injured === undefined ? {} : {injured:p.injured})}))} {...(career.lineupPositions ? {positions:career.lineupPositions} : {})} onMove={(id,point)=>updateCareer({...career,lineupPositions:{...(career.lineupPositions??{}),[id]:point}})} onSwap={(a,b)=>{const pos={...(career.lineupPositions??{})};const pa=pos[a]??DEFAULT_TACTICAL_POINTS[homeXI.findIndex(p=>p.id===a)]??{x:50,y:50},pb=pos[b]??DEFAULT_TACTICAL_POINTS[homeXI.findIndex(p=>p.id===b)]??{x:50,y:50};pos[a]=pb;pos[b]=pa;updateCareer({...career,lineupPositions:pos});}} onSubstitute={(outId,inId)=>updateCareer({...career,lineupIds:homeXI.map(p=>p.id===outId?inId:p.id)})}/>:<Lineup players={homeXI} clubName={home.name}/>}</div>
   <div className="cc-pregame-edit"><h3>ESCALAÇÃO · {away.name}</h3>{fixture.away===career.clubId?<TacticalEditor title={away.name+" · "+career.formation} players={awayXI.map(p=>({id:p.id,name:p.name,pos:p.pos,rating:p.rating,...(p.stamina === undefined ? {} : {stamina:p.stamina}),...(p.energy === undefined ? {} : {energy:p.energy}),...(p.injured === undefined ? {} : {injured:p.injured})}))} bench={eligiblePlayers(career).filter(p=>!awayXI.some(x=>x.id===p.id)).map(p=>({id:p.id,name:p.name,pos:p.pos,rating:p.rating,...(p.stamina === undefined ? {} : {stamina:p.stamina}),...(p.energy === undefined ? {} : {energy:p.energy}),...(p.injured === undefined ? {} : {injured:p.injured})}))} {...(career.lineupPositions ? {positions:career.lineupPositions} : {})} onMove={(id,point)=>updateCareer({...career,lineupPositions:{...(career.lineupPositions??{}),[id]:point}})} onSwap={(a,b)=>{const pos={...(career.lineupPositions??{})};const pa=pos[a]??DEFAULT_TACTICAL_POINTS[awayXI.findIndex(p=>p.id===a)]??{x:50,y:50},pb=pos[b]??DEFAULT_TACTICAL_POINTS[awayXI.findIndex(p=>p.id===b)]??{x:50,y:50};pos[a]=pb;pos[b]=pa;updateCareer({...career,lineupPositions:pos});}} onSubstitute={(outId,inId)=>updateCareer({...career,lineupIds:awayXI.map(p=>p.id===outId?inId:p.id)})}/>:<Lineup players={awayXI} clubName={away.name}/>}</div>
  </div>
  <div className="cc-pregame-actions"><Button className="g-btn g-btn-play" onClick={onPlay}><Play/> JOGAR</Button><Button variant="outline" onClick={onSimulate}><FastForward/> SIMULAR PARTIDA</Button></div>
 </section>;
}

function HomeTab({ career, matchDay, onAdvance, onSkip, onPlay, onSimulate, onNext, goto, updateCareer }: { career: CareerV2; updateCareer:(c:CareerV2)=>void; matchDay: boolean; onAdvance: () => void; onSkip: () => void; onPlay: () => void; onSimulate: () => void; onNext: () => void; goto: (t: Tab) => void }) {
  const [showPreMatch, setShowPreMatch] = useState(false);
  const nf = nextFixture(career);
  const table = seasonTable(career);
  const pos = table.findIndex((r) => r.clubId === career.clubId) + 1;
  const row = table[pos - 1];
  const clubFixtures = allFixtures(career)
    .filter((f) => f.hg != null && f.ag != null && f.home!=="BYE" && f.away!=="BYE" && (f.home === career.clubId || f.away === career.clubId))
    .sort((a, b) => a.date.localeCompare(b.date));
  const recent = clubFixtures.slice(-5);
  const played = clubFixtures.length;
  const wins = clubFixtures.filter((f) => (f.home === career.clubId ? f.hg! > f.ag! : f.ag! > f.hg!)).length;
  const draws = clubFixtures.filter((f) => f.hg === f.ag).length;
  const losses = played - wins - draws;
  const goalsFor = clubFixtures.reduce((sum, f) => sum + (f.home === career.clubId ? f.hg! : f.ag!), 0);
  const goalsAgainst = clubFixtures.reduce((sum, f) => sum + (f.home === career.clubId ? f.ag! : f.hg!), 0);
  const winRate = played ? Math.round((wins * 3 + draws) / (played * 3) * 100) : 0;
  const days = nf ? Math.round((+new Date(nf.date) - +new Date(career.date)) / 86400000) : 0;
  if (showPreMatch && nf) {
    return <MatchPreGame career={career} fixture={nf} updateCareer={updateCareer} onBack={() => setShowPreMatch(false)} onPlay={() => { setShowPreMatch(false); onPlay(); }} onSimulate={() => { setShowPreMatch(false); onSimulate(); }} />;
  }
  return (
    <div className="g-dashboard-grid">
      <div className="g-dashboard-main">
      {nf ? (
        <section className="g-hero g-match-feature">
          <img className="g-match-photo" src={stadiumPhoto} alt="Estádio ilustrativo de futebol sob os refletores" width={1280} height={720} />
          <div className="g-match-eyebrow"><span>PRÓXIMO CONFRONTO</span><small>PARTIDA SIMULADA</small></div>
          <div className="g-hero-meta"><span>{nf.competition === "cup" ? "COPA SIMULADA" : (nf.competitionName ?? `SÉRIE ${divisionOf(career)}`)} · RODADA {nf.round}</span><span>{fmtDate(nf.date)}</span></div>
          <div className="g-vs">
            <div><Crest club={careerClub(career,nf.home)} size={64} /><b>{careerClub(career,nf.home).name}</b></div>
            <i>VS</i>
            <div><Crest club={careerClub(career,nf.away)} size={64} /><b>{careerClub(career,nf.away).name}</b></div>
          </div>
          <p className="g-hero-sub">{nf.home === career.clubId ? `Em casa · ${careerClub(career,nf.home).stadium}` : `Fora · ${careerClub(career,nf.home).stadium}`}</p>
          {matchDay ? (
            <div className="g-stack"><Button className="g-btn g-btn-big g-btn-play" onClick={() => setShowPreMatch(true)}><Play /> JOGAR PARTIDA</Button></div>
          ) : (
            <div className="g-row g-next-match-actions">
              <Button className="g-btn g-btn-play" onClick={onSkip}><FastForward /> IR AO PRÓXIMO JOGO</Button><Button variant="ghost" onClick={onAdvance}>+1 dia</Button>
              <div className="g-days-until-match"><span>PRÓXIMA PARTIDA EM</span><b>{days} {days === 1 ? "DIA" : "DIAS"}</b></div>
            </div>
          )}
        </section>
      ) : (
        <section className="g-hero cc-season-finale"><Trophy size={36}/><h2 className="g-title">{seasonFinished(career) ? "TEMPORADA ENCERRADA" : "RETA FINAL DO CAMPEONATO"}</h2><p className="g-hero-sub">Série {divisionOf(career)} · {pos}º lugar · {row?.pts ?? 0} pontos.</p>{seasonFinished(career) ? <>
  <div className="cc-season-awards"><div><small>CAMPEÃO DA DIVISÃO</small>{table[0]&&<><Crest club={careerClub(career,table[0].clubId)} size={48}/><b>{careerClub(career,table[0].clubId).name}</b></>}</div><div><small>SEU CLUBE</small><strong>{pos}º</strong><b>{row?.pts??0} pontos</b></div></div>
  <p>{played} partidas · {wins} vitórias · {draws} empates · {losses} derrotas</p><p>Gols: {goalsFor} marcados, {goalsAgainst} sofridos · Caixa: {money(career.balance)}</p>
  <h3>Destaques da divisão</h3>{leaders(allFixtures(career).filter(f=>f.competition!=="cup"&&(f.division??f.competitionId??"A")===divisionOf(career))).slice(0,3).map(p=><p key={p.playerId}>{p.player} · {p.goals} gols · {p.assists} assistências</p>)}
  <Button variant="outline" onClick={()=>goto("tabela")}>Ver classificação final</Button><Button className="g-btn g-btn-play" onClick={onNext}>INICIAR TEMPORADA {Number(career.season) + 1}</Button>
 </> : <><p>Seu clube não tem mais partidas agendadas. Finalize os jogos restantes e processe o calendário normal, incluindo salários e contratos.</p><Button className="g-btn g-btn-play" onClick={()=>updateCareer(advanceToSeasonEnd(career))}><FastForward /> CONCLUIR JOGOS RESTANTES</Button><Button variant="ghost" onClick={onAdvance}>Avançar um dia</Button></>}</section>
      )}

      </div>
      <aside className="g-dashboard-rail">
      <section className="cc-home-scoreboard" aria-label="Situação do clube">
        <button onClick={()=>goto("tabela")}><small>CLASSIFICAÇÃO · LIGA</small><strong>{pos>0?pos+"º":"—"}</strong><span>{row?.pts??0} pts · {row?.p??0} jogos</span></button>
        <button onClick={()=>goto("clube")}><small>CAIXA</small><strong>{money(career.balance)}</strong><span>Gerenciar clube</span></button>
      </section>
      <p className="cc-home-season-line">Todas as competições · {played} jogos ({clubFixtures.filter(f=>f.competition==="cup").length} de copa) · {wins}V {draws}E {losses}D · {goalsFor}–{goalsAgainst} gols · {winRate}% dos pontos</p>
      <section className="g-card g-form-section">
        <h3 className="g-h"><Trophy /> MOMENTO DA EQUIPE</h3>
        <div className="g-form-strip">{recent.length ? recent.map((f, i) => {
          const own = (f.home === career.clubId ? f.hg : f.ag) ?? 0, rival = (f.home === career.clubId ? f.ag : f.hg) ?? 0;
          const result = own > rival ? "V" : own < rival ? "D" : "E";
          return <div key={f.id ?? i}><span className={`g-res g-res-${result}`}>{result}</span><b>{own}–{rival}</b><small>{careerClub(career, f.home === career.clubId ? f.away : f.home).short}</small></div>;
        }) : <p className="g-mini">A temporada está começando.</p>}</div>
        <Button variant="ghost" className="g-inline-link" onClick={() => goto("calendario")}>VER CALENDÁRIO <CalendarDays /></Button>
      </section>
      <section className="g-card g-home-news">
        <h3 className="g-h"><Newspaper /> BASTIDORES DO CLUBE</h3>
        <ul className="g-news">
          {career.news.slice(0, 3).map((n) => (
            <li key={n.id} className={`g-news-${n.kind}`}><details><summary><b>{n.title}</b></summary><p>{n.body}</p><span>{fmtDate(n.date)}</span></details></li>
          ))}
        </ul>
      </section>
      </aside>
    </div>
  );
}

const POS_ORDER: Pos[] = ["GOL", "DEF", "MEI", "ATA"];

function SquadTab({ career, update }: { career: CareerV2; update: (c: CareerV2) => void }) {
  const manualXI = (career.lineupIds ?? []).map(id => career.squad.find(p => p.id === id)).filter((p): p is Player => !!p);
  const xi = manualXI.length === 11 ? manualXI : bestEleven(career.squad, career.formation);
  const [sel, setSel] = useState<Player | null>(null);
  const [movePlayerId, setMovePlayerId] = useState<string | null>(null);
  const [view, setView] = useState<"pro" | "base">("pro");
  const sorted = [...career.squad].sort((a, b) => POS_ORDER.indexOf(a.pos) - POS_ORDER.indexOf(b.pos) || b.rating - a.rating);
  const toggle = (
    <div className="g-seg">
      <Button variant="ghost" className={view === "pro" ? "on" : ""} onClick={() => setView("pro")}>PROFISSIONAL</Button>
      <Button variant="ghost" className={view === "base" ? "on" : ""} onClick={() => setView("base")}>BASE{(career.academy?.prospects.length ?? 0) > 0 && <i className="g-dot" />}</Button>
    </div>
  );
  if (view === "base") return <div className="g-stack">{toggle}<AcademyTab career={career} update={update} /></div>;
  return (
    <div className="g-stack">
      {toggle}
      <section className="g-card">
        <h3 className="g-h"><Shirt /> FORMAÇÃO · FORÇA {teamRating(xi, career.formation)}</h3>
        <p className="g-lineup-hint">Monte seu time: arraste para trocar posições. No celular, abra um titular, toque em MOVER NO CAMPO e depois escolha quem vai trocar de posição.</p>
        <div className="g-seg">
          {(["4-3-3", "4-4-2", "3-5-2", "5-3-2"] as const).map((f) => <Button variant="ghost" key={f} className={career.formation === f ? "on" : ""} onClick={() => update({ ...career, formation: f })}>{f}</Button>)}
        </div>
        <TacticalEditor title={clubById(career.clubId).name+" · "+career.formation} players={xi.map(p=>({id:p.id,name:p.name,pos:p.pos,rating:p.rating,...(p.stamina === undefined ? {} : {stamina:p.stamina}),...(p.energy === undefined ? {} : {energy:p.energy}),...(p.injured === undefined ? {} : {injured:p.injured})}))} bench={career.squad.filter(p=>!xi.some(x=>x.id===p.id)).map(p=>({id:p.id,name:p.name,pos:p.pos,rating:p.rating,...(p.stamina === undefined ? {} : {stamina:p.stamina}),...(p.energy === undefined ? {} : {energy:p.energy}),...(p.injured === undefined ? {} : {injured:p.injured})}))} {...(career.lineupPositions ? {positions:career.lineupPositions} : {})} onMove={(id,point)=>update({...career,lineupPositions:{...(career.lineupPositions??{}),[id]:point}})} onSwap={(a,b)=>{const pos={...(career.lineupPositions??{})};const pa=pos[a]??DEFAULT_TACTICAL_POINTS[xi.findIndex(p=>p.id===a)]??{x:50,y:50},pb=pos[b]??DEFAULT_TACTICAL_POINTS[xi.findIndex(p=>p.id===b)]??{x:50,y:50};pos[a]=pb;pos[b]=pa;update({...career,lineupPositions:pos});}} onSubstitute={(outId,inId)=>update({...career,lineupIds:xi.map(p=>p.id===outId?inId:p.id)})}/>
      </section>
      <section className="g-card">
        <ul className="g-players">
          {sorted.map((p) => (
            <li key={p.id}>
              <Button variant="ghost" draggable onDragStart={(e) => e.dataTransfer.setData("text/player-id",p.id)} onClick={() => setSel(p)} className={xi.includes(p) ? "g-starter" : ""}>
                <span className={`g-pos-tag g-pos-${p.pos}`}>{p.pos}</span>
                <b>{p.name}{p.academy && <em className="g-tag-base">BASE</em>}</b><small>{p.age}a</small>
                <span className={`g-ovr fcm-${ovrTier(p.rating)}`}>{p.rating}</span>
              </Button>
            </li>
          ))}
        </ul>
      </section>
      {sel && (
        <PlayerSheet player={sel} onClose={() => setSel(null)} actions={
          <>
          {xi.includes(sel) && <Button variant="outline" className="g-btn" onClick={() => { setMovePlayerId(sel.id); setSel(null); }}>MOVER NO CAMPO</Button>}
          <Button variant="outline" className="g-btn" disabled={xi.includes(sel)} onClick={() => { const same=xi.filter(p=>p.pos===sel.pos).sort((a,b)=>a.rating-b.rating); const outgoing=same[0]??[...xi].sort((a,b)=>a.rating-b.rating)[0]; if(!outgoing)return; update({...career,lineupIds:xi.map(p=>p.id===outgoing.id?sel.id:p.id)}); setSel(null); toast.success(sel.name+" entrou no time titular"); }}>COLOCAR NO TIME</Button>
          <Button variant="ghost" className="g-btn g-btn-danger" onClick={() => {
            const fee = Math.round(sel.value * 0.8);
            if (!confirm(`Vender ${sel.name} por ${money(fee)} agora? (propostas de clubes costumam pagar mais)`)) return;
            const r = sellPlayer(career, sel.id, fee);
            if (r.error) toast.error(r.error); else { update(r.career); toast.success(`${sel.name} vendido por ${money(fee)}`); setSel(null); }
          }}>VENDER JÁ · {money(Math.round(sel.value * 0.8))}</Button>
          </>
        } />
      )}
    </div>
  );
}

function PlayerSheet({ player, onClose, actions, from }: { player: Player; onClose: () => void; actions: React.ReactNode; from?: string }) {
  const t = player.traits;
  const a=playerAttributes(player);
  return (
    <div className="g-sheet-bg" onClick={onClose}>
      <div className="g-sheet" onClick={(e) => e.stopPropagation()}>
        <Button variant="ghost" className="g-sheet-x" onClick={onClose} aria-label="Fechar"><X /></Button>
        <div className="g-card-player">
          <span className={`g-ovr g-ovr-big fcm-${ovrTier(player.rating)}`}>{player.rating}</span>
          <span className={`g-pos-tag g-pos-${player.pos}`}>{player.pos}</span>
          <h3>{player.name}</h3>
          <p>{player.age} anos{from ? ` · ${from}` : ""}{t && ` · ${PERSONALITY_LABEL[t.personality]}`}</p>
        </div>
        <div className="g-facts">
          <div><span>Valor</span><b>{player.value ? money(player.value) : "Livre"}</b></div>
          <div><span>Salário/mês</span><b>{money(player.wage)}</b></div>
          <div><span>Stamina</span><b>{player.stamina ?? 75}/99</b></div>
          <div><span>Energia atual</span><b>{Math.round(player.energy ?? 100)}%</b></div>
          {Object.entries(player.discipline??{}).filter(([,value])=>value.ban>0).map(([key,value])=><div key={key}><span>Suspensão · {key}</span><b>{value.ban} jogo(s)</b></div>)}<div><span>Condição física</span><b>{player.injured ? `Lesionado · ${player.injuryDays ?? 1} dias` : "Disponível"}</b></div>
          {t && (
            <>
              <div><span>Personalidade</span><b style={{ color: PERSONALITY_COLOR[t.personality] }}>{PERSONALITY_LABEL[t.personality]}</b></div>
              <div><span>Mentalidade</span><b>{MENTALITY_LABEL[t.mentality]}</b></div>
              <div><span>Consistência</span><b>{t.consistency}</b></div>
              <div><span>Liderança</span><b>{t.leadership}</b></div>
              <div><span>QI tático</span><b>{t.tacticalIQ}</b></div>
              <div><span>Experiência</span><b>{t.experience}</b></div>
              <div><span>Moral</span><b className={t.morale >= 70 ? "g-pos-v" : t.morale <= 40 ? "g-neg-v" : ""}>{t.morale}</b></div>
              <div><span>Condicionamento</span><b className={t.fitness >= 70 ? "g-pos-v" : t.fitness <= 40 ? "g-neg-v" : ""}>{t.fitness}</b></div>
            </>
          )}
        </div>
        <h4>Atributos simulados · 1–99</h4><div className="g-facts">{([["Velocidade",a.pace],["Passe",a.passing],["Finalização",a.finishing],["Desarme",a.tackling],["Visão",a.vision],["Controle",a.control],["Força",a.strength],["Posicionamento",a.positioning],["Compostura",a.composure],...(player.pos==="GOL"?[["Reflexos",a.reflexes],["Segurança",a.handling]]:[])] as [string,number][]).map(([label,value])=><div key={label}><span>{label}</span><b>{value}</b></div>)}</div>
        {actions}
      </div>
    </div>
  );
}

function TrainingTab({career,update}:{career:CareerV2;update:(c:CareerV2)=>void}) {
 const [selected,setSelected]=useState<string[]>(()=>career.trainingFocus??[]);
 const focus=career.trainingFocus??[];
 const [intensity,setIntensity]=useState<NonNullable<CareerV2["trainingIntensity"]>>(career.trainingIntensity??"normal");
 return <div className="g-stack"><h2>Desenvolvimento individual</h2><p>Selecione até cinco jogadores para receber treinamento focado durante a semana.</p><label>Carga de treino <select value={intensity} onChange={e=>setIntensity(e.target.value as typeof intensity)}><option value="recovery">Recuperação</option><option value="normal">Normal</option><option value="high">Intensiva</option></select></label><p className="g-mini">Carga intensiva aumenta o XP, mas reduz a recuperação de energia. Recuperação reduz a carga.</p><Button onClick={()=>update({...career,trainingFocus:selected,trainingIntensity:intensity})}>Salvar plano de treinamento</Button><p>{focus.length} jogadores em treinamento focado</p>{career.squad.map(raw=>{const p=ensurePotential(raw);return <div key={p.id} className="g-tile"><label><input type="checkbox" checked={selected.includes(p.id)} onChange={e=>setSelected(old=>e.target.checked?[...old,p.id].slice(0,5):old.filter(id=>id!==p.id))}/> {p.name} · {p.age} anos · {p.pos}</label><b>GER {p.rating} / POT {p.potential}</b><progress max={100} value={p.developmentXP??0}/><small>{p.minutesPlayed??0} min em partidas · {p.trainingMinutes??0} min de treino · {p.trainingSessions??0} sessões</small><small>{p.rating>=p.potential!?"Potencial atingido":`Evolução: ${Math.floor(p.developmentXP??0)} / 100 XP para +1 GER`}</small></div>})}</div>;
}
