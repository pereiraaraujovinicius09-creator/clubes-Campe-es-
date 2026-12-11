import type { MatchReport } from "@/lib/game/match-report";
import { DEFAULT_TACTICS, tacticalStrength } from "@/lib/game/tactics";
import { playerAttributes } from "@/lib/game/player-traits";
import { useState, useEffect, useRef, useMemo } from "react";
import "./game-redesign.css";
import "./career-premium.css";
import "./fc-inspired.css";
import "./departments-next.css";
import "./football-compact.css";
import {SeasonOverview} from "./season-overview";
import {CAREER_GROUPS,activeCareerSection,CONSOLE_HUB_TABS,consoleHubSection,type MenuDestination} from "@/lib/game/career-navigation";
import { useNavigate } from "@tanstack/react-router";
import { confirmAction } from "@/lib/platform-services";
import { motion, useReducedMotion } from "motion/react";
import { SquadOffice } from "./squad-office";
import { ManagerAvatar } from "./manager-avatar";
import { managerProfile } from "@/lib/game/manager-profile";

import { ProgressLoading } from "@/components/ui/progress-loading";
import {PacedMatch} from "./paced-match";
import {simulateUserFixture} from "@/lib/game/user-fixture";
import { Trophy, Home, CalendarDays, ListOrdered, Menu, ChevronRight, Search, Users as UsersIcon, Shirt, ArrowLeftRight, Building2, Play, FastForward, SkipForward, Newspaper, Wallet, X, CloudCheck, CloudUpload, RefreshCw, Swords, Briefcase, Coins, LogOut } from "lucide-react";
import { toast } from "sonner";
import { CLUBS, clubById } from "@/lib/game/clubs";
import { dataPackClubCatalog } from "@/lib/game/datapack";
import {
  eligiblePlayers, disciplineKey, matchEleven, matchLineStrength, advanceDay, advanceToMatch, advanceCalendarPaced, simulateUntilDate, advanceToSeasonEndAsync, aiSquad, bestEleven, completeRound, computeTable, createCareer, currentRound,
  ensureFields, money, nextFixture, nextHomeFixture, gateIncome, sellPlayer, squadFromApi, teamRating, type CareerV2, type Player, type Pos, type MatchDiscipline,
} from "@/lib/game/career";
import { Button } from "@/components/ui/button";
import stadiumPhoto from "@/assets/career-stadium.jpg";
import { TacticalEditor } from "./tactical-editor";
import {normalizeFormation} from "@/lib/game/player-positions";
import {lineupCoordinates,swapLineup,substituteLineup} from "@/lib/game/lineup-office";
import { simulateDetailedMatch } from "@/lib/career/simulation";
import { loadSlotCareer, saveSlotCareer, getSlotSaveStatus, subscribeSlotSave, retrySlotSave, setActiveSlot, type SaveStatus } from "@/lib/game/career-slot-storage";
import { LiveMatch } from "@/components/live-match";
import { liveSeed, liveStorageKey, loadLive } from "@/lib/match/live-lock";
import { ovrTier } from "@/lib/game/ovr-tier";
import { Crest } from "./onboarding";
import { ClubTab,ClubNews } from "./club-tab";
import {clubNews} from "@/lib/game/club-news";
import { WorldMarket } from "./world-market";
import { SeasonTab } from "./season-tab";
import {queueMoments,dismissMoment} from "@/lib/game/career-moments";
import {MomentScene} from "./career-moments";
import {LifeSummary,LifeOffice,ScoutBrief} from "./club-life";
import {PerformanceCenter,PerformanceEntry} from "./performance-center";
import {PlanningEntry,PlanningOffice} from "./club-planning";
import {supportersFor} from "@/lib/game/supporters";
import { AcademyTab } from "./academy-tab";
import { TacticsTab } from "./tactics-tab";
import { TrainingTab } from "./training-tab";
import { StaffTab } from "./staff-tab";
import { BuxShop } from "./bux-shop";
import { buffEffect } from "@/lib/game/bux";
import { allFixtures, careerClub, divisionOf, initializeSeason, leaders, seasonFinished, seasonTable, startNextSeasonAsync, type Goal } from "@/lib/game/seasons";
import { MENTALITY_LABEL, PERSONALITY_COLOR, PERSONALITY_LABEL } from "@/lib/game/player-traits";

type Tab = "condicao" | "base" | "menu" | "planejamento" | "desempenho" | "projeto" | "plantel" | "gestao" | "temporada" | "manager" | "treino" | "inicio" | "elenco" | "tatica" | "equipe" | "calendario" | "tabela" | "mercado" | "financas" | "clube" | "bux" | "noticias" | "estadio" | "escalacao";
const DEFAULT_TACTICAL_POINTS = [{x:8,y:50},{x:25,y:16},{x:22,y:38},{x:22,y:62},{x:25,y:84},{x:43,y:28},{x:40,y:50},{x:43,y:72},{x:69,y:18},{x:74,y:50},{x:69,y:82}];
const fmtDate = (d: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "2-digit", month: "short" }) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { ...opts, timeZone: "UTC" });

type Props = { slotId: string | null; userId: string | null };

