import {People} from "../eclipse/people";
import {CareerTheatre} from "../eclipse/stories";
import "@/components/aether/sharingan-matchday.css";
import {isUnemployed} from "@/lib/game/professional-career";
import {liveVenue,travelPlan,operations} from "@/lib/game/sport-operations";
import {OperationsOffice} from "./operations-office";
import {ClubStrategyOffice,STRATEGY_VIEWS} from "./club-strategy-office";
import {FootballStoriesOffice,STORY_VIEWS} from "./football-stories-office";
import {VicePresidentOffice} from "./vice-president-office";
import {ProfessionalOffice} from "./professional-office";
import {NationalOffice} from "./national-office";
import {canCoach,allowedManualUpdate} from "@/lib/game/professional-career";
import {pitchEffects} from "@/lib/game/facility-management";
import {classifyInjury} from "@/lib/game/medical-care";
import {presentationModel} from "@/lib/presentation/view-model";
import {AnimatedMeter,DynamicTask,FeedbackControls} from "@/components/ui/game-presentation";
import type { MatchReport } from "@/lib/game/match-report";
import { DEFAULT_TACTICS, tacticalStrength } from "@/lib/game/tactics";
import { playerAttributes } from "@/lib/game/player-traits";
import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import "./game-redesign.css";
import "./career-premium.css";
import "./fc-inspired.css";
import "./departments-next.css";
import "./football-compact.css";
import {ConsoleFrame} from "@/components/ui/console-layout";
import {StudioHub} from "@/components/aether/studio-hub";
import {SeasonOverview} from "./season-overview";
import {CAREER_GROUPS,activeCareerSection,CONSOLE_HUB_TABS,consoleHubSection,type MenuDestination} from "@/lib/game/career-navigation";
import { useNavigate } from "@tanstack/react-router";
import { confirmAction } from "@/lib/platform-services";
import { motion, useReducedMotion } from "motion/react";
import { SquadOffice } from "./squad-office";
import { ManagerAvatar } from "./manager-avatar";
import { managerProfile } from "@/lib/game/manager-profile";

import { ProgressLoading } from "@/components/ui/progress-loading";
import {PacedMatch, QuickScore} from "./paced-match";
import {simulateUserFixture} from "@/lib/game/user-fixture";
import {coachFormation,worldCoach,COACH_STYLE,STRATEGY_LABEL,clubStrategy} from "@/lib/game/world-coaches";
import { Trophy, Home, CalendarDays, ListOrdered, Menu, ChevronRight, Search, Users as UsersIcon, Shirt, ArrowLeftRight, Building2, Play, FastForward, SkipForward, Newspaper, Wallet, X, CloudCheck, CloudUpload, CloudOff, AlertTriangle, Cloud, RefreshCw, Swords, Briefcase, Coins, LogOut } from "lucide-react";
import { toast } from "sonner";
import { CLUBS, clubById, type Club } from "@/lib/game/clubs";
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
import { liveSeed, liveStorageKey, loadLive, liveCareerScope } from "@/lib/match/live-lock";
import { ovrTier } from "@/lib/game/ovr-tier";
import { Crest } from "./onboarding";
import { ClubTab,ClubNews } from "./club-tab";
import {clubNews} from "@/lib/game/club-news";
import { WorldMarket } from "./world-market";
import { SeasonTab } from "./season-tab";
import {queueMoments as buildCareerMoments,dismissMoment} from "@/lib/game/career-moments";
import {readGameSettings} from "@/lib/presentation/game-settings";
import {MomentScene} from "./career-moments";
import {SportCinematic} from "./career-cinematic";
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

import {MechanicHub} from "./mechanic-hub";
import type {MechanicRoute} from "@/lib/game/mechanic-directory";
type Tab = "selecoes" | "operacoes" | "condicao" | "base" | "menu" | "planejamento" | "desempenho" | "projeto" | "plantel" | "gestao" | "temporada" | "manager" | "treino" | "inicio" | "elenco" | "tatica" | "equipe" | "calendario" | "tabela" | "mercado" | "financas" | "clube" | "bux" | "noticias" | "estadio" | "escalacao";
const DEFAULT_TACTICAL_POINTS = [{x:8,y:50},{x:25,y:16},{x:22,y:38},{x:22,y:62},{x:25,y:84},{x:43,y:28},{x:40,y:50},{x:43,y:72},{x:69,y:18},{x:74,y:50},{x:69,y:82}];
const fmtDate = (d: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "2-digit", month: "short" }) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { ...opts, timeZone: "UTC" });

type Props = { slotId: string | null; userId: string | null };

