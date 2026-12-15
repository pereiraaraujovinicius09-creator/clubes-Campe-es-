import "@/components/aether/sharingan-screens.css";
import "@/components/aether/sharingan-auxiliary.css";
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
    <div className="sg-home-shell cc86-launch" data-aether="home" data-elite-shell="home" data-interface="sharingan">
      <header className="sg-home-header">
      <button className="sg-home-brand" onClick={()=>setTab("inicio")} aria-label="Club Champions — Início"><AetherMark/><span><b>CLUB CHAMPIONS</b><small className="sharingan-signature">SHARINGAN</small></span></button>
      <div className="sg-home-edition"><i/> CENTRAL DO JOGO</div>
      <div className="sg-home-account"><button onClick={()=>setTab("bux")}><Coins size={16}/><span>{account?.balance.toLocaleString("pt-BR")??"—"} BUX</span></button><button onClick={()=>user?signOut().catch(()=>toast.error("Não foi possível sair da conta.")):navigate({to:"/auth"})}><UserRound size={16}/><span>{user?"Sair da conta":"Entrar"}</span></button></div>
      </header>
      <div className="sg-home-workspace"><nav className="sg-home-nav cc86-launch-rail" aria-label="Menu principal">{navItems.map(({id,label,icon:Icon})=><button key={id} aria-current={tab===id?"page":undefined} onClick={()=>setTab(id)}><Icon size={19}/><span>{label}</span></button>)}</nav><main className="sg-home-content" data-hub-page={tab}>
        {tab==="inicio"&&<StudioLauncher slots={slots} activeId={currentSlot?.id} onOpen={openCareer} onCreate={()=>navigate({to:"/career-select"})} onSettings={()=>setTab("configuracoes")} onChallenges={()=>setTab("desafios")}/>}
        {tab==="configuracoes"&&<GameSettingsPanel/>}
        {tab==="carreira"&&<section className="sg-screen sg-home-careers" data-sharingan-screen="home-careers"><header className="sg-top"><div><small>SUA JORNADA</small><h1>Minhas carreiras</h1></div><button className="sg-primary" onClick={()=>navigate({to:"/career-select"})}><Plus size={17}/> Gerenciar carreiras</button></header><div className="sg-home-saves"><aside className="sg-pane sg-home-stat"><Trophy size={35}/><small>SEUS SALVAMENTOS</small><strong>{slots.length}</strong><p>Retome de onde parou ou comece uma nova história.</p></aside><div className="sg-pane sg-home-save-list"><div className="sg-scroll">{slots.map((slot,i)=><button className="sg-home-save-row" key={slot.id} onClick={()=>openCareer(slot.id)}><span className="sg-save-no">{String(i+1).padStart(2,"0")}</span><Shield size={25}/><span><b>{slot.clubName}</b><small>{slot.name} · Temporada {slot.season} · Série {slot.division}</small></span><ArrowRight size={17}/></button>)}{!slots.length&&<div className="sg-empty-state"><Trophy size={35}/><b>Nenhuma carreira por aqui ainda</b><button onClick={()=>navigate({to:"/career-select"})}>Criar carreira</button></div>}</div></div></div></section>}
        {tab==="bux"&&<section className="sg-screen sg-wallet" data-sharingan-screen="home-bux"><header className="sg-top"><div><small>ECONOMIA DO JOGO</small><h1>Central Bux</h1></div></header><div className="sg-wallet-layout"><aside className="sg-pane sg-home-stat"><Coins size={32}/><small>SALDO DISPONÍVEL</small><strong>{loadingBux?"…":account?account.balance.toLocaleString("pt-BR"):"—"}</strong><b>BUX</b><p>{BUX_NOTICE}</p></aside><section className="sg-pane"><header><h2>Carteira e atividades</h2></header>{!user?<div className="sg-empty-state"><LockKeyhole size={28}/><b>Entre para acessar sua carteira</b><p>Suas recompensas ficam salvas na conta.</p><button className="sg-primary" onClick={()=>navigate({to:"/auth"})}>Entrar na conta</button></div>:loadError?<div className="sg-empty-state"><b>Não foi possível carregar sua carteira.</b><button onClick={()=>setAttempt(n=>n+1)}><RefreshCw size={15}/> Tentar novamente</button></div>:<><div className="sg-wallet-actions"><button onClick={()=>setTab("desafios")}><Target size={20}/><span><b>Desafios diários</b><small>Até {BUX_DAILY_CAP} Bux por dia</small></span><ArrowRight size={15}/></button><button onClick={()=>openCareer()}><Trophy size={20}/><span><b>Melhorias da carreira</b><small>Itens e benefícios no jogo</small></span><ArrowRight size={15}/></button></div><h3>Últimas movimentações</h3><div className="sg-scroll">{account?.recent.length?account.recent.slice(0,6).map(tx=><div className="sg-wallet-transaction" key={tx.key}><span>{tx.kind==="grant"?"Recompensa recebida":"Item adquirido"}</span><b data-positive={tx.amount>0}>{tx.amount>0?"+":""}{tx.amount} Bux</b></div>):<p>Suas movimentações aparecerão aqui.</p>}</div></>}</section></div></section>}
        {tab==="desafios"&&<section className="sg-screen sg-daily" data-sharingan-screen="home-challenges"><header className="sg-top"><div><small>OBJETIVOS DIÁRIOS</small><h1>Desafios</h1></div><small>Renovação à meia-noite</small></header><div className="sg-wallet-layout"><aside className="sg-pane sg-home-stat"><Target size={34}/><small>GANHOS DE HOJE</small><strong>{account?.earnedToday??0}<em>/{BUX_DAILY_CAP}</em></strong><b>BUX</b><p>Complete os objetivos no modo carreira.</p><span className="sg-daily-track"><i style={{width:Math.min(100,(account?.earnedToday??0)/BUX_DAILY_CAP*100)+"%"}}/></span></aside><section className="sg-pane"><header><h2>Recompensas disponíveis</h2></header>{!user?<div className="sg-empty-state"><LockKeyhole size={28}/><b>Entre para salvar seus Bux</b><button className="sg-primary" onClick={()=>navigate({to:"/auth"})}>Entrar na conta</button></div>:<div className="sg-scroll">{BUX_GOALS.map(goal=>{const progress=goalProgress(goal,activeCareer?.buxDaily,day),claimed=account?.claimedToday.includes(goal.id)??false,capped=(account?.earnedToday??0)+goal.amount>BUX_DAILY_CAP;return <article className="sg-daily-task" key={goal.id}><Award size={22}/><div><b>{goal.name}</b><small>{progress.value} de {progress.target} concluídos</small><span className="sg-daily-track"><i style={{width:Math.min(100,progress.value/progress.target*100)+"%"}}/></span></div><strong>+{goal.amount}<small> Bux</small></strong><button className={progress.done&&!claimed&&!capped?"sg-primary":""} disabled={!progress.done||claimed||capped||busy!==null||!account} onClick={()=>claim(goal.id)}>{busy===goal.id?"…":claimed?"Resgatado":capped?"Limite":progress.done?"Resgatar":"Em andamento"}</button></article>})}{!activeCareer&&<p>Crie uma carreira para começar a cumprir os objetivos.</p>}</div>}</section></div></section>}
        </main></div>
    </div>
  );
}

function SparklesIcon() {
  return <span aria-hidden="true">✦</span>;
}