export function Game({ slotId, userId }: Props) {
  const navigate=useNavigate();
  const reducedMotion = useReducedMotion();
  const [career, setCareer] = useState<CareerV2 | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyKind,setBusyKind]=useState<"season"|"calendar"|"date"|"new-season">("season");
  const cancelCalendar=useRef(false);
  const [dateTarget,setDateTarget]=useState("");
  const [transitionStage,setTransitionStage]=useState("Preparando nova temporada");
  const [dateMatches,setDateMatches]=useState(0);
  const [quickSimulation,setQuickSimulation]=useState<ReturnType<typeof simulateUserFixture>|null>(null);
  const quickCompleting=useRef(false);
  const [closingProgress,setClosingProgress]=useState({date:"",remaining:0,days:0,percent:0});
  const finishing=useRef(false);
  const [leaving, setLeaving] = useState(false);
  const [tab, setTab] = useState<Tab>("inicio");
  const [live, setLive] = useState<CareerV2 | null>(null);
  const [quickResult, setQuickResult] = useState<{home:string;away:string;hg:number;ag:number;star:Player;rating:number;homeXg:number;awayXg:number;homeFormation:string;awayFormation:string;report:ReturnType<typeof simulateUserFixture>;goals:Goal[];gate?: {attendance:number;income:number;ticketPrice:number}}|null>(null);
  const rowId = useRef<string | null>(slotId);
  const [saveState, setSaveState] = useState<SaveStatus>(() => getSlotSaveStatus(slotId, userId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => { document.querySelector(".cc-fc-content")?.scrollTo?.({top:0,behavior:"instant"}); }, [tab, !!career]);

  useEffect(() => subscribeSlotSave(slotId, userId, () => setSaveState(getSlotSaveStatus(slotId, userId))), [slotId, userId]);
  useEffect(() => {
    const retry = () => { if(!finishing.current)void retrySlotSave(slotId, userId, career).catch(() => {}); };
    window.addEventListener("online", retry);window.addEventListener("ccw-app-resume",retry);
    return () => {window.removeEventListener("online",retry);window.removeEventListener("ccw-app-resume",retry);};
  }, [slotId, userId, career]);

  useEffect(() => {
    let off = false;
    setLoading(true); setLoadError(null);
    loadSlotCareer(slotId, userId).then((r) => { if (off) return; setCareer(r.career ? queueMoments(null,ensureFields(r.career)) : null); rowId.current = r.rowId ?? slotId ?? null; })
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
      toast.error("Não foi possível guardar o progresso neste aparelho. Tente salvar novamente antes de sair.");
    });
  };

  const update = (c: CareerV2) => {
    const next=career&&c.date===career.date&&c.seasonState===career.seasonState&&c.fixtures===career.fixtures&&c.transferHistory===career.transferHistory&&c.moments===career.moments?c:queueMoments(career,c);
    setCareer(next);
    queueSave(next);
  };

  useEffect(()=>{const back=(e:Event)=>{e.preventDefault();if(finishing.current){if(busyKind==="calendar"||busyKind==="date")cancelCalendar.current=true;return;}if(quickSimulation){setQuickSimulation(null);return;}if(live||loading||leaving||career?.moments?.pending.length&&!quickResult)return;if(quickResult){setQuickResult(null);return;}if(tab!=="inicio"){if(tab==="mercado"&&document.querySelector(".mx-office")?.getAttribute("data-market-view")!=="central")return;if(tab==="elenco"&&document.querySelector(".fo-squad")?.getAttribute("data-detail")!=="perfil")return;if(tab==="equipe"&&document.querySelector(".fo-staff")?.getAttribute("data-subview")!=="resumo")return;if(["clube","financas","gestao","bux","estadio"].includes(tab)&&document.querySelector(".cm-nav button[aria-current=page]")?.textContent?.trim()!=="Diretoria")return;setTab("inicio");return;}if(career)void confirmAction("Salvar o progresso e voltar à central de carreiras?","Sair da carreira").then(ok=>{if(ok)void exitCareer();});else void navigate({to:"/career-select",replace:true});};window.addEventListener("ccw-android-back",back);return()=>window.removeEventListener("ccw-android-back",back);},[career,loading,leaving,tab,live,quickResult,quickSimulation,busyKind,navigate]);
  if(busy&&busyKind==="new-season")return <ProgressLoading title="NOVA TEMPORADA" description="Organizando resultados, acessos, elencos e o calendário. Sua carreira anterior permanece salva." stage={transitionStage}/>;
  if(busy&&busyKind==="date")return <div className="cc-calendar-pacing"><ProgressLoading title="SIMULANDO ATÉ A DATA ESCOLHIDA" description={`Destino: ${fmtDate(dateTarget,{day:"2-digit",month:"2-digit",year:"numeric"})}. Partidas, treinos, contratos e finanças são processados normalmente.`} stage={`${closingProgress.date} · ${closingProgress.remaining} dias · ${dateMatches} partidas do seu clube`} progress={closingProgress.percent}/><Button className="cc-calendar-stop" onClick={()=>{cancelCalendar.current=true;}}>PARAR E SALVAR</Button></div>;
  if(busy&&busyKind==="calendar")return <div className="cc-calendar-pacing"><ProgressLoading title="AVANÇANDO CALENDÁRIO" description="Processando treinos, mercado, salários e partidas do dia." stage={`${closingProgress.date} · ${closingProgress.remaining} dias até o objetivo`} progress={closingProgress.percent}/><Button className="cc-calendar-stop" onClick={()=>{cancelCalendar.current=true;}}>PARAR NO DIA ATUAL</Button></div>;
  if(busy)return <ProgressLoading title="CONCLUINDO TEMPORADA" description="Simulando os jogos pendentes, salários e contratos. Seu clube não terá partidas simuladas sem você." stage={`${closingProgress.date} · ${closingProgress.remaining} jogos pendentes`} progress={closingProgress.percent}/>;
  if (loading) return <ProgressLoading title="ABRINDO SUA CARREIRA" description="Carregando seu elenco, temporada e progresso salvo..." />;
  if (loadError) return <div className="g-loading"><div className="g-stack"><p>Não foi possível recuperar sua carreira.</p><pre className="max-w-full whitespace-pre-wrap break-words rounded-md border border-destructive/30 bg-destructive/5 p-3 text-left text-xs">{loadError}</pre><Button onClick={() => setLoadAttempt((n) => n + 1)}><RefreshCw /> Tentar novamente</Button></div></div>;
  if (!career) return <div className="reboot-empty"><Trophy size={40}/><h1>Escolha sua carreira</h1><p>Nenhum save encontrado neste slot.</p><button onClick={()=>navigate({to:"/career-select",replace:true})}>ABRIR CENTRAL DE CARREIRAS</button></div>;

  const club = careerClub(career,career.clubId);
  const nf = nextFixture(career);
  const matchDay = !!nf && career.date >= nf.date;

  const advancePaced=async(mode:"day"|"match")=>{
    if(finishing.current||leaving)return;
    finishing.current=true;cancelCalendar.current=false;setBusyKind("calendar");setBusy(true);setClosingProgress({date:career.date,remaining:0,days:0,percent:0});
    try{
      const result=await advanceCalendarPaced(career,mode,{onProgress:setClosingProgress,shouldStop:()=>cancelCalendar.current,onCheckpoint:snapshot=>saveSlotCareer(slotId,userId,snapshot)});
      if(result.blocked)toast(result.blocked);
      if(result.career.date!==career.date){
        const next=queueMoments(career,result.career);await saveSlotCareer(slotId,userId,next);setCareer(next);
      }
    }catch(error){console.error("Calendar progression",error);try{const loaded=await loadSlotCareer(slotId,userId);if(loaded.career)setCareer(ensureFields(loaded.career));}catch{}toast.error("Não foi possível avançar o calendário. Seu último save foi preservado.");}
    finally{finishing.current=false;setBusy(false);}
  };
  const onAdvance=()=>void advancePaced("day");

  const simulateToDate=async(target:string)=>{
    if(finishing.current||leaving||live||quickSimulation)return;
    finishing.current=true;cancelCalendar.current=false;setBusyKind("date");setDateTarget(target);setDateMatches(0);setBusy(true);setClosingProgress({date:career.date,remaining:0,days:0,percent:0});
    try{
      let checkpointBase=career;
      const result=await simulateUntilDate(career,target,simulateUserFixture,{
        shouldStop:()=>cancelCalendar.current,
        onProgress:p=>{setClosingProgress(p);setDateMatches(p.matches);},
        onCheckpoint:async snapshot=>{const saved=queueMoments(checkpointBase,{...snapshot,moments:checkpointBase.moments,annualAwards:snapshot.annualAwards??checkpointBase.annualAwards});await saveSlotCareer(slotId,userId,saved);checkpointBase=structuredClone(saved);}
      });
      const final=queueMoments(checkpointBase,{...result.career,moments:checkpointBase.moments,annualAwards:result.career.annualAwards??checkpointBase.annualAwards});await saveSlotCareer(slotId,userId,final);setCareer(final);
      if(result.error)toast.error(result.error);else toast.success(result.stopped?"Simulação interrompida. Progresso salvo.":"Data alcançada! "+result.matches+" partidas do seu clube simuladas.");
    }catch(error){console.error("Date simulation",error);try{const loaded=await loadSlotCareer(slotId,userId);if(loaded.career)setCareer(ensureFields(loaded.career));}catch{}toast.error("A simulação foi interrompida. Seu último save foi preservado.");}
    finally{finishing.current=false;setBusy(false);}
  };
  const beginNewSeason=async()=>{
    if(finishing.current||leaving)return;
    finishing.current=true;setBusyKind("new-season");setTransitionStage("Preparando nova temporada");setBusy(true);
    try{await new Promise<void>(resolve=>setTimeout(resolve,0));const result=await startNextSeasonAsync(career,setTransitionStage);if(result.error){toast.error(result.error);return;}const next=queueMoments(career,result.career);await saveSlotCareer(slotId,userId,next);setCareer(next);setTab("inicio");toast.success("Nova temporada iniciada!");}
    catch(error){console.error("Season transition",error);toast.error("Não foi possível iniciar a temporada. O save anterior foi preservado.");}
    finally{finishing.current=false;setBusy(false);}
  };
  const finishRemaining=async()=>{
    if(finishing.current||leaving)return;
    finishing.current=true;setBusyKind("season");setBusy(true);setClosingProgress({date:career.date,remaining:0,days:0,percent:0});
    try{
      const result=await advanceToSeasonEndAsync(career,setClosingProgress,async snapshot=>{
        await saveSlotCareer(slotId,userId,snapshot);
      });
      const final=queueMoments(career,result.career);
      await saveSlotCareer(slotId,userId,final);
      setCareer(final);
      if(result.error)toast.error(result.error);
    }catch(error){
      // Recover the last durable checkpoint instead of discarding completed games.
      try{const loaded=await loadSlotCareer(slotId,userId);if(loaded.career)setCareer(ensureFields(loaded.career));}catch{}
      console.error("Season completion",error);toast.error("Não foi possível concluir todos os jogos. Reabra a carreira para continuar do último save.");
    }finally{finishing.current=false;setBusy(false);}
  };
  const exitCareer = async () => {
    if (leaving) return;
    setLeaving(true);
    try {
      await saveSlotCareer(slotId, userId, career);
      const status = getSlotSaveStatus(slotId, userId);
      if (userId && (status === "pending" || status === "saving" || status === "error")) {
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

  const finishQuickMatch=()=>{
    if(!quickSimulation||quickCompleting.current)return;
    quickCompleting.current=true;
    const simulation=quickSimulation;
    try{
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
  update(next);setQuickResult({home:careerClub(career,nf.home).name,away:careerClub(career,nf.away).name,hg:score[0],ag:score[1],star,rating,homeXg:simulation.homeXg,awayXg:simulation.awayXg,homeFormation:simulation.homeFormation,awayFormation:simulation.awayFormation,report:simulation,goals,gate:fixture?.gate});
 }

    }catch(error){console.error("Quick match completion",error);toast.error("Não foi possível registrar a partida. Tente novamente.");}
    finally{setQuickSimulation(null);quickCompleting.current=false;}
  };

  return (
    <div className="g-app g-shell reboot-career cc-premium cc-mobile-game cc-console cc-fc-shell cc-next">
      <header className="reboot-career-top"><div className="cc-premium-identity"><Crest club={club} size={42}/><div className="reboot-club-name"><small>CLUB CHAMPIONS · {career.date.slice(0,4)}</small><b>{club.name}</b><span>{career.manager}</span></div></div><div className="cc-premium-header-meta"><div className="reboot-top-date"><CalendarDays size={16}/><span>{fmtDate(career.date,{day:"2-digit",month:"short",year:"numeric"})}</span></div><button className="reboot-top-money" aria-label="Abrir finanças" onClick={()=>setTab("financas")}><Wallet size={16}/><span>{money(career.balance)}</span></button></div><div className="g-save-status" role="status" aria-live="polite">
            <span className={saveState === "saving" ? "is-saving" : ""}>{saveState === "saving" ? <CloudUpload size={14} /> : <CloudCheck size={14} />}</span>
            <span>{saveState === "saving" ? "Salvando alterações…" : saveState === "pending" ? "Salvo no aparelho · sincronização pendente" : saveState === "error" ? "Falha no salvamento" : userId && saveState==="saved" ? "Sincronizado na nuvem" : "Salvo neste aparelho"}</span>
            {(saveState === "pending" || saveState === "error") && <Button variant="ghost" size="icon" title="Tentar salvar novamente" aria-label="Tentar salvar novamente" onClick={() => { if (career) queueSave(career); }}><RefreshCw /></Button>}
          </div><button className="reboot-exit" aria-label="Sair e salvar carreira" disabled={leaving} onClick={exitCareer}><LogOut size={18}/><span>{leaving?"Salvando":"Sair"}</span></button></header>
      <div className="cc-fc-workspace" style={{display:"flex",flexDirection:"column",width:"100%",height:"100%",minWidth:0,minHeight:0,overflow:"hidden"}}>
       <nav className="cc-fc-nav" aria-label="Departamentos da carreira">{CONSOLE_HUB_TABS.map(({id,label})=><button key={id} aria-current={consoleHubSection(tab)===id?"page":undefined} onClick={()=>setTab(id==="plantel"?"elenco":id)}>{label}</button>)}</nav>
       <div className="cc-fc-stage" style={{flex:"1 1 0%",width:"100%",minWidth:0,minHeight:0,height:"auto",overflow:"hidden",display:"flex",flexDirection:"column"}}>
          <motion.main key={tab} className="cc-fc-content" style={{width:"100%",maxWidth:"none",flex:"1 1 0%",minWidth:0,minHeight:0,height:"auto",overflow:"hidden"}} data-page={tab} initial={reducedMotion?false:{opacity:0,y:5}} animate={{opacity:1,y:0}} transition={{duration:.18,ease:"easeOut"}}>
            {!(["plantel","temporada","manager","condicao","base","menu","inicio","clube","financas","gestao","bux","elenco","equipe","tatica","treino","mercado","tabela","noticias","estadio","escalacao","projeto","desempenho","planejamento","calendario"] as Tab[]).includes(tab)&&<div className="reboot-page-title"><span>DEPARTAMENTO · {career.season}</span><h1>{({condicao:"Condição física",base:"Categorias de base",menu:"Departamentos",planejamento:"Projeto de temporada",desempenho:"Central de desempenho",projeto:"Projeto do técnico",plantel:"Equipe",gestao:"Clube",temporada:"Temporada",manager:"Perfil do técnico",treino:"Centro de treinamento",inicio:"Central",calendario:"Calendário",tabela:"Competições",elenco:"Gestão do elenco",mercado:"Mercado mundial",clube:"Diretoria",financas:"Tesouraria",tatica:"Plano de jogo",equipe:"Comissão técnica",bux:"Central Bux",noticias:"Notícias",estadio:"Estádio",escalacao:"Escalação"})[tab]}</h1></div>}
            {tab === "inicio" && <HomeTab career={career} onFinishRemaining={()=>void finishRemaining()} matchDay={matchDay} onAdvance={onAdvance} onSkip={()=>void advancePaced("match")} onPlay={() => setLive(structuredClone(career))} onSimulate={()=>{if(!nf||career.date<nf.date||quickSimulation||quickCompleting.current)return;setQuickSimulation(simulateUserFixture(career));}} onNext={()=>void beginNewSeason()} goto={setTab} updateCareer={update} />}
            {tab==="menu"&&<CareerMenu goto={setTab}/>}
            {tab==="projeto"&&<LifeOffice career={career} update={update}/>}
            {tab==="planejamento"&&<PlanningOffice career={career} update={update} onMarket={()=>setTab("mercado")} onCalendar={()=>setTab("calendario")}/>}
            {(["plantel","manager"] as Tab[]).includes(tab)&&<ConsoleDepartment tab={tab} career={career} goto={setTab}/>}
            {(["calendario","tabela"] as Tab[]).includes(tab)&&<div className="cc-simple-tabs sc-season-tabs"><button onClick={()=>setTab("temporada")}>Visão geral</button><button aria-pressed={tab==="tabela"} onClick={()=>setTab("tabela")}><Trophy size={16}/> Competições</button><button aria-pressed={tab==="calendario"} onClick={()=>setTab("calendario")}><CalendarDays size={16}/> Calendário</button></div>}
            {tab==="temporada"&&<SeasonOverview career={career} onOpen={setTab}/>}
            {tab === "calendario" && <SeasonTab career={career} update={update} calendar onSimulateUntil={date=>void simulateToDate(date)}/>}
            {tab === "tabela" && <SeasonTab career={career} update={update} />}
            
            {(["elenco","escalacao","condicao","equipe","tatica","treino","desempenho"] as Tab[]).includes(tab) && <div role="tablist" aria-label="Meu Plantel" className="fo-department-nav">{([["elenco","Jogadores"],["escalacao","Escalação"],["condicao","Condição"],["tatica","Tática"],["treino","Treino"],["equipe","Comissão"],["desempenho","Análise"]] as const).map(([key,label])=><Button key={key} role="tab" aria-selected={tab===key} variant={tab===key?"default":"outline"} onClick={()=>setTab(key)}>{label}</Button>)}</div>}
            {tab==="desempenho"&&<PerformanceCenter career={career} update={update}/>}
            {tab==="base"&&<AcademyTab career={career} update={update}/>}
            {tab === "treino" && <TrainingTab career={career} update={update} />}
            {(tab==="elenco"||tab==="escalacao"||tab==="condicao")&&<SquadOffice key={tab} career={career} update={update} initialView={tab==="escalacao"?"escalacao":tab==="condicao"?"condicao":"plantel"} onViewChange={view=>setTab(view==="plantel"?"elenco":view==="base"?"base":view)}/>}
            {tab === "mercado" && <WorldMarket career={career} update={update} />}
            {tab==="noticias"&&<ClubNews career={career}/>}
            {(["clube","financas","gestao","bux","estadio"] as Tab[]).includes(tab) && <ClubTab key={tab} career={career} update={update} userId={userId} onCareerArea={setTab} initialSub={tab==="estadio"?"estadio":tab==="financas"?"financas":tab==="bux"?"bux":"diretoria"} />}
            {tab === "tatica" && <TacticsTab career={career} update={update} />}
            {tab === "equipe" && <StaffTab career={career} update={update} />}
          </motion.main>
        </div>
        <footer className="cc-fc-footer"><button onClick={()=>setTab("inicio")} aria-label="Voltar à central"><Home size={15}/> Central</button><button onClick={()=>setTab("menu")} aria-current={tab==="menu"?"page":undefined}><Menu size={16}/> Todas as funções</button><div className="cc-fc-footer-spacer"/><button onClick={()=>setTab("manager")}><UsersIcon size={15}/> Técnico</button><button onClick={()=>setTab("bux")}><Coins size={15}/> Bux</button><button onClick={()=>setTab("inicio")} className="cc-fc-footer-primary"><Play size={15}/> {matchDay?"Dia de jogo":"Próxima partida"}</button></footer>
      </div>

      {quickSimulation&&nf&&<PacedMatch home={careerClub(career,nf.home).name} away={careerClub(career,nf.away).name} homeSupporters={supportersFor(careerClub(career,nf.home))} awaySupporters={supportersFor(careerClub(career,nf.away))} report={quickSimulation.savedReport} goals={quickSimulation.goals} onComplete={finishQuickMatch} onCancel={()=>setQuickSimulation(null)}/>}
      {quickResult && <div className="cc-quick-result-overlay"><section className="cc-quick-result"><span className="cc-quick-result-kicker">RESULTADO DA PARTIDA</span><h2>APITO FINAL</h2><div className="cc-quick-result-score"><b>{quickResult.home}</b><strong>{quickResult.hg} <i>×</i> {quickResult.ag}</strong><b>{quickResult.away}</b></div><div className="cc-result-analysis"><div><b>{quickResult.homeXg.toFixed(2)} × {quickResult.awayXg.toFixed(2)}</b><span>xG das finalizações</span></div><div><b>{quickResult.homeFormation} × {quickResult.awayFormation}</b><span>Formações utilizadas</span></div></div><div className="cc-result-stats" aria-label="Estatísticas da partida">
  {([["Finalizações",quickResult.report.home.shots.length,quickResult.report.away.shots.length],["No alvo",quickResult.report.home.target,quickResult.report.away.target],["Força dos titulares",quickResult.report.homeRating.toFixed(1),quickResult.report.awayRating.toFixed(1)],["Expectativa pré-jogo",quickResult.report.homeExpected.toFixed(2),quickResult.report.awayExpected.toFixed(2)]] as const).map(([label,h,a])=><div key={label}><b>{h}</b><span>{label}</span><b>{a}</b></div>)}
 </div>{quickResult.gate&&<div className="cc-match-receipt"><Wallet size={17}/><div><b>{money(quickResult.gate.income)}</b><small>Bilheteria recebida · {quickResult.gate.attendance.toLocaleString("pt-BR")} torcedores · {money(quickResult.gate.ticketPrice)} por ingresso</small></div></div>}<details className="cc-result-details"><summary>Lances e explicação do resultado</summary><p>O motor calcula chances com base no ataque, na defesa adversária, na formação, na energia dos titulares e no mando. Cada finalização tem uma probabilidade de gol. O xG soma essas probabilidades, não garante o placar.</p>{quickResult.goals.map((g,i)=><p key={i}>{g.minute}′ · Gol de {g.player}{g.assist?" · Assistência: "+g.assist:""}</p>)}{!quickResult.goals.length&&<p>Não houve gols.</p>}</details><div className="cc-quick-result-star"><span>CRAQUE DA PARTIDA</span><b>{quickResult.star.name}</b><strong>NOTA {quickResult.rating.toFixed(1)}</strong></div><Button onClick={() => setQuickResult(null)}>CONTINUAR</Button></section></div>}
      {!live&&!quickResult&&!quickSimulation&&career.moments?.pending[0]&&<MomentScene key={career.moments.pending[0].id} career={career} event={career.moments.pending[0]} onDone={answer=>update(dismissMoment(career,career.moments!.pending[0]!.id,answer))}/>}
      {live && <LiveFixture career={live} scope={JSON.stringify([slotId ?? "guest", live.manager, live.clubId])} onDone={(hg, ag, goals, squadState, lineupIds, lineupPositions, playedMinutes, cards, report) => {
        const formation=normalizeFormation((nf?.home===career.clubId?report?.home.formation:report?.away.formation)??career.formation);
        const nextCareer = { ...career, formation, teamTactics:career.teamTactics?{...career.teamTactics,formation}:career.teamTactics, lineupIds, lineupPositions, squad: career.squad.map(p => { const state = squadState.find(x => x.id === p.id); return state ? { ...p, energy: state.energy, injured: state.injured, injuryDays: state.injuryDays } : p; }) };
        update(completeRound(nextCareer, hg, ag, goals, undefined, playedMinutes, cards, report));
      }} onClose={() => setLive(null)} />}
    </div>
  );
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
    home={{ name: home.name, short: home.short, color: home.color, color2: home.color2, rating: teamRating(hs), supporters:supportersFor(home) }}
    away={{ name: away.name, short: away.short, color: away.color, color2: away.color2, rating: teamRating(as), supporters:supportersFor(away) }}
    homeSquad={order(hs,isHome ? career.formation : '4-4-2',isHome?career.lineupIds:undefined)} awaySquad={order(as,isHome ? '4-4-2' : career.formation,!isHome?career.lineupIds:undefined)}
    homeFormation={isHome ? career.formation : '4-4-2'} awayFormation={isHome ? '4-4-2' : career.formation} {...(isHome?{homePositions:lineupCoordinates(career)}:{awayPositions:lineupCoordinates(career)})} managedSide={isHome ? 'home' : 'away'}
    tactics={{...DEFAULT_TACTICS,...career.teamTactics,formation:career.formation}}
    {...(boost ? { boost } : {})}
    seed={liveSeed(career.season, nf.competition, nf.round, nf.home, nf.away)}
    storageKey={liveStorageKey(liveSeed(career.season, nf.competition, nf.round, nf.home, nf.away), scope)}
    onFinish={(score) => { if (done.current) return; done.current = true; onDone(score.home,score.away,score.goals.map(g => ({ ...g, clubId: g.side === 'home' ? nf.home : nf.away })), score.squad,score.lineupIds,score.positions,score.playedMinutes,score.cards,score.report); }} onClose={onClose}
  />;
}


function MatchPreGame({career,fixture,onBack,onPlay,onSimulate,updateCareer}:{career:CareerV2;fixture:NonNullable<ReturnType<typeof nextFixture>>;onBack:()=>void;onPlay:()=>void;onSimulate:()=>void;updateCareer:(c:CareerV2)=>void}){
 const [lineupView,setLineupView]=useState<"own"|"rival">("own");
 const home=careerClub(career,fixture.home),away=careerClub(career,fixture.away);
 const homeSquad=fixture.home===career.clubId?eligiblePlayers(career):aiSquad(career,fixture.home);
 const awaySquad=fixture.away===career.clubId?eligiblePlayers(career):aiSquad(career,fixture.away);
 const homeXI=fixture.home===career.clubId?matchEleven(career):bestEleven(homeSquad,"4-4-2");
 const awayXI=fixture.away===career.clubId?matchEleven(career):bestEleven(awaySquad,"4-4-2");
 const Lineup=({players,clubName}:{players:Player[];clubName:string})=><div className="cc-pregame-team"><h3>{clubName}</h3>{players.map((p,i)=><div key={p.id}><span>{i+1}</span><b>{p.name}</b><small>{p.role??p.pos}</small><strong>{p.rating}</strong></div>)}</div>;
 return <section className="cc-pregame cc-mobile-pregame">
  <div className="cc-pregame-head"><button onClick={onBack}>← VOLTAR</button><span>PRÉ-JOGO · {fixture.competition==="cup"?"COPA":"CAMPEONATO"}</span><small>{fmtDate(fixture.date)}</small></div>
  <div className="cc-pregame-versus"><div><Crest club={home} size={58}/><b>{home.name}</b><small>{fixture.home===career.clubId?"MANDANTE":"VISITANTE"}</small></div><strong>VS</strong><div><Crest club={away} size={58}/><b>{away.name}</b><small>{fixture.away===career.clubId?"SEU CLUBE":"ADVERSÁRIO"}</small></div></div>
  <nav className="cc-mobile-section-tabs" aria-label="Escalações do pré-jogo"><button aria-pressed={lineupView==="own"} onClick={()=>setLineupView("own")}>Meu time</button><button aria-pressed={lineupView==="rival"} onClick={()=>setLineupView("rival")}>Adversário</button></nav>
  <div className="cc-pregame-lineups">
   <div className="cc-pregame-edit" hidden={lineupView==="own"?fixture.home!==career.clubId:fixture.home===career.clubId}><h3>ESCALAÇÃO · {home.name}</h3>{fixture.home===career.clubId?<TacticalEditor title={home.name+" · "+career.formation} formation={career.formation} players={homeXI} bench={eligiblePlayers(career).filter(p=>!homeXI.some(x=>x.id===p.id))} positions={lineupCoordinates(career,homeXI)} onSwap={(a,b)=>updateCareer(swapLineup(career,a,b))} onSubstitute={(a,b)=>updateCareer(substituteLineup(career,a,b))}/>:<Lineup players={homeXI} clubName={home.name}/>}</div>
   <div className="cc-pregame-edit" hidden={lineupView==="own"?fixture.away!==career.clubId:fixture.away===career.clubId}><h3>ESCALAÇÃO · {away.name}</h3>{fixture.away===career.clubId?<TacticalEditor title={away.name+" · "+career.formation} formation={career.formation} players={awayXI} bench={eligiblePlayers(career).filter(p=>!awayXI.some(x=>x.id===p.id))} positions={lineupCoordinates(career,awayXI)} onSwap={(a,b)=>updateCareer(swapLineup(career,a,b))} onSubstitute={(a,b)=>updateCareer(substituteLineup(career,a,b))}/>:<Lineup players={awayXI} clubName={away.name}/>}</div>
  </div>
  <div className="cc-pregame-actions"><Button className="g-btn g-btn-play" onClick={onPlay}><Play/> JOGAR</Button><Button variant="outline" onClick={onSimulate}><FastForward/> SIMULAR PARTIDA</Button></div>
 </section>;
}

function HomeTab({ career, matchDay, onAdvance, onSkip, onPlay, onSimulate, onNext, goto, updateCareer,onFinishRemaining }: { career: CareerV2; onFinishRemaining:()=>void; updateCareer:(c:CareerV2)=>void; matchDay: boolean; onAdvance: () => void; onSkip: () => void; onPlay: () => void; onSimulate: () => void; onNext: () => void; goto: (t: Tab) => void }) {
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
  const xi=matchEleven(career);
  const energy=Math.round(xi.reduce((n,p)=>n+(p.energy??100),0)/Math.max(1,xi.length));
  const upcoming=allFixtures(career).filter(f=>f.hg==null&&(f.home===career.clubId||f.away===career.clubId)&&f.home!=="BYE"&&f.away!=="BYE").sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
  const injured=career.squad.filter(p=>p.injured).length, tired=xi.filter(p=>(p.energy??100)<65).length, contracts=career.squad.filter(p=>p.contractUntil&&p.contractUntil>=career.date&&p.contractUntil<=new Date(Date.parse(career.date)+30*86400000).toISOString().slice(0,10)).length;
  const attention=[...(injured||tired?[{tab:"escalacao" as Tab,title:"Revisar escalação",detail:`${injured} lesionados · ${tired} titulares cansados`}]:[]),...(contracts?[{tab:"planejamento" as Tab,title:"Contratos a vencer",detail:`${contracts} jogador(es) nos próximos 30 dias`}]:[]),...(career.offers.length?[{tab:"mercado" as Tab,title:"Propostas de transferência",detail:`${career.offers.length} oferta(s) aguardando resposta`}]:[]),...(career.balance<0?[{tab:"financas" as Tab,title:"Atenção ao caixa",detail:"Saldo negativo · confira as despesas"}]:[])];
  const nearby=table.slice(Math.max(0,Math.min(pos-2,table.length-5)),Math.max(0,Math.min(pos-2,table.length-5))+5);
  const managed=careerClub(career,career.clubId);
  const pending=career.clubLife?.pending?.length??0;
  const tasks=[...attention,...(pending?[{tab:"projeto" as Tab,title:"Decisões da diretoria",detail:pending+" aguardando resposta"}]:[])];
  const readyTasks=tasks.slice(0,3);
  const last=recent.at(-1),lastOpp=last?careerClub(career,last.home===career.clubId?last.away:last.home):null;
  return <div className="cc-fc-hub">
    <section className="cc-fc-task-pane"><header><small>MODO CARREIRA</small><h2>Central</h2><span>{fmtDate(career.date,{weekday:"long",day:"numeric",month:"long"})}</span></header><div className="cc-fc-tasks"><div className="cc-fc-section-label">TAREFAS <b>{tasks.length}</b></div>{readyTasks.map(item=><button key={item.title} onClick={()=>goto(item.tab)}><span><b>{item.title}</b><small>{item.detail}</small></span><ChevronRight size={16}/></button>)}{!tasks.length&&<div className="cc-fc-no-tasks"><CloudCheck size={18}/><span>Clube em dia</span></div>}<button onClick={()=>goto("projeto")}><span><b>Objetivos do técnico</b><small>Diretoria e torcida</small></span><ChevronRight size={16}/></button><button onClick={()=>goto("planejamento")}><span><b>Planejamento</b><small>Olheiros e contratos</small></span><ChevronRight size={16}/></button>{tasks.length>3&&<button onClick={()=>goto("menu")}>Mais departamentos <ChevronRight size={16}/></button>}</div></section>
    <div className="cc-fc-center"><section className="reboot-matchday"><div className="reboot-matchday-top"><span>PRÓXIMA PARTIDA</span><b>{career.season}</b></div>{nf?<><div className="reboot-matchday-kicker">{nf.competitionName??"Campeonato"} · {nf.formatPhase??"Rodada "+nf.round} <b className="cc-game-day">{matchDay?"HOJE":days===1?"AMANHÃ":"EM "+Math.max(0,days)+" DIAS"}</b></div><div className="reboot-matchday-teams"><div><Crest club={careerClub(career,nf.home)} size={70}/><b>{careerClub(career,nf.home).name}</b></div><div><strong>VS</strong><small>{fmtDate(nf.date)}</small></div><div><Crest club={careerClub(career,nf.away)} size={70}/><b>{careerClub(career,nf.away).name}</b></div></div><div className="reboot-matchday-actions">{matchDay?<><button onClick={()=>setShowPreMatch(true)}><Play size={18}/> Jogar partida</button><button onClick={onSimulate}><FastForward size={17}/> Simular</button></>:<><button onClick={onSkip}><FastForward size={18}/> Avançar ao jogo</button><button onClick={onAdvance}>+1 dia</button></>}</div></>:<section className="g-hero cc-season-finale"><Trophy size={36}/><h2 className="g-title">{seasonFinished(career) ? "TEMPORADA ENCERRADA" : "RETA FINAL DO CAMPEONATO"}</h2><p className="g-hero-sub">Série {divisionOf(career)} · {pos}º lugar · {row?.pts ?? 0} pontos.</p>{seasonFinished(career) ? <>
  <div className="cc-season-awards"><div><small>CAMPEÃO DA DIVISÃO</small>{table[0]&&<><Crest club={careerClub(career,table[0].clubId)} size={48}/><b>{careerClub(career,table[0].clubId).name}</b></>}</div><div><small>SEU CLUBE</small><strong>{pos}º</strong><b>{row?.pts??0} pontos</b></div></div>
  <p>{played} partidas · {wins} vitórias · {draws} empates · {losses} derrotas</p><p>Gols: {goalsFor} marcados, {goalsAgainst} sofridos · Caixa: {money(career.balance)}</p>
  <h3>Destaques da divisão</h3>{leaders(allFixtures(career).filter(f=>f.competition!=="cup"&&(f.division??f.competitionId??"A")===divisionOf(career))).slice(0,3).map(p=><p key={p.playerId}>{p.player} · {p.goals} gols · {p.assists} assistências</p>)}
  <Button variant="outline" onClick={()=>goto("tabela")}>Ver classificação final</Button><Button className="g-btn g-btn-play" onClick={onNext}>INICIAR TEMPORADA {Number(career.season) + 1}</Button>
 </> : <><p>Seu clube não tem mais partidas agendadas. Finalize os jogos restantes e processe o calendário normal, incluindo salários e contratos.</p><Button className="g-btn g-btn-play" onClick={onFinishRemaining}><FastForward /> CONCLUIR JOGOS RESTANTES</Button><Button variant="ghost" onClick={onAdvance}>Avançar um dia</Button></>}</section>}</section></div>
    <aside className="cc-fc-side"><div className="cc-fc-team-card"><div className="cc-fc-section-label">MEU CLUBE</div><div className="cc-fc-club-title"><Crest club={managed} size={39}/><div><b>{managed.name}</b><small>{career.formation} · {career.season}</small></div></div><div className="cc-fc-mini-stats"><div><small>POSIÇÃO</small><b>{pos||"—"}{pos?"º":""}</b></div><div><small>PONTOS</small><b>{row?.pts??0}</b></div><div><small>ENERGIA</small><b>{energy}%</b></div></div><div className="cc-fc-form">{recent.map((r,i)=>{const own=r.home===career.clubId?r.hg!:r.ag!,opp=r.home===career.clubId?r.ag!:r.hg!;return <b key={i} data-result={own>opp?"win":own===opp?"draw":"loss"}>{own>opp?"V":own===opp?"E":"D"}</b>})}</div><button className="cc-fc-text-link" onClick={()=>goto("tabela")}>Ver classificação <ChevronRight size={14}/></button></div>
    <div className="cc-fc-news-card"><small>ÚLTIMA NOTÍCIA</small><b>{clubNews(career)[0]?.title??"Começa uma nova história"}</b>{last&&lastOpp&&<span>Último jogo · {lastOpp.short} · {last.home===career.clubId?last.hg:last.ag}–{last.home===career.clubId?last.ag:last.hg}</span>}<button className="cc-fc-text-link" onClick={()=>goto("noticias")}>Central de notícias <ChevronRight size={14}/></button></div></aside>
    <nav className="cc-fc-shortcuts" aria-label="Atalhos de preparação">{([["escalacao",Shirt,"Escalação"],["tatica",Swords,"Tática"],["treino",Briefcase,"Treino"],["desempenho",ListOrdered,"Análise"],["calendario",CalendarDays,"Calendário"]] as const).map(([id,Icon,label])=><button key={id} onClick={()=>goto(id)}><Icon size={18}/><span>{label}</span><ChevronRight size={13}/></button>)}</nav>
  </div>;
}

const MENU_ICONS:Record<MenuDestination,typeof Home>={base:Trophy,elenco:UsersIcon,escalacao:Shirt,tatica:Swords,treino:Briefcase,equipe:Briefcase,desempenho:ListOrdered,calendario:CalendarDays,tabela:Trophy,projeto:Briefcase,planejamento:ListOrdered,mercado:ArrowLeftRight,clube:Building2,financas:Wallet,estadio:Building2,manager:Home,noticias:Newspaper,bux:Coins};
function CareerMenu({goto}:{goto:(t:Tab)=>void}){
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState<string>(CAREER_GROUPS[0].title);
 const normalized=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const q=normalized(query.trim());
 const groups=CAREER_GROUPS.filter(group=>q||group.title===category).map(group=>({...group,items:group.items.filter(item=>normalized(group.title+" "+item.label+" "+item.detail).includes(q))})).filter(group=>group.items.length);
 return <div className="cc-premium-menu cc-console-menu"><header><h1>Departamentos</h1><p>Escolha uma área do clube.</p></header><label className="cc-premium-search"><Search size={20}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar uma função" aria-label="Buscar função do jogo"/>{query&&<button aria-label="Limpar busca" onClick={()=>setQuery("")}><X size={17}/></button>}</label>{!q&&<nav className="cc-mobile-section-tabs" aria-label="Departamentos">{CAREER_GROUPS.map(group=><button key={group.title} aria-pressed={category===group.title} onClick={()=>setCategory(group.title)}>{group.title}</button>)}</nav>}<div className="cc-console-menu-results cc-fc-all-results">{groups.map(group=><section key={group.title}><div className="cc-menu-heading"><h2>{group.title}</h2><p>{group.description}</p></div><div className="cc-menu-items">{group.items.map(item=>{const Icon=MENU_ICONS[item.id];return <button key={item.id} onClick={()=>goto(item.id)}><span className="cc-menu-icon"><Icon size={22} strokeWidth={1.8}/></span><span><b>{item.label}</b><small>{item.detail}</small></span><ChevronRight size={17}/></button>})}</div></section>)}{!groups.length&&<p>Nenhuma função encontrada.</p>}</div></div>;
}
function ConsoleDepartment({tab,career,goto}:{tab:Tab;career:CareerV2;goto:(t:Tab)=>void}){
 const club=careerClub(career,career.clubId);
 const games=allFixtures(career).filter(f=>f.hg!=null&&f.home!=="BYE"&&f.away!=="BYE"&&(f.home===career.clubId||f.away===career.clubId));
 const wins=games.filter(f=>f.home===career.clubId?f.hg!>f.ag!:f.ag!>f.hg!).length;
 const items: {title:string;value:string;detail:string;target:Tab;Icon:typeof Home}[]=tab==="plantel"?[
 {title:"Elenco",value:career.squad.length+" atletas",detail:"Titulares, reservas e contratos",target:"elenco",Icon:Shirt},
 {title:"Plano de jogo",value:career.formation,detail:"Formação e instruções",target:"tatica",Icon:Swords},
 {title:"Treinamento",value:(career.trainingFocus?.length??0)+" selecionados",detail:"Evolução e potencial",target:"treino",Icon:Trophy},
 {title:"Comissão técnica",value:(career.staff?.length??0)+" profissionais",detail:"Funcionários e assistência",target:"equipe",Icon:Briefcase},
 {title:"Escalação",value:career.formation,detail:"Escolha titulares e reservas",target:"escalacao",Icon:UsersIcon},
 {title:"Desempenho",value:"Análise do elenco",detail:"Vestiário, capitão e estatísticas",target:"desempenho",Icon:ListOrdered},
 {title:"Condição",value:career.squad.filter(p=>p.injured).length+" lesionados",detail:"Energia e disponibilidade",target:"condicao",Icon:Shirt}
 ]:tab==="gestao"?[
 {title:"Finanças",value:money(career.balance),detail:"Orçamento, extrato e dívidas",target:"clube",Icon:Wallet},
 {title:"Estádio e patrocínio",value:club.stadium||"Estádio do clube",detail:career.sponsors.length+" contratos ativos",target:"clube",Icon:Building2},
 {title:"Mercado",value:career.offers.length+" propostas",detail:"Contratar e negociar atletas",target:"mercado",Icon:ArrowLeftRight},
 {title:"Central Bux",value:"Recompensas",detail:"Itens e metas diárias",target:"bux",Icon:Coins}
 ]:tab==="temporada"?[
 {title:"Competições",value:"Série "+divisionOf(career),detail:"Classificação, fases e estatísticas",target:"tabela",Icon:Trophy},
 {title:"Calendário",value:fmtDate(career.date),detail:"Todos os confrontos",target:"calendario",Icon:CalendarDays},
 {title:"Próxima partida",value:nextFixture(career)?.competitionName??"Agenda do clube",detail:"Preparação e jogos",target:"inicio",Icon:Play},
 {title:"Desempenho da temporada",value:games.length+" jogos",detail:wins+" vitórias · estatísticas",target:"desempenho",Icon:ListOrdered}
 ]:[
 {title:"Seu clube",value:club.name,detail:"Gerencie seu trabalho",target:"gestao",Icon:Building2},
 {title:"Histórico da temporada",value:games.length+" jogos · "+wins+" vitórias",detail:"Resultados e classificação",target:"tabela",Icon:Trophy},
 {title:"Desenvolvimento",value:"Plano de treino",detail:"Acompanhe a evolução do elenco",target:"treino",Icon:Shirt},
 {title:"Comissão técnica",value:(career.staff?.length??0)+" profissionais",detail:"Monte sua equipe",target:"equipe",Icon:Briefcase}
 ];
 return <div className="cc-fc-department-hub"><header className="cc-fc-department-heading"><div><small>MODO CARREIRA · {career.season}</small><h2>{tab==="plantel"?"Gestão do elenco":tab==="temporada"?"Temporada":tab==="manager"?"Perfil do técnico":"Clube"}</h2></div><Crest club={club} size={32}/><span>{club.name}</span></header><div className="ccw-department-grid cc-fc-department-grid">{tab==="manager"&&<section className="ccw-panel ccw-manager-banner"><ManagerAvatar small profile={career.managerProfile}/><div><small>TREINADOR · TEMPORADA {career.season}</small><h2>{career.manager}</h2><p>{managerProfile(career.managerProfile).nationality} · {managerProfile(career.managerProfile).age} anos · {managerProfile(career.managerProfile).style}</p></div><Crest club={club} size={42}/></section>}{items.map(({title,value,detail,target,Icon})=><button className="ccw-panel ccw-department-card" key={title} onClick={()=>goto(target)}><span><Icon size={20}/>{title}</span><b>{value}</b><small>{detail}</small><i>›</i></button>)}</div></div>;
}