function viewProps<T extends string>(view:T|undefined) {
  return view===undefined ? {} : {initialView:view};
}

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
  const [tab, setRawTab] = useState<Tab>("inicio");
  const [mechanicDetail,setMechanicDetail]=useState<string|undefined>();
  const setTab=useCallback((t:Tab)=>{setMechanicDetail(undefined);setRawTab(t);},[]);
  const openMechanic=(r:MechanicRoute)=>{setMechanicDetail(r.detail);setRawTab(r.tab);};
  const [live, setLive] = useState<CareerV2 | null>(null);
  const [quickResult, setQuickResult] = useState<{home:Club;away:Club;hg:number;ag:number;star:Player;rating:number;homeXg:number;awayXg:number;homeFormation:string;awayFormation:string;report:ReturnType<typeof simulateUserFixture>;goals:Goal[];gate?: {attendance:number;income:number;ticketPrice:number}}|null>(null);
  const rowId = useRef<string | null>(slotId);
  const [saveState, setSaveState] = useState<SaveStatus>(() => getSlotSaveStatus(slotId, userId));
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => { document.querySelector(".cc-fc-content")?.scrollTo?.({top:0,behavior:"instant"}); }, [tab, !!career]);

  useEffect(() => subscribeSlotSave(slotId, userId, () => setSaveState(getSlotSaveStatus(slotId, userId))), [slotId, userId]);
  useEffect(() => {
    const retry = () => {
      const status = getSlotSaveStatus(slotId, userId);
      if (!finishing.current && (status === "pending" || status === "error")) {
        void retrySlotSave(slotId, userId, career).catch(() => {});
      }
    };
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
    if (nf && loadLive(liveStorageKey(liveSeed(career.season, nf.competition, nf.round, nf.home, nf.away), liveCareerScope(userId,slotId,career.manager,career.clubId)))) setLive(structuredClone(career));
  }, [career, live, slotId, userId]);

  // Clubes adversários são resolvidos sob demanda por aiSquad():
  // primeiro usa o DataPack local e, se não houver elenco, gera um elenco leve.
  // Não dispara consultas em série para todos os clubes ao abrir uma carreira.
  const queueSave = (c: CareerV2) => {
    void saveSlotCareer(slotId, userId, c).then((id) => { rowId.current = id ?? slotId ?? null; }).catch(() => {
      toast.error("Não foi possível guardar o progresso neste aparelho. Tente salvar novamente antes de sair.");
    });
  };

  const update = (c: CareerV2) => {
    const next=career&&c.clubId===career.clubId&&c.profession?.history.length===career.profession?.history.length&&c.date===career.date&&c.seasonState===career.seasonState&&c.fixtures===career.fixtures&&c.transferHistory===career.transferHistory&&c.moments===career.moments?c:queueMoments(career,c);
    setCareer(next);
    queueSave(next);
  };

  const manualUpdate=(n:CareerV2)=>{if(career&&!allowedManualUpdate(career,n,tab)){toast.error("Essa decisão pertence ao outro cargo do clube.");return;}update(n);};
  useEffect(()=>{const back=(e:Event)=>{e.preventDefault();if(document.querySelector("[data-competition-screen]"))return;if(finishing.current){if(busyKind==="calendar"||busyKind==="date")cancelCalendar.current=true;return;}if(quickSimulation){setQuickSimulation(null);return;}if(live||loading||leaving||career?.moments?.pending.length&&!quickResult)return;if(quickResult){setQuickResult(null);return;}if(tab!=="inicio"){if(tab==="mercado"&&document.querySelector(".mx-office")?.getAttribute("data-market-view")!=="central")return;if(tab==="elenco"&&document.querySelector(".fo-squad")?.getAttribute("data-detail")!=="perfil")return;if(tab==="equipe"&&document.querySelector(".fo-staff")?.getAttribute("data-subview")!=="resumo")return;if(["clube","financas","gestao","bux","estadio"].includes(tab)&&document.querySelector(".cm-nav button[aria-current=page]")?.textContent?.trim()!=="Diretoria")return;setTab("inicio");return;}if(career)void confirmAction("Salvar o progresso e voltar à central de carreiras?","Sair da carreira").then(ok=>{if(ok)void exitCareer();});else void navigate({to:"/career-select",replace:true});};window.addEventListener("ccw-android-back",back);return()=>window.removeEventListener("ccw-android-back",back);},[career,loading,leaving,tab,live,quickResult,quickSimulation,busyKind,navigate]);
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
      // Preserve events already presented while advancing through multiple checkpoints.
      const withMoments=(snapshot:CareerV2)=>{
        const annualAwards=snapshot.annualAwards??checkpointBase.annualAwards;
        return queueMoments(checkpointBase,{
          ...snapshot,
          ...(checkpointBase.moments?{moments:checkpointBase.moments}:{}),
          ...(annualAwards?{annualAwards}:{}),
        });
      };
      const result=await simulateUntilDate(career,target,simulateUserFixture,{
        shouldStop:()=>cancelCalendar.current,
        onProgress:p=>{setClosingProgress(p);setDateMatches(p.matches);},
        onCheckpoint:async snapshot=>{const saved=withMoments(snapshot);await saveSlotCareer(slotId,userId,saved);checkpointBase=structuredClone(saved);}
      });
      const final=withMoments(result.career);await saveSlotCareer(slotId,userId,final);setCareer(final);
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
  const candidates=[...matchEleven(career),...bestEleven(aiSquad(career,opponentId),coachFormation(career,opponentId))];
  let state=(career.season+":"+nf.round+":"+nf.home+":"+nf.away+":"+score.join("-")).split("").reduce((a,c)=>(Math.imul(a,31)+c.charCodeAt(0))>>>0,2166136261);
  const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const scored=new Map<string,number>(); goals.forEach(g=>scored.set(g.playerId,(scored.get(g.playerId)??0)+1));
  const weighted=candidates.map(p=>({p,weight:Math.max(1,p.rating-45)+(scored.get(p.id)??0)*30+random()*24}));
  const total=weighted.reduce((sum,x)=>sum+x.weight,0);let roll=random()*total;
  const star=weighted.find(x=>(roll-=x.weight)<=0)?.p??candidates[0];
  if (!star) { update(next); return; }
  const starGoals=scored.get(star.id)??0;
  const rating=Math.min(9.8,Math.max(6.1,6.25+(star.rating-65)*0.055+starGoals*0.85+random()*1.05));
  update(next);setQuickResult({home:careerClub(career,nf.home),away:careerClub(career,nf.away),hg:score[0],ag:score[1],star,rating,homeXg:simulation.homeXg,awayXg:simulation.awayXg,homeFormation:simulation.homeFormation,awayFormation:simulation.awayFormation,report:simulation,goals,...(fixture?.gate?{gate:fixture.gate}:{})});
 }

    }catch(error){console.error("Quick match completion",error);toast.error("Não foi possível registrar a partida. Tente novamente.");}
    finally{setQuickSimulation(null);quickCompleting.current=false;}
  };

  return (
    <ConsoleFrame page={tab} mood={presentationModel(career,!!nf&&career.date>=nf.date).mood}
    identity={<div className="cc86-identity"><Crest club={club} size={30}/><div><b>{club.name}</b><small>{career.manager} · {career.season}</small></div></div>}
    utilities={<><span className="cc86-date"><CalendarDays size={14}/>{fmtDate(career.date,{day:"2-digit",month:"short",year:"numeric"})}</span><button className="cc86-cash" aria-label="Abrir finanças" onClick={()=>setTab("financas")}><Wallet size={15}/><b>{money(career.balance)}</b></button><span className="cc86-save" data-save-state={saveState} role="status" title={saveState==="pending"?"Sincronização pendente":saveState==="error"?"Falha no salvamento":saveState==="saving"?"Salvando":saveState==="idle"?"Aguardando salvamento":"Salvo"} aria-label={saveState==="pending"?"Salvo no aparelho · sincronização pendente":saveState==="error"?"Falha no salvamento":saveState==="saving"?"Salvando alterações":saveState==="idle"?"Aguardando salvamento":userId?"Sincronizado na nuvem":"Salvo neste aparelho"}>{saveState==="saving"?<CloudUpload size={16}/>:saveState==="pending"?<CloudOff size={16}/>:saveState==="error"?<AlertTriangle size={16}/>:saveState==="idle"?<Cloud size={16}/>:<CloudCheck size={16}/> }</span>{(saveState==="pending"||saveState==="error")&&<button aria-label="Tentar salvar novamente" onClick={()=>queueSave(career)}><RefreshCw size={15}/></button>}<button onClick={()=>setTab("manager")} aria-label="Perfil do técnico"><UsersIcon size={17}/></button><button onClick={()=>setTab("bux")} aria-label="Bux"><Coins size={16}/></button><button onClick={()=>setTab(tab==="menu"?"inicio":"menu")} aria-pressed={tab==="menu"} aria-label="Todas as funções"><Menu size={17}/><span>Funções</span></button><FeedbackControls/><button aria-label="Sair e salvar carreira" disabled={leaving} onClick={exitCareer}><LogOut size={16}/><span>{leaving?"Salvando":"Sair"}</span></button></>}
    navigation={CONSOLE_HUB_TABS.map(({id,label})=>{const Icon={inicio:Home,noticias:Newspaper,plantel:Shirt,mercado:ArrowLeftRight,base:Trophy,temporada:CalendarDays,clube:Building2}[id];return <button key={id} aria-current={consoleHubSection(tab)===id?"page":undefined} onClick={()=>setTab(id==="plantel"?"elenco":id)}><Icon size={15} aria-hidden="true"/><span>{label}</span></button>;})}
    overlays={<>
      {quickSimulation&&nf&&<PacedMatch home={careerClub(career,nf.home)} away={careerClub(career,nf.away)} homeSupporters={supportersFor(careerClub(career,nf.home))} awaySupporters={supportersFor(careerClub(career,nf.away))} report={quickSimulation.savedReport} goals={quickSimulation.goals} onComplete={finishQuickMatch} onCancel={()=>setQuickSimulation(null)}/>}
      {quickResult && <div className="cc-quick-result-overlay">
        <section className="cc-quick-result be-quick" role="dialog" aria-label="Resultado da partida" aria-modal="true">
          <header><span>Resultado da partida</span><b>Apito final</b></header>
          <QuickScore home={quickResult.home} away={quickResult.away} hg={quickResult.hg} ag={quickResult.ag}/>
          <div className="be-quick-body">
            <div className="be-quick-data">
              <div className="cc-result-analysis"><div><b>{quickResult.homeXg.toFixed(2)} × {quickResult.awayXg.toFixed(2)}</b><span>xG das finalizações</span></div><div><b>{quickResult.homeFormation} × {quickResult.awayFormation}</b><span>Formações utilizadas</span></div></div><div className="cc-result-stats" aria-label="Estatísticas da partida">
  {([["Finalizações",quickResult.report.home.shots.length,quickResult.report.away.shots.length],["No alvo",quickResult.report.home.target,quickResult.report.away.target],["Força dos titulares",quickResult.report.homeRating.toFixed(1),quickResult.report.awayRating.toFixed(1)],["Expectativa pré-jogo",quickResult.report.homeExpected.toFixed(2),quickResult.report.awayExpected.toFixed(2)]] as const).map(([label,h,a])=><div key={label}><b>{h}</b><span>{label}</span><b>{a}</b></div>)}
 </div>
            </div>
            <div className="be-quick-award">
              <div className="cc-quick-result-star"><span>CRAQUE DA PARTIDA</span><b>{quickResult.star.name}</b><strong>NOTA {quickResult.rating.toFixed(1)}</strong></div>
              {quickResult.gate&&<div className="cc-match-receipt"><Wallet size={17}/><div><b>{money(quickResult.gate.income)}</b><small>Bilheteria recebida · {quickResult.gate.attendance.toLocaleString("pt-BR")} torcedores · {money(quickResult.gate.ticketPrice)} por ingresso</small></div></div>}
            </div>
          </div>
          <footer>
            <details className="cc-result-details"><summary>Lances e explicação do resultado</summary><p>Ataque, defesa, formação, energia e mando de campo influenciam as chances criadas. O xG soma as probabilidades de gol de cada finalização.</p>{quickResult.goals.map((g,i)=><p key={i}>{g.minute}′ · Gol de {g.player}{g.assist?" · Assistência: "+g.assist:""}</p>)}{!quickResult.goals.length&&<p>Não houve gols.</p>}</details>
            <Button onClick={() => setQuickResult(null)}>Continuar</Button>
          </footer>
        </section>
      </div>}
      {!live&&!quickResult&&!quickSimulation&&career.moments?.pending[0]&&<MomentScene key={career.moments.pending[0].id} career={career} event={career.moments.pending[0]} onDone={answer=>update(dismissMoment(career,career.moments!.pending[0]!.id,answer))}/>}
      {live && <LiveFixture career={live} scope={liveCareerScope(userId,slotId,live.manager,live.clubId)} onDone={(hg, ag, goals, squadState, lineupIds, lineupPositions, playedMinutes, cards, report) => {
        const formation=normalizeFormation((nf?.home===career.clubId?report?.home.formation:report?.away.formation)??career.formation);
        const nextCareer = { ...career, formation, ...(career.teamTactics?{teamTactics:{...career.teamTactics,formation}}:{}), lineupIds, lineupPositions, squad: career.squad.map(p => { const state = squadState.find(x => x.id === p.id); return state ? (state.injured&&!p.injured?classifyInjury({...p,energy:state.energy,injured:true,injuryDays:state.injuryDays},career.date,"live"):{ ...p, energy: state.energy, injured: state.injured, injuryDays: state.injuryDays }) : p; }) };
        update(completeRound(nextCareer, hg, ag, goals, undefined, playedMinutes, cards, report));
      }} onClose={() => setLive(null)} />}
    </>}>
    {(["elenco","escalacao","condicao","equipe","tatica","treino","desempenho"] as Tab[]).includes(tab) && <div role="tablist" aria-label="Meu Plantel" className="fo-department-nav">{([["elenco","Jogadores"],["escalacao","Escalação"],["condicao","Condição"],["tatica","Tática"],["treino","Treino"],["equipe","Comissão"],["desempenho","Análise"]] as const).map(([key,label])=><Button key={key} role="tab" aria-selected={tab===key} variant={tab===key?"default":"outline"} onClick={()=>setTab(key)}>{label}</Button>)}</div>}
                {tab === "inicio" && isUnemployed(career)&&<section className="ccw-panel"><h2>Sem clube</h2><p>As partidas e a administração do último clube são conduzidas pela IA. Acompanhe as propostas na carreira profissional.</p><Button onClick={onAdvance}>Avançar dia</Button><Button variant="outline" onClick={()=>setTab("manager")}>Propostas profissionais</Button>{seasonFinished(career)&&<Button onClick={()=>void beginNewSeason()}>Iniciar nova temporada</Button>}</section>}
                {tab === "inicio" && !isUnemployed(career)&& <HomeTab career={career} onFinishRemaining={()=>void finishRemaining()} matchDay={matchDay} onAdvance={onAdvance} onSkip={()=>void advancePaced("match")} onPlay={() => {if(canCoach(career))setLive(structuredClone(career));else setQuickSimulation(simulateUserFixture(career));}} onSimulate={()=>{if(!nf||career.date<nf.date||quickSimulation||quickCompleting.current)return;setQuickSimulation(simulateUserFixture(career));}} onNext={()=>void beginNewSeason()} goto={setTab} openMechanic={openMechanic} updateCareer={manualUpdate} />}
            {tab==="menu"&&<MechanicHub career={career} onOpen={openMechanic}/>}
            {tab==="projeto"&&<LifeOffice key={mechanicDetail??"default"} career={career} update={manualUpdate} {...viewProps(mechanicDetail==="torcida"?"torcida":undefined)}/>}
            
            {tab==="planejamento"&&<PlanningOffice key={mechanicDetail??"default"} {...viewProps(mechanicDetail as "depth"|"scout"|"contracts"|"finance"|"schedule"|undefined)} career={career} update={manualUpdate} onMarket={()=>setTab("mercado")} onCalendar={()=>setTab("calendario")}/>}
            {tab==="plantel"&&<ConsoleDepartment tab={tab} career={career} goto={setTab}/>}{tab==="manager"&&mechanicDetail==="vice-president"&&<VicePresidentOffice career={career} onOpen={openMechanic} onBack={()=>setTab("inicio")}/>} {tab==="manager"&&STORY_VIEWS.some(([id])=>id===mechanicDetail)&&<FootballStoriesOffice key={mechanicDetail} career={career} {...viewProps(mechanicDetail)} onBack={()=>setTab("inicio")}/>} {tab==="manager"&&STRATEGY_VIEWS.some(([id])=>id===mechanicDetail)&&<ClubStrategyOffice key={mechanicDetail} career={career} {...viewProps(mechanicDetail)} update={manualUpdate} onOpen={openMechanic} onBack={()=>setTab("inicio")}/>} {tab==="manager"&&mechanicDetail!=="vice-president"&&!STORY_VIEWS.some(([id])=>id===mechanicDetail)&&!STRATEGY_VIEWS.some(([id])=>id===mechanicDetail)&&<ProfessionalOffice key={mechanicDetail??"default"} {...(mechanicDetail?{initialSection:mechanicDetail}:{})} career={career} update={update} onNational={()=>setTab("selecoes")}/>} {tab==="selecoes"&&<NationalOffice career={career} update={update}/>} {tab==="operacoes"&&<OperationsOffice key={mechanicDetail??"default"} {...(mechanicDetail?{initialSection:mechanicDetail}:{})} career={career} update={manualUpdate}/> }
            {(["calendario","tabela"] as Tab[]).includes(tab)&&<div className="cc-simple-tabs sc-season-tabs"><button onClick={()=>setTab("temporada")}>Visão geral</button><button aria-pressed={tab==="tabela"} onClick={()=>setTab("tabela")}><Trophy size={16}/> Competições</button><button aria-pressed={tab==="calendario"} onClick={()=>setTab("calendario")}><CalendarDays size={16}/> Calendário</button></div>}
            {tab==="temporada"&&<SeasonOverview career={career} onOpen={setTab}/>}
            {tab === "calendario" && <SeasonTab career={career} update={update} calendar onSimulateUntil={date=>void simulateToDate(date)}/>}
            {tab === "tabela" && <SeasonTab career={career} update={update} />}
            

            {tab==="desempenho"&&mechanicDetail==="personality"&&<People career={career} update={manualUpdate} onRoom={()=>openMechanic({tab:"desempenho",detail:"squad"})}/>}
            {tab==="desempenho"&&mechanicDetail!=="personality"&&<PerformanceCenter key={mechanicDetail??"default"} {...viewProps(mechanicDetail==="squad"?"squad":undefined)} career={career} update={manualUpdate}/>}
            {tab==="base"&&<AcademyTab career={career} update={manualUpdate}/>}
            {tab === "treino" && <TrainingTab career={career} update={manualUpdate} />}
            {(tab==="elenco"||tab==="escalacao"||tab==="condicao")&&<SquadOffice key={tab} career={career} update={manualUpdate} initialView={tab==="escalacao"?"escalacao":tab==="condicao"?"condicao":"plantel"} onMedical={()=>openMechanic({tab:"clube",detail:"medico"})} onViewChange={view=>setTab(view==="plantel"?"elenco":view==="base"?"base":view)}/>}
            {tab === "mercado" && <WorldMarket key={mechanicDetail??"default"} {...viewProps(mechanicDetail as "buscar"|"observados"|"propostas"|"vender"|"historico"|undefined)} career={career} update={manualUpdate} />}
            {tab==="noticias"&&(mechanicDetail==="presentation"?<CareerTheatre career={career} onBack={()=>setTab("menu")}/>:<ClubNews career={career} onOpen={setTab}/>)}
            {(["clube","financas","gestao","bux","estadio"] as Tab[]).includes(tab) && <ClubTab key={tab+":"+(mechanicDetail??"")} {...(mechanicDetail?{initialDetail:mechanicDetail}:{})} career={career} update={manualUpdate} userId={userId} onCareerArea={setTab} initialSub={mechanicDetail==="medico"?"medico":mechanicDetail==="patrocinio"?"patrocinio":mechanicDetail==="naming-estadio"?"naming-estadio":mechanicDetail==="naming-ct"?"naming-ct":mechanicDetail==="naming-instalacoes"?"naming-instalacoes":mechanicDetail==="tribunal"?"divida":tab==="estadio"?"estadio":tab==="financas"?"financas":tab==="bux"?"bux":"diretoria"} />}
            {tab === "tatica" && <TacticsTab key={mechanicDetail??"default"} {...viewProps(mechanicDetail==="setpieces"?"setpieces":undefined)} career={career} update={manualUpdate} />}
            {tab === "equipe" && <StaffTab career={career} update={manualUpdate} />}

    </ConsoleFrame>
  );
}

