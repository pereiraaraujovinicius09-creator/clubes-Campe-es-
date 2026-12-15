import "@/components/ui/future-console.css";
import "@/components/aether/matchday-departments.css";
import "@/components/ui/elite.css";
import {GameSettingsPanel} from "./game-settings-panel";
import {AetherMark} from "@/components/ui/aether-brand";
import {StudioLauncher} from "@/components/aether/studio-launcher";
import "@/components/ui/aether.css";
import {applyGameSettings,readGameSettings} from "@/lib/presentation/game-settings";

import "../game/fc-inspired.css";
import "@/components/ui/console-layout.css";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Award, CalendarDays, CheckSquare, Coins, Gamepad2, Play, LockKeyhole, LogOut, Plus, RefreshCw, Settings, Shield, ShoppingCart, Target, Trophy, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { BUX_DAILY_CAP, BUX_GOALS, BUX_NOTICE, brDay, goalProgress, type BuxAccount } from "@/lib/game/bux";
import { BUX_ERROR_TEXT, buxClaimGoal, loadBuxAccount } from "@/lib/game/bux-storage";
import { getActiveSlot, getSlot, listSlots, setActiveSlot } from "@/lib/game/career-slots";
import type { CareerV2 } from "@/lib/game/career";
import { ProgressLoading } from "@/components/ui/progress-loading";

type HubTab = "inicio" | "carreira" | "bux" | "desafios" | "configuracoes";

