import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Award, Coins, Flame, Gamepad2, LockKeyhole, Plus, RefreshCw, Shield, Sparkles, Target, Trophy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { BUX_DAILY_CAP, BUX_GOALS, BUX_NOTICE, brDay, goalProgress } from "@/lib/game/bux";
import { BUX_ERROR_TEXT, buxClaimGoal, loadBuxAccount } from "@/lib/game/bux-storage";
import { getActiveSlot, getSlot, listSlots, setActiveSlot } from "@/lib/game/career-slots";
import type { CareerV2 } from "@/lib/game/career";

type HubTab = "inicio" | "bux" | "desafios";

export function HomeScreen() {
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const [tab, setTab] = useState<HubTab>("inicio");
  const [slots, setSlots] = useState(() => listSlots());
  const [activeId, setActiveId] = useState<string | null>(() => getActiveSlot() ?? listSlots()[0]?.id ?? null);
  const [account, setAccount] = useState<BuxAccount | null>(null);
  const [loadingBux, setLoadingBux] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const day = brDay();
  const activeCareer = useMemo<CareerV2 | null>(() => activeId ? getSlot(activeId) : null, [activeId, slots]);
  const currentSlot = slots.find((s) => s.id === activeId) ?? slots[0] ?? null;

  // Mantém a central sincronizada quando uma carreira é criada, renomeada ou removida.
  useEffect(() => {
    const refreshSlots = () => {
      const next = listSlots();
      setSlots(next);
      setActiveId((current) => current && next.some((slot) => slot.id === current)
        ? current
        : getActiveSlot() ?? next[0]?.id ?? null);
    };
    window.addEventListener("focus", refreshSlots);
    window.addEventListener("pageshow", refreshSlots);
    window.addEventListener("storage", refreshSlots);
    return () => {
      window.removeEventListener("focus", refreshSlots);
      window.removeEventListener("pageshow", refreshSlots);
      window.removeEventListener("storage", refreshSlots);
    };
  }, []);

  useEffect(() => {
    if (!user?.id) { setAccount(null); return; }
    let cancelled = false;
    setLoadingBux(true); setLoadError(false);
    loadBuxAccount(supabase, user.id, day)
      .then((data) => { if (!cancelled) setAccount(data); })
      .catch(() => { if (!cancelled) setLoadError(true); })
      .finally(() => { if (!cancelled) setLoadingBux(false); });
    return () => { cancelled = true; };
  }, [user?.id, day, attempt]);

  const openCareer = (id?: string) => {
    const target = id ?? currentSlot?.id;
    if (target) setActiveSlot(target);
    navigate({ to: target ? "/career" : "/career-select" });
  };
  const claim = async (goalId: string) => {
    if (!user?.id) { toast.error("Entre na sua conta para resgatar Bux."); return; }
    setBusy(goalId);
    const result = await buxClaimGoal(supabase, goalId, day);
    setBusy(null);
    if (!result.ok) { toast.error(BUX_ERROR_TEXT[result.error]); setAttempt((n) => n + 1); return; }
    toast.success(result.duplicate ? "Esse desafio já foi resgatado hoje." : "Bux adicionados à sua carteira!");
    setAttempt((n) => n + 1);
  };

  if (!ready) return <div className="hub-loading"><div className="g-spinner" /></div>;

  return (
    <div className="hub-shell">
      <header className="hub-topbar">
        <button className="hub-brand" onClick={() => setTab("inicio")} aria-label="Página inicial">
          <span className="hub-brand-mark"><Trophy size={24} /></span>
          <span><b>CLUBE CAMPEÃO</b><small>WORLD</small></span>
        </button>
        <div className="hub-top-actions">
          <button className="hub-wallet" onClick={() => setTab("bux")}><Coins size={17} /><span>{account ? account.balance : "—"} BUX</span></button>
          {user ? <button className="hub-account" onClick={() => supabase.auth.signOut()}>Sair</button> : <button className="hub-account" onClick={() => navigate({ to: "/auth" })}>Entrar</button>}
        </div>
      </header>

      <main className="hub-content">
        <div className="hub-eyebrow"><span className="hub-live-dot" /> CENTRAL DO JOGO <span>•</span> {new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</div>
        <section className="hub-hero">
          <div className="hub-hero-copy">
            <div className="hub-kicker"><Sparkles size={14} /> SEU PRÓXIMO CAPÍTULO COMEÇA AQUI</div>
            <h1>O futebol é seu.<br /><em>A história também.</em></h1>
            <p>Crie seu clube, conquiste títulos e construa uma carreira lendária no seu ritmo.</p>
            <div className="hub-hero-actions">
              <button className="hub-primary" onClick={() => openCareer()}>{currentSlot ? "CONTINUAR CARREIRA" : "COMEÇAR A JOGAR"} <ArrowRight size={18} /></button>
              <button className="hub-secondary" onClick={() => navigate({ to: "/career-select" })}><Plus size={17} /> NOVA CARREIRA</button>
            </div>
          </div>
          <div className="hub-hero-art" aria-hidden="true">
            <div className="hub-orbit hub-orbit-one" /><div className="hub-orbit hub-orbit-two" />
            <div className="hub-ball"><span>CC</span></div>
            <div className="hub-hero-stat"><Trophy size={17} /><span><b>SEU LEGADO</b><small>COMEÇA AGORA</small></span></div>
          </div>
        </section>

        <nav className="hub-nav" aria-label="Menu principal">
          <button className={tab === "inicio" ? "active" : ""} onClick={() => setTab("inicio")}><Gamepad2 /> INÍCIO</button>
          <button className={tab === "bux" ? "active" : ""} onClick={() => setTab("bux")}><Coins /> CENTRAL BUX</button>
          <button className={tab === "desafios" ? "active" : ""} onClick={() => setTab("desafios")}><Target /> DESAFIOS DIÁRIOS</button>
        </nav>

        {tab === "inicio" && <>
          <section className="hub-section-head"><div><span>SEU ESPAÇO</span><h2>Escolha seu próximo passo</h2></div></section>
          <div className="hub-feature-grid">
            <button className="hub-feature hub-feature-career" onClick={() => openCareer()}>
              <span className="hub-feature-icon"><Trophy /></span><small>MODO PRINCIPAL</small><b>Modo carreira</b><p>Assuma o comando e leve seu clube ao topo.</p><span className="hub-feature-link">JOGAR AGORA <ArrowRight size={15} /></span>
            </button>
            <button className="hub-feature hub-feature-bux" onClick={() => setTab("bux")}>
              <span className="hub-feature-icon"><Coins /></span><small>MOEDA DO JOGO</small><b>Central Bux</b><p>Confira seu saldo, resgate recompensas e veja os itens disponíveis.</p><span className="hub-feature-link">ABRIR CENTRAL <ArrowRight size={15} /></span>
            </button>
            <button className="hub-feature hub-feature-challenges" onClick={() => setTab("desafios")}>
              <span className="hub-feature-icon"><Target /></span><small>RECOMPENSAS</small><b>Desafios diários</b><p>Complete objetivos e ganhe Bux todos os dias.</p><span className="hub-feature-link">VER DESAFIOS <ArrowRight size={15} /></span>
            </button>
          </div>

          <section className="hub-lower-grid">
            <div className="hub-panel">
              <div className="hub-panel-head"><div><span>RETOMAR DE ONDE PAROU</span><h3>Suas carreiras</h3></div><button onClick={() => navigate({ to: "/career-select" })}>GERENCIAR <ArrowRight size={14} /></button></div>
              {slots.length ? slots.slice(0, 3).map((slot) => <div className="hub-save-row" key={slot.id}><div className="hub-save-crest"><Shield /></div><div className="hub-save-info"><b>{slot.clubName}</b><small>{slot.name} · Temporada {slot.season} · Série {slot.division}</small></div><button onClick={() => openCareer(slot.id)}>ABRIR <ArrowRight size={14} /></button></div>) : <div className="hub-empty"><Trophy /><b>Nenhuma carreira por aqui ainda</b><span>Crie sua primeira carreira e comece a construir sua história.</span><button onClick={() => openCareer()}>CRIAR CARREIRA <ArrowRight size={15} /></button></div>}
            </div>
            <button className="hub-daily-card" onClick={() => setTab("desafios")}><div className="hub-daily-icon"><Flame /></div><span>TODO DIA TEM RECOMPENSA</span><b>Uma nova missão.<br />Mais Bux no bolso.</b><small>Confira os objetivos de hoje e não deixe os prêmios passarem.</small><strong>VER MISSÕES <ArrowRight size={15} /></strong></button>
          </section>
        </>}

        {tab === "bux" && <section className="hub-panel hub-bux-page">
          <div className="hub-panel-head"><div><span>ECONOMIA DO JOGO</span><h2><Coins size={23} /> Central Bux</h2></div><div className="hub-balance"><small>SEU SALDO</small><b>{loadingBux ? "..." : account ? account.balance.toLocaleString("pt-BR") : "—"} BUX</b></div></div>
          <p className="hub-note">{BUX_NOTICE}</p>
          {!user ? <div className="hub-empty"><LockKeyhole /><b>Entre para acessar sua carteira</b><span>Seu saldo e suas recompensas ficam salvos na sua conta.</span><button onClick={() => navigate({ to: "/auth" })}>ENTRAR NA CONTA <ArrowRight size={15} /></button></div> : loadError ? <div className="hub-empty"><b>Não foi possível carregar sua carteira.</b><button onClick={() => setAttempt((n) => n + 1)}><RefreshCw size={15} /> TENTAR NOVAMENTE</button></div> : <><div className="hub-bux-shortcuts"><button onClick={() => setTab("desafios")}><Target /><b>Desafios diários</b><small>Ganhe até {BUX_DAILY_CAP} Bux por dia</small><ArrowRight /></button><button onClick={() => openCareer()}><Sparkles /><b>Melhorias da carreira</b><small>Use seus Bux dentro do modo carreira</small><ArrowRight /></button></div><div className="hub-recent"><h3>Últimas movimentações</h3>{account?.recent.length ? account.recent.slice(0, 6).map((tx) => <div className="hub-tx" key={tx.key}><span>{tx.kind === "grant" ? "Recompensa recebida" : "Item adquirido"}</span><b className={tx.amount > 0 ? "positive" : ""}>{tx.amount > 0 ? "+" : ""}{tx.amount} Bux</b></div>) : <p>Suas movimentações aparecerão aqui.</p>}</div></>}
        </section>}

        {tab === "desafios" && <section className="hub-panel hub-challenges-page">
          <div className="hub-panel-head"><div><span>RENOVA TODO DIA À MEIA-NOITE</span><h2><Target size={23} /> Desafios diários</h2></div><div className="hub-balance"><small>GANHOS DE HOJE</small><b>{account?.earnedToday ?? 0}/{BUX_DAILY_CAP} BUX</b></div></div>
          <p className="hub-note">Complete objetivos no modo carreira e volte aqui para resgatar suas recompensas. Seus desafios ficam fora da carreira, nesta central.</p>
          {!user ? <div className="hub-empty"><LockKeyhole /><b>Entre para salvar seus Bux</b><span>Faça login para resgatar e guardar suas recompensas.</span><button onClick={() => navigate({ to: "/auth" })}>ENTRAR NA CONTA</button></div> : <>
            <div className="hub-goals">{BUX_GOALS.map((goal) => {
              const progress = goalProgress(goal, activeCareer?.buxDaily, day);
              const claimed = account?.claimedToday.includes(goal.id) ?? false;
              const capped = (account?.earnedToday ?? 0) + goal.amount > BUX_DAILY_CAP;
              return <article className="hub-goal" key={goal.id}><div className="hub-goal-icon"><Award /></div><div className="hub-goal-main"><b>{goal.name}</b><small>{progress.value} de {progress.target} concluídos</small><div className="hub-progress"><i style={{ width: `${Math.min(100, progress.value / progress.target * 100)}%` }} /></div></div><div className="hub-goal-reward"><b>+{goal.amount}</b><small>BUX</small><button disabled={!progress.done || claimed || capped || busy !== null || !account} onClick={() => claim(goal.id)}>{busy === goal.id ? "..." : claimed ? "RESGATADO" : capped ? "LIMITE" : progress.done ? "RESGATAR" : "EM ANDAMENTO"}</button></div></article>;
            })}</div>
            {!activeCareer && <p className="hub-inline-hint">Crie uma carreira para começar a cumprir os objetivos. Você poderá consultar esta tela a qualquer momento.</p>}
          </>}
        </section>}
      </main>
      <footer className="hub-footer"><span>CLUBE CAMPEÃO WORLD</span><small>CONSTRUA SUA HISTÓRIA.</small></footer>
    </div>
  );
}
