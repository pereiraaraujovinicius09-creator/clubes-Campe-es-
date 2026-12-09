import "../arena.css";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Award, CalendarDays, CheckSquare, Coins, Database, FileJson, Gamepad2, LockKeyhole, LogOut, Plus, RefreshCw, Settings, Shield, ShoppingCart, Target, Trophy, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { BUX_DAILY_CAP, BUX_GOALS, BUX_NOTICE, brDay, goalProgress, type BuxAccount } from "@/lib/game/bux";
import { BUX_ERROR_TEXT, buxClaimGoal, loadBuxAccount } from "@/lib/game/bux-storage";
import { getActiveSlot, getSlot, listSlots, setActiveSlot, resetAllCareerSlotsForWorldImport } from "@/lib/game/career-slots";
import type { CareerV2 } from "@/lib/game/career";
import { ProgressLoading } from "@/components/ui/progress-loading";
import { loadDataPack, parseDataPackFile, saveDataPack, saveDataPackAssets, clearDataPackAssets, clearDataPack, DATAPACK_MAX_BYTES, dataPackCompetitionCatalog, type DataPackImport } from "@/lib/game/datapack";

type HubTab = "inicio" | "carreira" | "bux" | "desafios" | "datapack";

export function HomeScreen() {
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
  const [dataPack, setDataPack] = useState<DataPackImport | null>(null);
  const [importingPack, setImportingPack] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);
  const day = brDay();
  useEffect(() => {
    const resetMarker = "ccw-world-reset-v1";
    if (!localStorage.getItem(resetMarker)) {
      resetAllCareerSlotsForWorldImport();
      localStorage.setItem(resetMarker, "done");
      setSlots([]);
      setActiveId(null);
    }
    const refreshDataPack = () => setDataPack(loadDataPack());
    refreshDataPack();
    window.addEventListener("ccw-datapack-ready", refreshDataPack);
    return () => window.removeEventListener("ccw-datapack-ready", refreshDataPack);
  }, []);

  const importPackFile = async (file?: File) => {
    if (!file) return;
    setImportingPack(true); setPackError(null);
    try {
      if (file.size > DATAPACK_MAX_BYTES) throw new Error("O arquivo deve ter no máximo 1 GB.");
      const result = await parseDataPackFile(file);
      await saveDataPack(result.pack);
      await saveDataPackAssets(result.logos);
      setDataPack(result.pack);
      const clubsCount = Object.keys(result.pack.squads).length;
      const playersCount = Object.values(result.pack.squads).reduce((sum, players) => sum + players.length, 0);
      toast.success(`DataPack importado: ${playersCount} jogadores, ${clubsCount} clubes e ${Object.keys(result.logos).length} escudos.`);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível importar esse arquivo.";
      setPackError(message); toast.error(message);
    } finally { setImportingPack(false); }
  };
  const removeDataPack = async () => {
    await clearDataPack();
    await clearDataPackAssets();
    setDataPack(null); setPackError(null);
    toast.success("DataPack removido. As carreiras salvas continuam intactas.");
  };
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
    window.addEventListener("pageshow", refreshSlots);
    window.addEventListener("storage", refreshSlots);
    return () => {
      window.removeEventListener("focus", refreshSlots);
      window.removeEventListener("pageshow", refreshSlots);
      window.removeEventListener("storage", refreshSlots);
    };
  }, [ready, user?.id]);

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
    if (target) setActiveSlot(target, user?.id ?? null);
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

  if (!ready) return <ProgressLoading title="INICIANDO CLUBE CAMPEÃO" description="Conectando sua sessão e preparando o painel..." />;

  const navItems = [
    { id: "inicio" as const, label: "Início", icon: Gamepad2 },
    { id: "carreira" as const, label: "Carreira", icon: Trophy },
    { id: "bux" as const, label: "Loja (Bux)", icon: ShoppingCart },
    { id: "desafios" as const, label: "Desafios diários", icon: CheckSquare },
    { id: "datapack" as const, label: "DataPack", icon: Database },
  ];

  return (
    <div className="arena-home">
      <header className="arena-bar">
        <button className="arena-wordmark" onClick={()=>setTab("inicio")}><Trophy size={22}/><span>CLUBE CAMPEÃO <small>WORLD</small></span></button>
        <nav className="arena-nav" aria-label="Menu principal">
          {navItems.map(({id,label,icon:Icon})=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>id==="carreira"?openCareer():setTab(id)}><Icon size={17}/>{label}</button>)}
        </nav>
        <button className="arena-balance" aria-label="Central Bux" onClick={()=>setTab("bux")}><Coins size={17}/><span>{account?.balance.toLocaleString("pt-BR")??"—"}</span></button>
        <button className="arena-user" aria-label={user?"Sair da conta":"Entrar na conta"} onClick={()=>user?signOut().catch(()=>toast.error("Não foi possível sair da conta.")):navigate({to:"/auth"})}><UserRound size={20}/><span>{user?.email?.split("@")[0]??"Entrar"}</span></button>
      </header>
      <main className="arena-main">
        {tab==="inicio"&&<div className="arena-front">
          <section className="arena-feature">
            <div className="arena-feature-copy"><span className="arena-tag">MODO CARREIRA / WORLD</span><h1>O FUTEBOL<br/>É SEU.</h1><p>Monte o elenco. Comande a partida. Construa sua história.</p>
            <button className="arena-action" onClick={()=>openCareer()}><Gamepad2 size={21}/> {slots.length?"CONTINUAR CARREIRA":"COMEÇAR A JOGAR"} <ArrowRight size={19}/></button>
            <button className="arena-link" onClick={()=>navigate({to:"/career-select"})}>Gerenciar carreiras <ArrowRight size={15}/></button></div>
            <div className="arena-feature-mark" aria-hidden="true">CC<span>WORLD</span></div>
          </section>
          <aside className="arena-side">
            <div className="arena-section-head"><h2>Carreiras</h2><button onClick={()=>navigate({to:"/career-select"})}><Plus size={18}/> Nova</button></div>
            <div className="arena-saves">{slots.length?slots.slice(0,4).map(slot=><button key={slot.id} className="arena-save" onClick={()=>openCareer(slot.id)}><Shield size={26}/><span><b>{slot.clubName}</b><small>{slot.name} · {slot.season}</small></span><ArrowRight size={17}/></button>):<button className="arena-save" onClick={()=>navigate({to:"/career-select"})}><Plus size={26}/><span><b>Seu primeiro clube</b><small>Crie uma carreira</small></span><ArrowRight size={17}/></button>}</div>
            <div className="arena-utilities"><button onClick={()=>setTab("desafios")}><Target size={22}/><span><b>Desafios</b><small>{account?.claimedToday.length??0}/{BUX_GOALS.length} resgatados</small></span></button><button onClick={()=>setTab("datapack")}><Database size={22}/><span><b>DataPack</b><small>{dataPack?"Ativo":"Importar dados"}</small></span></button><button onClick={()=>setTab("bux")}><Coins size={22}/><span><b>Central Bux</b><small>Carteira e recompensas</small></span></button></div>
          </aside>
        </div>}
        {tab === "carreira" && <section className="hub-panel hub-subpage"><div className="hub-panel-head"><div><span>SUA JORNADA</span><h2>Suas carreiras</h2></div><button onClick={() => navigate({ to: "/career-select" })}>NOVA CARREIRA <Plus size={15} /></button></div>{slots.length ? slots.map((slot) => <div className="hub-save-row" key={slot.id}><div className="hub-save-crest"><Shield /></div><div className="hub-save-info"><b>{slot.clubName}</b><small>{slot.name} · Temporada {slot.season} · Série {slot.division}</small></div><button onClick={() => openCareer(slot.id)}>ABRIR <ArrowRight size={14} /></button></div>) : <div className="hub-empty"><Trophy /><b>Nenhuma carreira por aqui ainda</b><button onClick={() => navigate({ to: "/career-select" })}>CRIAR CARREIRA</button></div>}</section>}

          {tab === "bux" && <section className="hub-panel hub-subpage hub-bux-page">
            <div className="hub-panel-head"><div><span>ECONOMIA DO JOGO</span><h2><Coins size={23} /> Central Bux</h2></div><div className="hub-balance"><small>SEU SALDO</small><b>{loadingBux ? "..." : account ? account.balance.toLocaleString("pt-BR") : "—"} BUX</b></div></div>
            <p className="hub-note">{BUX_NOTICE}</p>
            {!user ? <div className="hub-empty"><LockKeyhole /><b>Entre para acessar sua carteira</b><span>Seu saldo e suas recompensas ficam salvos na sua conta.</span><button onClick={() => navigate({ to: "/auth" })}>ENTRAR NA CONTA</button></div> : loadError ? <div className="hub-empty"><b>Não foi possível carregar sua carteira.</b><button onClick={() => setAttempt((n) => n + 1)}><RefreshCw size={15} /> TENTAR NOVAMENTE</button></div> : <>
              <div className="hub-bux-shortcuts"><button onClick={() => setTab("desafios")}><Target /><b>Desafios diários</b><small>Ganhe até {BUX_DAILY_CAP} Bux por dia</small><ArrowRight /></button><button onClick={() => openCareer()}><Trophy /><b>Melhorias da carreira</b><small>Use seus Bux dentro do modo carreira</small><ArrowRight /></button></div>
              <div className="hub-recent"><h3>Últimas movimentações</h3>{account?.recent.length ? account.recent.slice(0, 6).map((tx) => <div className="hub-tx" key={tx.key}><span>{tx.kind === "grant" ? "Recompensa recebida" : "Item adquirido"}</span><b className={tx.amount > 0 ? "positive" : ""}>{tx.amount > 0 ? "+" : ""}{tx.amount} Bux</b></div>) : <p>Suas movimentações aparecerão aqui.</p>}</div>
            </>}
          </section>}

          {tab === "datapack" && <section className="hub-panel hub-subpage">
            <div className="hub-panel-head"><div><span>ELENCOS E DADOS PERSONALIZADOS</span><h2><Database size={23} /> DataPack</h2></div><div className="hub-balance"><small>FORMATO</small><b>ZIP / JSON / CSV</b></div></div>
            <p className="hub-note">Importe um arquivo com os elencos do seu jogo. Os dados serão usados nas próximas carreiras criadas; suas carreiras atuais não serão alteradas.</p>
            <label className="relative flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border-2 border-dashed border-white/20 bg-white/[0.03] p-6 text-center transition hover:border-primary/70 hover:bg-white/[0.06]">
              <span className="rounded-full bg-primary/15 p-4 text-primary"><Upload size={28} /></span>
              <b>{importingPack ? "LENDO ARQUIVO..." : "TOQUE PARA ESCOLHER SEU DATAPACK"}</b>
              <span className="text-sm text-muted-foreground">ZIP com elencos, países, competições e escudos, ou .json/.csv · até 1 GB</span>
              <span className="text-xs text-muted-foreground">Toque em qualquer parte desta área para abrir os arquivos.</span>
              <input type="file" accept="*/*" className="absolute inset-0 h-full w-full cursor-pointer opacity-0" disabled={importingPack} aria-label="Escolher arquivo DataPack" onChange={(event) => { const selected = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (selected) void importPackFile(selected); }} />
            </label>
            {packError && <p className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">{packError}</p>}
            {dataPack ? <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.03] p-4">
              <div className="flex items-center gap-3"><FileJson className="text-primary" size={24} /><div className="min-w-0 flex-1"><b className="block truncate">{dataPack.name}</b><small className="text-muted-foreground">Importado em {new Date(dataPack.importedAt).toLocaleString("pt-BR")}</small></div><span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-400">ATIVO</span></div>
              <div className="mt-4 grid grid-cols-3 gap-3"><div className="rounded-lg bg-black/20 p-3"><small className="text-muted-foreground">CLUBES</small><b className="block text-2xl">{Object.keys(dataPack.squads).length}</b></div><div className="rounded-lg bg-black/20 p-3"><small className="text-muted-foreground">JOGADORES</small><b className="block text-2xl">{Object.values(dataPack.squads).reduce((sum, players) => sum + players.length, 0)}</b></div><div className="rounded-lg bg-black/20 p-3"><small className="text-muted-foreground">ESCUDOS</small><b className="block text-2xl">{dataPack.logoCount ?? 0}</b></div></div>
              <p className="mt-3 text-xs text-muted-foreground">{dataPack.countries?.length ?? 0} países · {dataPackCompetitionCatalog().length} competições reconhecidas. Elencos, nacionalidades e calendários compatíveis são usados nas novas carreiras. Os escudos ficam guardados separadamente.</p>
              <button className="mt-4 text-sm font-semibold text-destructive hover:underline" onClick={removeDataPack}>REMOVER DATAPACK</button>
            </div> : <div className="hub-empty mt-5"><Database /><b>Nenhum DataPack importado</b><span>Depois de importar, o arquivo ficará salvo neste aparelho.</span></div>}
          </section>}

          {tab === "desafios" && <section className="hub-panel hub-subpage hub-challenges-page">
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
        </main>
    </div>
  );
}

function SparklesIcon() {
  return <span aria-hidden="true">✦</span>;
}
