import "@/components/ui/future-console.css";
import {GameSettingsPanel} from "./game-settings-panel";
import {AetherMark} from "@/components/ui/aether-brand";
import "@/components/ui/aether.css";
import {applyGameSettings,readGameSettings} from "@/lib/presentation/game-settings";

import "../game/fc-inspired.css";
import "@/components/ui/console-layout.css";

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Award, CalendarDays, CheckSquare, Coins, Database, FileJson, Gamepad2, Play, LockKeyhole, LogOut, Plus, RefreshCw, Settings, Shield, ShoppingCart, Target, Trophy, Upload, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { BUX_DAILY_CAP, BUX_GOALS, BUX_NOTICE, brDay, goalProgress, type BuxAccount } from "@/lib/game/bux";
import { BUX_ERROR_TEXT, buxClaimGoal, loadBuxAccount } from "@/lib/game/bux-storage";
import { getActiveSlot, getSlot, listSlots, setActiveSlot, resetAllCareerSlotsForWorldImport } from "@/lib/game/career-slots";
import type { CareerV2 } from "@/lib/game/career";
import { ProgressLoading } from "@/components/ui/progress-loading";
import { loadDataPack, parseDataPackFile, saveDataPack, saveDataPackAssets, clearDataPackAssets, clearDataPack, DATAPACK_MAX_BYTES, dataPackCompetitionCatalog, type DataPackImport } from "@/lib/game/datapack";

type HubTab = "inicio" | "carreira" | "bux" | "desafios" | "datapack" | "configuracoes";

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
  const [dataPack, setDataPack] = useState<DataPackImport | null>(null);
  const [importingPack, setImportingPack] = useState(false);
  const [packError, setPackError] = useState<string | null>(null);
  const day = brDay();
  useEffect(() => {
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
    if (!user?.id) { setAccount(null); return; }
    let cancelled = false;
    setLoadingBux(true); setLoadError(false);
    loadBuxAccount(supabase, user.id, day)
      .then((data) => { if (!cancelled) setAccount(data); })
      .catch(() => { if (!cancelled) setLoadError(true); })
      .finally(() => { if (!cancelled) setLoadingBux(false); });
    return () => { cancelled = true; };
  }, [user?.id, day, attempt]);

  useEffect(()=>{const back=(e:Event)=>{if(importingPack){e.preventDefault();return;}if(tab!=="inicio"){e.preventDefault();setTab("inicio");}};window.addEventListener("ccw-android-back",back);return()=>window.removeEventListener("ccw-android-back",back);},[tab,importingPack]);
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
    { id: "configuracoes" as const, label: "Configurações", icon: Settings },
  ];

  return (
    <div className="cc95-launch cc86-launch reboot-launcher cc-mobile-launch cc-fc-launch aether-launch" data-aether="home">
      <header className="reboot-launch-header aether-launch-header">
      <button className="aether-brand-button" onClick={()=>setTab("inicio")} aria-label="Club Champions — Início"><AetherMark/><span><b>CLUB CHAMPIONS</b><small>AETHER / WORLD</small></span></button>
      <div className="aether-edition"><i/> CENTRAL DO JOGO</div>
      <div className="aether-account-actions"><button onClick={()=>setTab("bux")}><Coins size={16}/><span>{account?.balance.toLocaleString("pt-BR")??"—"} BUX</span></button><button onClick={()=>user?signOut().catch(()=>toast.error("Não foi possível sair da conta.")):navigate({to:"/auth"})}><UserRound size={16}/><span>{user?"Sair da conta":"Entrar"}</span></button></div>
      </header>
      <div className="cc86-launch-workspace aether-launch-workspace"><nav className="cc86-launch-rail aether-launch-rail" aria-label="Menu principal">{navItems.map(({id,label,icon:Icon})=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>setTab(id)}><Icon size={19}/><span>{label}</span></button>)}</nav><main className="reboot-launch-content aether-launch-content" data-hub-page={tab}>
        {tab==="inicio"&&<div className="aether-launch-dashboard">
          <section className="aether-welcome">
            <div className="aether-field-art" aria-hidden="true"><div/><div/><div/><div/></div>
            <div className="aether-welcome-kicker"><span>WORLD EDITION</span><span>01 / AETHER</span></div>
            <div className="aether-welcome-copy"><small>A PRÓXIMA ERA DO FUTEBOL</small><h1>O FUTEBOL<br/><em>É SEU.</em></h1><p>Construa um clube. Escreva a sua história.</p></div>
            <div className="aether-launch-actions"><button className="aether-primary" onClick={()=>openCareer()}><Play size={19}/><span>{slots.length?"Continuar carreira":"Iniciar carreira"}</span><ArrowRight size={18}/></button><button onClick={()=>navigate({to:"/career-select"})}><Plus size={17}/> Nova carreira</button></div>
          </section>
          <aside className="aether-save-dock"><header><div><small>SEU UNIVERSO</small><h2>Carreiras</h2></div><button aria-label="Gerenciar carreiras" onClick={()=>navigate({to:"/career-select"})}><ArrowRight size={18}/></button></header>
          <div className="aether-save-scroll">{slots.length?slots.map((s,i)=><button className="aether-save-card" key={s.id} data-active={s.id===currentSlot?.id} onClick={()=>openCareer(s.id)}><span className="aether-save-number">{String(i+1).padStart(2,"0")}</span><Shield size={23}/><span><b>{s.clubName}</b><small>{s.manager} · {s.season}</small></span><ArrowRight size={16}/></button>):<div className="aether-empty"><Trophy size={33}/><b>Comece sua história</b><p>Escolha o clube que vai levar ao topo.</p></div>}</div>
          <div className="aether-dock-footer"><button onClick={()=>setTab("desafios")}><Target size={18}/><span>Desafios</span></button><button onClick={()=>setTab("configuracoes")}><Settings size={18}/><span>Ajustes</span></button></div></aside>
        </div>}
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

          {tab === "datapack" && <section className="ae-home-panel hub-panel hub-subpage">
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
        {importingPack&&<ProgressLoading title="IMPORTANDO DATAPACK" description="Lendo o arquivo, preparando os clubes e salvando os escudos." stage="Importação de dados"/>}
    </div>
  );
}

function SparklesIcon() {
  return <span aria-hidden="true">✦</span>;
}