function queueMoments(before:CareerV2|null,next:CareerV2){return buildCareerMoments(before,next,readGameSettings().cinematics!==false);}

function LiveFixture({ career, scope, onDone, onClose }: { career: CareerV2; scope: string; onDone: (hg: number, ag: number, goals: Goal[], squadState: {id:string;energy:number;injured:boolean;injuryDays:number}[], lineupIds: string[], lineupPositions:Record<string,{x:number;y:number}>,playedMinutes?:Record<string,number>,cards?:MatchDiscipline,report?:MatchReport) => void; onClose: () => void }) {
  const nf = nextFixture(career);
  const done = useRef(false);
  const [entrance,setEntrance]=useState(()=>!!nf&&readGameSettings().cinematics!==false&&!loadLive(liveStorageKey(liveSeed(career.season,nf.competition,nf.round,nf.home,nf.away),scope)));
  useEffect(()=>{if(!entrance)return;const timer=window.setTimeout(()=>setEntrance(false),5200);return()=>window.clearTimeout(timer);},[entrance]);
  if (!nf) return null;
  const isHome = nf.home === career.clubId;
  const rivalFormation=coachFormation(career,isHome?nf.away:nf.home);
  const home = careerClub(career, nf.home), away = careerClub(career, nf.away);
  const order = (sq: Player[], formation: CareerV2['formation'], manualIds?: string[]) => { const manual = (manualIds ?? []).map(id => sq.find(p => p.id === id)).filter((p): p is Player => !!p && !p.injured); const xi = manual.length === 11 ? manual : bestEleven(sq.filter(p=>!p.injured), formation); return [...xi, ...sq.filter(p => !xi.includes(p)).sort((a,b) => b.rating-a.rating).slice(0,7)]; };
  const hs = isHome ? eligiblePlayers(career) : aiSquad(career,nf.home), as = isHome ? aiSquad(career,nf.away) : eligiblePlayers(career);
  const fx = buffEffect(career.buxBuffs ?? [], career.date);
  const boost = fx.energyDrainMult < 1 || fx.halftimeEnergyBonus > 0 ? { energyDrainMult: fx.energyDrainMult, halftimeEnergyBonus: fx.halftimeEnergyBonus } : undefined;
  if(entrance)return <div className="cc-moment-overlay ae-moment-overlay" role="dialog" aria-modal="true" aria-label="Entrada em campo"><section className="cc-moment cc-cinematic-shell"><header><small>CLUB CHAMPIONS · DIA DE JOGO</small><h2>{home.name} × {away.name}</h2><p>{nf.competitionName??"Campeonato"} · {nf.venueOverride?.name??home.stadium}</p></header><SportCinematic career={career} scene="entrance" opponent={isHome?nf.away:nf.home} homeId={nf.home} {...(nf.competitionName?{competition:nf.competitionName}:{})}/><footer><button onClick={()=>setEntrance(false)}>IR PARA PARTIDA</button></footer></section></div>;
  return <LiveMatch
    home={{ id:home.id, name: home.name, short: home.short, color: home.color, color2: home.color2, rating: teamRating(hs), supporters:supportersFor(home) }}
    away={{ id:away.id, name: away.name, short: away.short, color: away.color, color2: away.color2, rating: teamRating(as), supporters:supportersFor(away) }}
    homeSquad={order(hs,isHome ? career.formation : rivalFormation,isHome?career.lineupIds:undefined)} awaySquad={order(as,isHome ? rivalFormation : career.formation,!isHome?career.lineupIds:undefined)}
    homeFormation={isHome ? career.formation : rivalFormation} awayFormation={isHome ? rivalFormation : career.formation} {...(isHome?{homePositions:lineupCoordinates(career)}:{awayPositions:lineupCoordinates(career)})} managedSide={isHome ? 'home' : 'away'}
    tactics={{...DEFAULT_TACTICS,...career.teamTactics,formation:career.formation}}
    venue={liveVenue(career,nf)}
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
 const homeXI=fixture.home===career.clubId?matchEleven(career):bestEleven(homeSquad,coachFormation(career,fixture.home));
 const awayXI=fixture.away===career.clubId?matchEleven(career):bestEleven(awaySquad,coachFormation(career,fixture.away));
 const ownXI=fixture.home===career.clubId?homeXI:awayXI, rivalXI=fixture.home===career.clubId?awayXI:homeXI;
 const ownClub=fixture.home===career.clubId?home:away,rivalClub=fixture.home===career.clubId?away:home;
 const energy=Math.round(ownXI.reduce((sum,p)=>sum+(p.energy??100),0)/Math.max(1,ownXI.length));
 return <section className="sg-pregame" data-sharingan-screen="pregame">
  <aside className="sg-pregame-ticket"><header><button onClick={onBack}>← VOLTAR</button><small>{fmtDate(fixture.date)}</small></header><div className="sg-pregame-teams"><small>{fixture.competitionName??"Campeonato"}</small><div><Crest club={home} size={40}/><b>{home.name}</b></div><strong>VS</strong><div><Crest club={away} size={40}/><b>{away.name}</b></div></div><div className="sg-pregame-readiness"><span>ENERGIA DOS TITULARES <b>{energy}%</b></span><AnimatedMeter value={energy} label="Energia dos titulares"/><span>{career.formation} · {ownXI.length}/11 titulares</span><small>{fixture.venueOverride?.name??"Gramado"} · {Math.round(pitchEffects(career,fixture).quality)}%</small>{fixture.away===career.clubId&&<small>Viagem: {travelPlan(career,fixture).destination} · {operations(career).trips.some(t=>t.date===fixture.date&&t.destination===travelPlan(career,fixture).destination)?"realizada pela comissão":"planejada pela comissão"}</small>}</div></aside>
  <section className="sg-pregame-work"><header className="sg-pregame-tabs"><h2>Preparação da partida</h2><nav aria-label="Escalações do pré-jogo"><button aria-pressed={lineupView==="own"} onClick={()=>setLineupView("own")}>Meu time</button><button aria-pressed={lineupView==="rival"} onClick={()=>setLineupView("rival")}>Adversário</button></nav></header><div className="sg-pregame-lineup">{lineupView==="own"?<TacticalEditor title={ownClub.name+" · "+career.formation} formation={career.formation} players={ownXI} bench={eligiblePlayers(career).filter(p=>!ownXI.some(x=>x.id===p.id))} positions={lineupCoordinates(career,ownXI)} onSwap={(a,b)=>updateCareer(swapLineup(career,a,b))} onSubstitute={(a,b)=>updateCareer(substituteLineup(career,a,b))}/>:<div className="sg-rival-lineup"><h3>{rivalClub.name} · {coachFormation(career,rivalClub.id)}</h3><p style={{fontSize:12,opacity:.8,margin:"5px 0"}}>{worldCoach(career,rivalClub.id).name} · {COACH_STYLE[worldCoach(career,rivalClub.id).style]} · {STRATEGY_LABEL[clubStrategy(career,rivalClub.id)]}</p><p style={{fontSize:11,opacity:.8,margin:"4px 0"}}>{career.worldLife?.ownership?.[rivalClub.id]?.name??"Gestão associativa simulada"} · {career.worldLife?.coachCareers?.[worldCoach(career,rivalClub.id).identity??""]?.stints.length??0} passagem(ns) anterior(es) do técnico</p>{rivalXI.map((p,i)=><div key={p.id}><span>{i+1}</span><b>{p.name}</b><small>{p.role??p.pos}</small><strong>{p.rating}</strong></div>)}</div>}</div><footer className="sg-pregame-actions"><button className="sg-pregame-primary" onClick={onPlay}><Play size={16}/> JOGAR</button><button onClick={onSimulate}><FastForward size={16}/> SIMULAR PARTIDA</button></footer></section>
 </section>;
}