export function HomeScreen() {

  useEffect(()=>applyGameSettings(readGameSettings()),[]);
  const navigate = useNavigate();
  const { user, ready, signOut } = useAuth();
  const [tab, setTab] = useState<HubTab>("inicio");
  const [slots, setSlots] = useState(() => listSlots(null));
  const [activeId, setActiveId] = useState<string | null>(() => getActiveSlot(null) ?? listSlots(null)[0]?.id ?? null);
  const [account, setAccount] = useState<BuxAccount | null>(null);
  const [loadingBux, setLoadingBux] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const day = brDay();
  const activeCareer = useMemo<CareerV2 | null>(() => activeId ? getSlot(activeId, user?.id ?? null) : null, [activeId, slots, user?.id]);
  const currentSlot = slots.find((s) => s.id === activeId) ?? slots[0] ?? null;

  useEffect(() => {
    if (!ready) return;
    const refreshSlots = () => {
      const next = listSlots(user?.id ?? null);
      const active = getActiveSlot(user?.id ?? null);
      setSlots(next);
      setActiveId((current) => current && next.some((slot) => slot.id === current)
        ? current
        : active && next.some((slot) => slot.id === active) ? active : next[0]?.id ?? null);
    };
    refreshSlots();
    window.addEventListener("focus", refreshSlots);
    window.addEventListener("ccw-app-resume", refreshSlots);
    window.addEventListener("pageshow", refreshSlots);
    window.addEventListener("storage", refreshSlots);
    return () => {
      window.removeEventListener("focus", refreshSlots);
      window.removeEventListener("ccw-app-resume", refreshSlots);
      window.removeEventListener("pageshow", refreshSlots);
      window.removeEventListener("storage", refreshSlots);
    };
  }, [ready, user?.id]);

  useEffect(() => {
    setAccount(null);
    if (!user?.id) { setLoadingBux(false); setLoadError(false); return; }
    let cancelled = false;
    setLoadingBux(true); setLoadError(false);
    loadBuxAccount(supabase, user.id, day)
      .then((data) => { if (!cancelled) setAccount(data); })
      .catch(() => { if (!cancelled) setLoadError(true); })
      .finally(() => { if (!cancelled) setLoadingBux(false); });
    return () => { cancelled = true; };
  }, [user?.id, day, attempt]);

  useEffect(()=>{const back=(e:Event)=>{if(tab!=="inicio"){e.preventDefault();setTab("inicio");}};window.addEventListener("ccw-android-back",back);return()=>window.removeEventListener("ccw-android-back",back);},[tab]);
  const openCareer = (id?: string) => {
    const target = id ?? currentSlot?.id;
    if (target) setActiveSlot(target, user?.id ?? null);
    navigate({ to: target ? "/career" : "/career-select" });
  };
  const claim = async (goalId: string) => {
    if (!user?.id) { toast.error("Entre na sua conta para resgatar Bux."); return; }
    setBusy(goalId);
    try {
      const result = await buxClaimGoal(supabase, goalId, day);
      if (!result.ok) { toast.error(BUX_ERROR_TEXT[result.error]); return; }
      toast.success(result.duplicate ? "Esse desafio já foi resgatado hoje." : "Bux adicionados à sua carteira!");
    } catch { toast.error("Não foi possível resgatar o desafio. Verifique a conexão."); }
    finally { setBusy(null); setAttempt(n => n + 1); }
  };

  if (!ready) return <ProgressLoading title="INICIANDO CLUBE CAMPEÃO" description="Conectando sua sessão e preparando o painel..." />;

  const navItems = [
    { id: "inicio" as const, label: "Início", icon: Gamepad2 },
    { id: "carreira" as const, label: "Carreira", icon: Trophy },
    { id: "bux" as const, label: "Loja (Bux)", icon: ShoppingCart },
    { id: "desafios" as const, label: "Desafios diários", icon: CheckSquare },
    { id: "configuracoes" as const, label: "Configurações", icon: Settings },
  ];

  return (
    <div className="md26-shell cc95-launch cc86-launch reboot-launcher cc-mobile-launch cc-fc-launch aether-launch as-launch-shell" data-aether="home" data-elite-shell="home" data-interface="sharingan">
      <header className="reboot-launch-header aether-launch-header as-launch-header">
      <button className="aether-brand-button" onClick={()=>setTab("inicio")} aria-label="Club Champions — Início"><AetherMark/><span><b>CLUB CHAMPIONS</b><small className="sharingan-signature">SHARINGAN</small></span></button>
      <div className="aether-edition"><i/> CENTRAL DO JOGO</div>
      <div className="aether-account-actions"><button onClick={()=>setTab("bux")}><Coins size={16}/><span>{account?.balance.toLocaleString("pt-BR")??"—"} BUX</span></button><button onClick={()=>user?signOut().catch(()=>toast.error("Não foi possível sair da conta.")):navigate({to:"/auth"})}><UserRound size={16}/><span>{user?"Sair da conta":"Entrar"}</span></button></div>
      </header>
      <div className="cc86-launch-workspace aether-launch-workspace as-launch-workspace"><nav className="cc86-launch-rail aether-launch-rail as-launch-nav" aria-label="Menu principal">{navItems.map(({id,label,icon:Icon})=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>setTab(id)}><Icon size={19}/><span>{label}</span></button>)}</nav><main className="reboot-launch-content aether-launch-content as-launch-stage" data-hub-page={tab}>
        {tab==="inicio"&&<StudioLauncher slots={slots} activeId={currentSlot?.id} onOpen={openCareer} onCreate={()=>navigate({to:"/career-select"})} onSettings={()=>setTab("configuracoes")} onChallenges={()=>setTab("desafios")}/>}
        {tab==="configuracoes"&&<GameSettingsPanel/>}
        {tab === "carreira" && <section className="ae-home-panel hub-panel hub-subpage"><div className="hub-panel-head"><div><span>SUA JORNADA</span><h2>Suas carreiras</h2></div><button onClick={() => navigate({ to: "/career-select" })}>NOVA CARREIRA <Plus size={15} /></button></div>{slots.length ? slots.map((slot) => <div className="hub-save-row" key={slot.id}><div className="hub-save-crest"><Shield /></div><div className="hub-save-info"><b>{slot.clubName}</b><small>{slot.name} · Temporada {slot.season} · Série {slot.division}</small></div><button onClick={() => openCareer(slot.id)}>ABRIR <ArrowRight size={14} /></button></div>) : <div className="hub-empty"><Trophy /><b>Nenhuma carreira por aqui ainda</b><button onClick={() => navigate({ to: "/career-select" })}>CRIAR CARREIRA</button></div>}</section>}

          {tab === "bux" && <section className="ae-home-panel hub-panel hub-subpage hub-bux-page">
            <div className="hub-panel-head"><div><span>ECONOMIA DO JOGO</span><h2><Coins size={23} /> Central Bux</h2></div><div className="hub-balance"><small>SEU SALDO</small><b>{loadingBux ? "..." : account ? account.balance.toLocaleString("pt-BR") : "—"} BUX</b></div></div>
            <p className="hub-note">{BUX_NOTICE}</p>
            {!user ? <div className="hub-empty"><LockKeyhole /><b>Entre para acessar sua carteira</b><span>Seu saldo e suas recompensas ficam salvos na sua conta.</span><button onClick={() => navigate({ to: "/auth" })}>ENTRAR NA CONTA</button></div> : loadError ? <div className="hub-empty"><b>Não foi possível carregar sua carteira.</b><button onClick={() => setAttempt((n) => n + 1)}><RefreshCw size={15} /> TENTAR NOVAMENTE</button></div> : <>
              <div className="hub-bux-shortcuts"><button onClick={() => setTab("desafios")}><Target /><b>Desafios diários</b><small>Ganhe até {BUX_DAILY_CAP} Bux por dia</small><ArrowRight /></button><button onClick={() => openCareer()}><Trophy /><b>Melhorias da carreira</b><small>Use seus Bux dentro do modo carreira</small><ArrowRight /></button></div>
              <div className="hub-recent"><h3>Últimas movimentações</h3>{account?.recent.length ? account.recent.slice(0, 6).map((tx) => <div className="hub-tx" key={tx.key}><span>{tx.kind === "grant" ? "Recompensa recebida" : "Item adquirido"}</span><b className={tx.amount > 0 ? "positive" : ""}>{tx.amount > 0 ? "+" : ""}{tx.amount} Bux</b></div>) : <p>Suas movimentações aparecerão aqui.</p>}</div>
            </>}
          </section>}

          {tab === "desafios" && <section className="ae-home-panel hub-panel hub-subpage hub-challenges-page">
            <div className="hub-panel-head"><div><span>RENOVA TODO DIA À MEIA-NOITE</span><h2><Target size={23} /> Desafios diários</h2></div><div className="hub-balance"><small>GANHOS DE HOJE</small><b>{account?.earnedToday ?? 0}/{BUX_DAILY_CAP} BUX</b></div></div>
            <p className="hub-note">Complete objetivos no modo carreira e volte aqui para resgatar suas recompensas.</p>
            {!user ? <div className="hub-empty"><LockKeyhole /><b>Entre para salvar seus Bux</b><span>Faça login para resgatar e guardar suas recompensas.</span><button onClick={() => navigate({ to: "/auth" })}>ENTRAR NA CONTA</button></div> : <>
              <div className="hub-goals">{BUX_GOALS.map((goal) => {
                const progress = goalProgress(goal, activeCareer?.buxDaily, day);
                const claimed = account?.claimedToday.includes(goal.id) ?? false;
                const capped = (account?.earnedToday ?? 0) + goal.amount > BUX_DAILY_CAP;
                return <article className="hub-goal" key={goal.id}><div className="hub-goal-icon"><Award /></div><div className="hub-goal-main"><b>{goal.name}</b><small>{progress.value} de {progress.target} concluídos</small><div className="hub-progress"><i style={{ width: `${Math.min(100, progress.value / progress.target * 100)}%` }} /></div></div><div className="hub-goal-reward"><b>+{goal.amount}</b><small>BUX</small><button disabled={!progress.done || claimed || capped || busy !== null || !account} onClick={() => claim(goal.id)}>{busy === goal.id ? "..." : claimed ? "RESGATADO" : capped ? "LIMITE" : progress.done ? "RESGATAR" : "EM ANDAMENTO"}</button></div></article>;
              })}</div>
              {!activeCareer && <p className="hub-inline-hint">Crie uma carreira para começar a cumprir os objetivos.</p>}
            </>}
          </section>}
        </main></div>
    </div>
  );
}

function SparklesIcon() {
  return <span aria-hidden="true">✦</span>;
}
