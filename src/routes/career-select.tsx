import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Trophy, Play, Plus, Trash2, Edit3, ArrowLeft, ChevronRight, LogOut, UserRound, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createCareer, money } from "@/lib/game/career";
import { CLUBS } from "@/lib/game/clubs";
import { dataPackClubCatalog, dataPackClubDirectory, dataPackCountryCatalog, getDataPackLogo } from "@/lib/game/datapack";
import { brDay, buxItem, clubUnlockId, FREE_CLUBS, isClubAvailable, type BuxAccount } from "@/lib/game/bux";
import { loadBuxAccount } from "@/lib/game/bux-storage";
import { createSlot, deleteSlot, listSlots, migrateLegacySave, migrateLegacySlots, renameSlot, setActiveSlot } from "@/lib/game/career-slots";
import { initializeSeason } from "@/lib/game/seasons";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/career-select")({
  head: () => ({
    meta: [
      { title: "Clube Campeão World | Carreiras" },
      { name: "description", content: "Escolha ou crie sua carreira no Clube Campeão World." },
      { property: "og:title", content: "Carreiras | Clube Campeão World" },
      { property: "og:description", content: "Escolha sua jornada como técnico." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CareerSelect,
});

export type CareerStart = { manager: string; clubId: string };

function CareerSelect() {
  const { user, ready, signOut } = useAuth();
  const [accountBusy, setAccountBusy] = useState(false);
  const [slots, setSlots] = useState<ReturnType<typeof listSlots>>([]);
  const [openDelete, setOpenDelete] = useState<string | null>(null);
  const [openRename, setOpenRename] = useState<string | null>(null);
  const [renameName, setRenameName] = useState("");
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [selectedClubId, setSelectedClubId] = useState("");
  const [clubLogoUrls, setClubLogoUrls] = useState<Record<string, string>>({});
  const [buxAccount, setBuxAccount] = useState<BuxAccount | null>(null);
  const [buxLoadError, setBuxLoadError] = useState(false);
  const [buxReload, setBuxReload] = useState(0);
  const isOwner = user?.app_metadata?.["role"] === "owner" || user?.app_metadata?.["is_owner"] === true;
  const clubCatalog = useMemo(() => dataPackClubCatalog(), []);
  const dataPackClubIds = useMemo(() => new Set(clubCatalog.filter((club) => !CLUBS.some((base) => base.id === club.id)).map((club) => club.id)), [clubCatalog]);
  const clubDirectory = useMemo(() => dataPackClubDirectory(), []);
  const countryCatalog = useMemo(() => dataPackCountryCatalog(clubDirectory), [clubDirectory]);
  const countryNames = useMemo(() => countryCatalog.map((entry) => entry.name), [countryCatalog]);
  const countryClubs = useMemo(() => clubDirectory.filter((entry) => entry.country === selectedCountry), [clubDirectory, selectedCountry]);
  const divisionNames = useMemo(() => [...new Set(countryClubs.map((entry) => entry.division))].sort((a, b) => a.localeCompare(b, "pt-BR")), [countryClubs]);
  const divisionClubs = useMemo(() => countryClubs.filter((entry) => entry.division === selectedDivision), [countryClubs, selectedDivision]);
  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    setClubLogoUrls({});
    const visible = clubDirectory.filter((entry) => entry.country === selectedCountry && entry.division === selectedDivision);
    Promise.all(visible.map(async (entry) => {
      const blob = await getDataPackLogo(entry.id);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      if (cancelled) URL.revokeObjectURL(url);
      else { created.push(url); setClubLogoUrls((current) => ({ ...current, [entry.id]: url })); }
    })).catch(() => undefined);
    return () => { cancelled = true; created.forEach((url) => URL.revokeObjectURL(url)); };
  }, [selectedCountry, selectedDivision, clubDirectory]);


  const refresh = () => setSlots(listSlots(user?.id ?? null));

  useEffect(() => {
    if (!user?.id) { setBuxAccount(null); setBuxLoadError(false); return; }
    let cancelled = false;
    setBuxLoadError(false);
    loadBuxAccount(supabase, user.id, brDay())
      .then((account) => { if (!cancelled) setBuxAccount(account); })
      .catch(() => { if (!cancelled) setBuxLoadError(true); });
    return () => { cancelled = true; };
  }, [user?.id, buxReload]);

  // Migração e leitura acontecem após a montagem, nunca durante o render.
  useEffect(() => {
    if (!ready) return;
    if (user?.id && isOwner) migrateLegacySlots(user.id, true);
    const legacyId = migrateLegacySave(user?.id ?? null, isOwner);
    setSlots(listSlots(user?.id ?? null));
    if (legacyId) toast.success("Sua carreira anterior foi importada para um slot.");
  }, [ready, user?.id, isOwner]);

  const startCareer = (manager: string, clubId: string) => {
    if (!isOwner && !dataPackClubIds.has(clubId) && !isClubAvailable(buxAccount?.unlocked ?? [], clubId)) {
      toast.error("Esse clube está bloqueado. Desbloqueie-o na Central Bux ou escolha uma das três opções gratuitas.");
      return;
    }
    setBusy(true);
    try {
      const c = initializeSeason(createCareer(manager, clubId));
      createSlot(manager, clubId, c, user?.id ?? null);
      // Vai direto para o jogo da carreira recém-criada.
      window.location.href = "/career";
    } catch {
      setBusy(false);
      toast.error("Não foi possível criar a carreira. Tente novamente.");
    }
  };

  const handleDelete = (id: string) => {
    deleteSlot(id, user?.id ?? null);
    setOpenDelete(null);
    refresh();
    toast.success("Carreira excluída.");
  };

  const handleRename = (id: string) => {
    if (!renameName.trim()) return toast.error("Informe um nome válido para a carreira.");
    renameSlot(id, renameName, user?.id ?? null);
    setOpenRename(null);
    setRenameName("");
    refresh();
    toast.success("Carreira renomeada.");
  };

  return (
    <div className="cs-app">
      <header className="cs-header">
        <div className="cs-brand">
          <Trophy className="cs-brand-icon" />
          <div>
            <h1 className="cs-brand-title">CLUBE CAMPEÃO <span className="cs-brand-sub">WORLD</span></h1>
            <p className="cs-brand-line">Gerencie seu clube. Vença campeonatos. Construa uma dinastia.</p>
          </div>
        </div>
        <div className="cs-user">
          {ready && user ? (
            <>
              <span className="cs-account-email"><UserRound size={15} /> {user.email}</span>
              <Button variant="ghost" className="cs-btn-account" disabled={accountBusy} onClick={async () => {
                setAccountBusy(true);
                try { await signOut(); }
                catch { toast.error("Não foi possível sair da conta. Tente novamente."); }
                finally { setAccountBusy(false); }
              }}>
                <LogOut size={16} /> {accountBusy ? "SAINDO..." : "SAIR DA CONTA"}
              </Button>
            </>
          ) : (
            <Button variant="ghost" className="cs-btn-account" onClick={() => { window.location.href = "/auth"; }}>
              <UserRound size={16} /> ENTRAR NA CONTA
            </Button>
          )}
        </div>
      </header>

      <main className="cs-main">
        <div className="cs-back-home"><Button type="button" variant="outline" onClick={() => { setActiveSlot(null, user?.id ?? null); window.location.replace("/"); }}><ArrowLeft size={16} /> VOLTAR AO INÍCIO</Button></div>
        <section className="cs-hero">
          <div className="cs-hero-text">
            <h2 className="cs-hero-title">SUA CARREIRA</h2>
            <p className="cs-hero-sub">
              Crie quantas carreiras quiser. Cada slot é independente: clube, elenco, finanças,
              transferências e histórico próprios. Fechar o aplicativo ou atualizar o jogo não apaga
              seus saves.
            </p>
          </div>
          <div className="cs-hero-actions">
            <Button className="cs-btn-new" onClick={() => setCreating(true)}><Plus /> NOVA CARREIRA</Button>
          </div>
        </section>

        <section className="cs-slots">
          <h3 className="cs-section-title">CARREIRAS SALVAS</h3>
          {slots.length === 0 ? (
            <div className="cs-empty">
              <p>Nenhuma carreira salva ainda.</p>
              <Button className="cs-btn-empty" onClick={() => setCreating(true)}><Plus /> Criar primeira carreira</Button>
            </div>
          ) : (
            <div className="cs-grid">
              {slots.map((s) => (
                <article key={s.id} className="cs-card">
                  <div className="cs-card-head">
                    <div className="cs-card-info">
                      <div className="cs-card-top">
                        <h4 className="cs-card-name">{s.name}</h4>
                        <span className="cs-card-badge">{s.division}</span>
                      </div>
                      <p className="cs-card-club">{s.clubName} · Gerente {s.manager}</p>
                      <div className="cs-card-meta">
                        <span>Temporada {s.season}</span>
                        <span className="cs-dot">·</span>
                        <span>{money(s.balance)}</span>
                        <span className="cs-dot">·</span>
                        <span>Atualizado {new Date(s.updatedAt).toLocaleDateString("pt-BR")}</span>
                      </div>
                    </div>
                    <div className="cs-card-actions">
                      <Button className="cs-btn-continue" onClick={() => {
                        setActiveSlot(s.id, user?.id ?? null);
                        window.location.href = `/career`;
                      }}>
                        <Play size={16} /> CONTINUAR
                      </Button>
                      <div className="cs-card-ctrls">
                        <Button variant="ghost" size="icon" className="cs-btn-ctrl" title="Renomear" onClick={(e) => { e.stopPropagation(); setOpenRename(s.id); setRenameName(s.name); }}><Edit3 size={16} /></Button>
                        <Button variant="ghost" size="icon" className="cs-btn-ctrl cs-btn-del" title="Excluir" onClick={(e) => { e.stopPropagation(); setOpenDelete(s.id); }}><Trash2 size={16} /></Button>
                      </div>
                    </div>
                  </div>
                  <div className="cs-card-foot">
                    <ArrowLeft size={14} className="cs-foot-icon" /> <span className="cs-foot-text">Toque para continuar</span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Criação de carreira */}
      {creating && (
        <div className="cs-modal" onClick={() => setCreating(false)}>
          <div className="cs-panel" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="cs-modal-close" onClick={() => setCreating(false)}><X size={20} /></Button>
            <h3 className="cs-panel-title">NOVA CARREIRA</h3>
            <p className="cs-panel-sub">Escolha seu clube e assine seu primeiro contrato.</p>
            <form className="cs-form cs-create-form" onSubmit={(e) => {
              e.preventDefault();
              const manager = (e.currentTarget.elements.namedItem("manager") as HTMLInputElement).value.trim();
              if (!manager) return toast.error("Informe o nome do técnico.");
              if (!selectedClubId) return toast.error("Escolha um clube para continuar.");
              startCareer(manager, selectedClubId);
            }}>
              <label className="cs-field-label">Nome do técnico</label>
              <Input name="manager" defaultValue="" placeholder="Ex.: Rafael Costa" maxLength={28} className="cs-input" required />
              <div className="cs-picker-heading">
                <div><span className="cs-picker-kicker">ESCOLHA SUA JORNADA</span><h4>Onde você quer começar?</h4><p>Selecione um país, uma divisão e depois seu clube.</p></div>
                <span className="cs-picker-count">{clubDirectory.length} clubes</span>
              </div>
              <div className="cs-picker-section-title"><span>01</span> PAÍS</div>
              <div className="cs-country-grid">
                {countryNames.map((country) => {
                  const count = clubDirectory.filter((entry) => entry.country === country).length;
                  const code = countryCatalog.find((entry) => entry.name === country)?.code;
                  const flag = code ? String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0))) : country === "Brasil" ? "🇧🇷" : "🌍";
                  return <button type="button" key={country} className={`cs-country-card ${selectedCountry === country ? "is-active" : ""}`} onClick={() => { setSelectedCountry(country); setSelectedDivision(""); setSelectedClubId(""); }}>
                    <span className="cs-country-flag">{flag}</span><span className="cs-country-name">{country}</span><small>{count} clubes</small>
                  </button>;
                })}
              </div>
              {selectedCountry && <>
                {divisionNames.length === 0 && <p className="cs-form-hint">Esse país está no DataPack, mas ainda não há clubes vinculados a ele.</p>}
                <div className="cs-picker-section-title"><span>02</span> DIVISÕES DE {selectedCountry.toLocaleUpperCase("pt-BR")}</div>
                <div className="cs-division-list">
                  {divisionNames.map((division) => <button type="button" key={division} className={`cs-division-chip ${selectedDivision === division ? "is-active" : ""}`} onClick={() => { setSelectedDivision(division); setSelectedClubId(""); }}>
                    <span>{division}</span><small>{countryClubs.filter((entry) => entry.division === division).length} clubes</small>
                  </button>)}
                </div>
              </>}
              {selectedDivision && <>
                <div className="cs-picker-section-title"><span>03</span> CLUBES · {selectedDivision.toLocaleUpperCase("pt-BR")}</div>
                <div className="cs-club-picker-grid">
                  {divisionClubs.map(({ club }) => {
                    const free = FREE_CLUBS.includes(club.id);
                    const fromDataPack = dataPackClubIds.has(club.id);
                    const unlocked = isOwner || fromDataPack || isClubAvailable(buxAccount?.unlocked ?? [], club.id);
                    const price = buxItem(clubUnlockId(club.id))?.amount;
                    return <button type="button" key={club.id} disabled={!unlocked} className={`cs-club-picker-card ${selectedClubId === club.id ? "is-active" : ""} ${!unlocked ? "is-locked" : ""}`} onClick={() => setSelectedClubId(club.id)}>
                      {clubLogoUrls[club.id] ? <img className="cs-club-picker-crest cs-club-picker-logo" src={clubLogoUrls[club.id]} alt={`Escudo do ${club.name}`} /> : <span className="cs-club-picker-crest" style={{background:club.color,color:club.color2}}>{club.short.slice(0,3)}</span>}
                      <span className="cs-club-picker-info"><b>{club.name}</b><small>{fromDataPack ? "DATAPACK" : free ? "GRÁTIS" : unlocked ? "DESBLOQUEADO" : `${price ?? "—"} Bux`}</small></span>
                      {selectedClubId === club.id ? <span className="cs-club-picker-check">✓</span> : null}
                    </button>;
                  })}
                </div>
              </>}
              <p className="cs-form-hint">
                {isOwner ? "Conta do proprietário · Bucks infinitos." : user ? buxLoadError ? "Não foi possível carregar seus Bucks. Os três clubes gratuitos continuam disponíveis. " : buxAccount ? `Saldo: ${buxAccount.balance.toLocaleString("pt-BR")} Bux.` : "Carregando sua carteira Bux…" : "Entre na sua conta para acumular e usar Bucks."}
                {buxLoadError && <button type="button" className="ml-2 underline" onClick={() => setBuxReload((n) => n + 1)}>Tentar novamente</button>}
                {" "}Os clubes do DataPack ficam disponíveis para seleção.
              </p>
              <div className="cs-form-actions">
                <Button type="button" variant="outline" className="cs-btn-cancel" onClick={() => setCreating(false)}>CANCELAR</Button>
                <Button className="cs-btn-create" disabled={busy || !selectedClubId}>{busy ? "CRIANDO..." : selectedClubId ? `ASSINAR COM ${clubCatalog.find((club) => club.id === selectedClubId)?.name ?? "CLUBE"}` : "ESCOLHA UM CLUBE"} <ChevronRight size={18} /></Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Renomear */}
      {openRename && (
        <div className="cs-modal" onClick={() => setOpenRename(null)}>
          <div className="cs-panel" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="cs-modal-close" onClick={() => setOpenRename(null)}><X size={20} /></Button>
            <h3 className="cs-panel-title">RENOMEAR CARREIRA</h3>
            <form className="cs-form" onSubmit={(e) => {
              e.preventDefault();
              handleRename(openRename);
            }}>
              <label className="cs-field-label">Novo nome</label>
              <Input name="name" defaultValue={renameName} onChange={(e) => setRenameName(e.target.value)} className="cs-input" required autoFocus />
              <div className="cs-form-actions">
                <Button type="button" variant="outline" className="cs-btn-cancel" onClick={() => setOpenRename(null)}>CANCELAR</Button>
                <Button className="cs-btn-create">SALVAR</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Excluir */}
      {openDelete && (
        <div className="cs-modal" onClick={() => setOpenDelete(null)}>
          <div className="cs-panel cs-panel-danger" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="cs-modal-close" onClick={() => setOpenDelete(null)}><X size={20} /></Button>
            <h3 className="cs-panel-title">EXCLUIR CARREIRA?</h3>
            <p className="cs-panel-sub">Esta ação não pode ser desfeita. Todo o elenco, finanças e histórico desta carreira serão apagados.</p>
            <div className="cs-form-actions">
              <Button type="button" variant="outline" className="cs-btn-cancel" onClick={() => setOpenDelete(null)}>CANCELAR</Button>
              <Button className="cs-btn-danger" onClick={() => handleDelete(openDelete)}>EXCLUIR DE FORMA</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