function HomeTab({ career, matchDay, onAdvance, onSkip, onPlay, onSimulate, onNext, goto, openMechanic,updateCareer,onFinishRemaining }: { career: CareerV2; onFinishRemaining:()=>void; updateCareer:(c:CareerV2)=>void; matchDay: boolean; onAdvance: () => void; onSkip: () => void; onPlay: () => void; onSimulate: () => void; onNext: () => void; goto: (t: Tab) => void; openMechanic:(r:MechanicRoute)=>void }) {
  const [showPreMatch, setShowPreMatch] = useState(false);

  const nf = nextFixture(career);
  const table = seasonTable(career);
  const pos = table.findIndex((r) => r.clubId === career.clubId) + 1;
  const row = table[pos - 1];
  const fixtures = allFixtures(career);
  const clubFixtures = fixtures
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
  const upcoming=fixtures.filter(f=>f.hg==null&&f.ag==null&&(f.home===career.clubId||f.away===career.clubId)&&f.home!=="BYE"&&f.away!=="BYE").sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
  const injured=career.squad.filter(p=>p.injured).length, tired=xi.filter(p=>(p.energy??100)<65).length, contracts=career.squad.filter(p=>p.contractUntil&&p.contractUntil>=career.date&&p.contractUntil<=new Date(Date.parse(career.date)+30*86400000).toISOString().slice(0,10)).length;
  const attention=[...(injured||tired?[{tab:"escalacao" as Tab,title:"Revisar escalação",detail:`${injured} lesionados · ${tired} titulares cansados`}]:[]),...(contracts?[{tab:"planejamento" as Tab,title:"Contratos a vencer",detail:`${contracts} jogador(es) nos próximos 30 dias`}]:[]),...(career.offers.length?[{tab:"mercado" as Tab,title:"Propostas de transferência",detail:`${career.offers.length} oferta(s) aguardando resposta`}]:[]),...(career.balance<0?[{tab:"financas" as Tab,title:"Atenção ao caixa",detail:"Saldo negativo · confira as despesas"}]:[])];
  const nearby=table.slice(Math.max(0,Math.min(pos-2,table.length-5)),Math.max(0,Math.min(pos-2,table.length-5))+5);
  const managed=careerClub(career,career.clubId);
  const pending=career.clubLife?.pending?.length??0;
  const tasks=[...attention,...(pending?[{tab:"projeto" as Tab,title:"Decisões da diretoria",detail:pending+" aguardando resposta"}]:[])];
  const visual=presentationModel(career,matchDay),alerts=visual.alerts;const readyTasks=[...alerts.map(a=>({tab:a.tab,title:a.title,detail:a.detail,priority:a.priority})),...tasks.filter(t=>!alerts.some(a=>a.tab===t.tab)).map(t=>({...t,priority:65}))].slice(0,3);
  const last=recent.at(-1),lastOpp=last?careerClub(career,last.home===career.clubId?last.away:last.home):null;
  return <StudioHub upcoming={upcoming} standings={nearby.map(r=>({clubId:r.clubId,position:table.findIndex(x=>x.clubId===r.clubId)+1,points:r.pts}))} career={career} fixture={nf} matchDay={matchDay} days={days} energy={energy} morale={Math.round(visual.morale)} position={row?.p?pos:0} points={row?.pts??0} recent={recent.map(r=>{const h=r.home===career.clubId?r.hg!:r.ag!,a=r.home===career.clubId?r.ag!:r.hg!;return h>a?"V":h===a?"E":"D";})} tasks={readyTasks.map(t=>({title:t.title,detail:t.detail,urgent:t.priority>=90,action:()=>goto(t.tab)}))} news={clubNews(career)[0]?.title??"Começa uma nova história"} seasonDone={seasonFinished(career)} onPrimary={nf?(matchDay?(canCoach(career)?()=>setShowPreMatch(true):onSimulate):onSkip):seasonFinished(career)?onNext:onFinishRemaining} onSecondary={nf&&matchDay?onSimulate:onAdvance} onNavigate={goto} onOpenMechanic={openMechanic}/>;
}

const MENU_ICONS:Record<MenuDestination,typeof Home>={selecoes:Trophy,operacoes:Briefcase,base:Trophy,elenco:UsersIcon,escalacao:Shirt,tatica:Swords,treino:Briefcase,equipe:Briefcase,desempenho:ListOrdered,calendario:CalendarDays,tabela:Trophy,projeto:Briefcase,planejamento:ListOrdered,mercado:ArrowLeftRight,clube:Building2,financas:Wallet,estadio:Building2,manager:Home,noticias:Newspaper,bux:Coins};
function CareerMenu({goto}:{goto:(t:Tab)=>void}){
 const [query,setQuery]=useState("");
 const [category,setCategory]=useState<string>(CAREER_GROUPS[0].title);
 const normalized=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
 const q=normalized(query.trim());
 const groups=CAREER_GROUPS.filter(group=>q||group.title===category).map(group=>({...group,items:group.items.filter(item=>normalized(group.title+" "+item.label+" "+item.detail).includes(q))})).filter(group=>group.items.length);
 return <section className="cc-console-menu cc86-directory ae-directory md26-directory" data-aether-department="directory"><aside className="cc86-directory-nav"><h2>Departamentos</h2>{CAREER_GROUPS.map(group=><button key={group.title} aria-pressed={category===group.title&&!q} onClick={()=>{setQuery("");setCategory(group.title);}}>{group.title}<ChevronRight size={15}/></button>)}</aside><div className="cc86-directory-body"><label className="cc86-directory-search"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar função do jogo" aria-label="Buscar função do jogo"/>{query&&<button aria-label="Limpar busca" onClick={()=>setQuery("")}><X size={16}/></button>}</label><div className="cc86-directory-results">{groups.map(group=><section key={group.title}><header><h2>{group.title}</h2><small>{group.description}</small></header><div>{group.items.map(item=>{const Icon=MENU_ICONS[item.id];return <button key={item.id} onClick={()=>goto(item.id)}><Icon size={22}/><span><b>{item.label}</b><small>{item.detail}</small></span><ChevronRight size={14}/></button>})}</div></section>)}{!groups.length&&<p>Nenhuma função encontrada.</p>}</div></div></section>;
}
function ConsoleDepartment({tab,career,goto}:{tab:Tab;career:CareerV2;goto:(t:Tab)=>void}){
 const club=careerClub(career,career.clubId);
 const games=allFixtures(career).filter(f=>f.hg!=null&&f.home!=="BYE"&&f.away!=="BYE"&&(f.home===career.clubId||f.away===career.clubId));
 const wins=games.filter(f=>f.home===career.clubId?f.hg!>f.ag!:f.ag!>f.hg!).length;
 const items: {title:string;value:string;detail:string;target:Tab;Icon:typeof Home}[]=tab==="plantel"?[
 {title:"Elenco",value:career.squad.length+" atletas",detail:"Titulares, reservas e contratos",target:"elenco",Icon:Shirt},
 {title:"Plano de jogo",value:career.formation,detail:"Formação e instruções",target:"tatica",Icon:Swords},
 {title:"Treinamento",value:(career.trainingFocus?.length??0)+" selecionados",detail:"Desempenho em campo",target:"treino",Icon:Trophy},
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
 return <div className="cc-fc-department-hub ae-department-hub" data-aether-department="profile"><header className="cc-fc-department-heading"><div><small>MODO CARREIRA · {career.season}</small><h2>{tab==="plantel"?"Gestão do elenco":tab==="temporada"?"Temporada":tab==="manager"?"Perfil do técnico":"Clube"}</h2></div><Crest club={club} size={32}/><span>{club.name}</span></header><div className="ccw-department-grid cc-fc-department-grid">{tab==="manager"&&<section className="ccw-panel ccw-manager-banner"><ManagerAvatar small {...(career.managerProfile?{profile:career.managerProfile}:{})}/><div><small>TREINADOR · TEMPORADA {career.season}</small><h2>{career.manager}</h2><p>{managerProfile(career.managerProfile).nationality} · {managerProfile(career.managerProfile).age} anos · {managerProfile(career.managerProfile).style}</p></div><Crest club={club} size={42}/></section>}{items.map(({title,value,detail,target,Icon})=><button className="ccw-panel ccw-department-card" key={title} onClick={()=>goto(target)}><span><Icon size={20}/>{title}</span><b>{value}</b><small>{detail}</small><i>›</i></button>)}</div></div>;
}

