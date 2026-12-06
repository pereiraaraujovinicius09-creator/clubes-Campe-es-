import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Trophy, Play, Plus, Trash2, Edit3, ArrowLeft, ChevronRight, LogOut, UserRound, X, Search, LoaderCircle, Globe2, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createCareer, money } from "@/lib/game/career";
import { CLUBS } from "@/lib/game/clubs";
import { initializeDataPackStorage, loadDataPack, dataPackClubCatalog, dataPackClubDirectory, dataPackCountryCatalog, dataPackSquad, getDataPackLogo } from "@/lib/game/datapack";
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

export function CareerSelect() {
  const { user, ready, signOut } = useAuth();
  const [accountBusy, setAccountBusy] = useState(false);
  const [slots, setSlots] = useState<ReturnType<typeof listSlots>>([]);
  const [openDelete, setOpenDelete] = useState<string | null>(null);
  const [openRename, setOpenRename] = useState<string | null>(null);
  const [renameName, setRenameName] = useState("");
  const [creating, setCreating] = useState(false);
  const [pickerLoading, setPickerLoading] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [managerName, setManagerName] = useState("");
  const [loadedSquadCount, setLoadedSquadCount] = useState(0);
  const [clubLogosLoading, setClubLogosLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [clubPreparing, setClubPreparing] = useState(false);
  const [preparedCareer, setPreparedCareer] = useState<ReturnType<typeof createCareer> | null>(null);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedDivision, setSelectedDivision] = useState("");
  const [selectedClubId, setSelectedClubId] = useState("");
  const [clubLogoUrls, setClubLogoUrls] = useState<Record<string, string>>({});
  const [dataPackVersion, setDataPackVersion] = useState(0);
  const [buxAccount, setBuxAccount] = useState<BuxAccount | null>(null);
  const [buxLoadError, setBuxLoadError] = useState(false);
  const [buxReload, setBuxReload] = useState(0);
  const isOwner = user?.app_metadata?.["role"] === "owner" || user?.app_metadata?.["is_owner"] === true;

  // A raiz carrega o DataPack em segundo plano. Se esta rota montar antes
  // da leitura do IndexedDB, atualizamos os catálogos quando os dados chegarem.
  useEffect(() => {
    const refreshDataPackCatalog = () => setDataPackVersion((version) => version + 1);
    window.addEventListener("ccw-datapack-ready", refreshDataPackCatalog);
    return () => window.removeEventListener("ccw-datapack-ready", refreshDataPackCatalog);
  }, []);

  const clubCatalog = useMemo(() => dataPackClubCatalog(), [dataPackVersion]);
  const dataPackClubIds = useMemo(() => new Set(clubCatalog.filter((club) => !CLUBS.some((base) => base.id === club.id)).map((club) => club.id)), [clubCatalog]);
  const clubDirectory = useMemo(() => dataPackClubDirectory(), [dataPackVersion]);
  const countryCatalog = useMemo(() => dataPackCountryCatalog(clubDirectory), [clubDirectory, dataPackVersion]);
  const countryNames = useMemo(() => countryCatalog.map((entry) => entry.name), [countryCatalog]);
  const countryClubs = useMemo(() => clubDirectory.filter((entry) => entry.country === selectedCountry), [clubDirectory, selectedCountry]);
  const filteredCountryClubs = useMemo(() => countryClubs.filter((entry) => {
    const q = pickerSearch.trim().toLocaleLowerCase("pt-BR");
    return !q || entry.club.name.toLocaleLowerCase("pt-BR").includes(q) || entry.club.short.toLocaleLowerCase("pt-BR").includes(q);
  }), [countryClubs, pickerSearch]);
  const divisionGroups = useMemo(() => {
    const groups = new Map<string, typeof filteredCountryClubs>();
    for (const entry of filteredCountryClubs) {
      const name = entry.division || "Outros clubes";
      const group = groups.get(name) ?? [];
      group.push(entry);
      groups.set(name, group);
    }
    return [...groups.entries()].sort(([a],[b]) => a === "Outros clubes" ? 1 : b === "Outros clubes" ? -1 : a.localeCompare(b,"pt-BR",{numeric:true}));
  }, [filteredCountryClubs]);
  useEffect(() => {
    let cancelled = false;
    const created: string[] = [];
    setClubLogoUrls({});
    if (!selectedCountry) { setClubLogosLoading(false); return; }
    setClubLogosLoading(true);
    const load = async () => {
      const entries = countryClubs;
      const found: Record<string, string> = {};
      let cursor = 0;
      const worker = async () => {
        while (!cancelled) {
          const index = cursor++;
          if (index >= entries.length) return;
          const entry = entries[index]!;
          const blob = await getDataPackLogo(entry.id);
          if (blob && !cancelled) {
            const url = URL.createObjectURL(blob);
            created.push(url);
            found[entry.id] = url;
          }
        }
      };
      await Promise.all(Array.from({ length: Math.min(8, entries.length) }, () => worker()));
      if (!cancelled) { setClubLogoUrls(found); setClubLogosLoading(false); }
    };
    void load().catch(() => { if (!cancelled) setClubLogosLoading(false); });
    return () => { cancelled = true; created.forEach((url) => URL.revokeObjectURL(url)); };
  }, [selectedCountry, countryClubs]);

  const openCreator = async () => {
    setCreating(true);
    setPickerLoading(true);
    setPickerSearch("");
    setSelectedCountry("");
    setSelectedDivision("");
    setSelectedClubId("");
    setPreparedCareer(null);
    setClubPreparing(false);
    setManagerName("");
    setLoadedSquadCount(0);
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    try {
      await initializeDataPackStorage();
      setDataPackVersion(v=>v+1);
      setLoadedSquadCount(Object.keys(loadDataPack()?.squads ?? {}).length);
    } catch(error) { console.warn("Falha ao carregar mundo:",error); } finally { setPickerLoading(false); }
  };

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

  const startCareer = async (manager: string, clubId: string) => {
    if (!isOwner && !dataPackClubIds.has(clubId) && !isClubAvailable(buxAccount?.unlocked ?? [], clubId)) {
      toast.error("Esse clube está bloqueado. Desbloqueie-o na Central Bux ou escolha uma das três opções gratuitas.");
      return;
    }
    setBusy(true);
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const base = preparedCareer && selectedClubId === clubId ? structuredClone(preparedCareer) : createCareer(manager, clubId);
      base.manager = manager;
      const welcome = base.news.find(item => item.id === "welcome");
      if (welcome) welcome.title = manager + " é o novo técnico do " + (clubCatalog.find(club => club.id === clubId)?.name ?? "clube") + "!";
      const c = base.seasonState ? base : initializeSeason(base);
      createSlot(manager, clubId, c, user?.id ?? null);
      // Vai direto para o jogo da carreira recém-criada.
      window.location.href = "/career";
    } catch (error) {
      console.error("Falha na criação da carreira:",error);
      setBusy(false);
      toast.error("Não foi possível criar a carreira. Verifique o armazenamento do navegador e tente novamente.");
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
            <Button className="cs-btn-new" onClick={openCreator}><Plus /> NOVA CARREIRA</Button>
          </div>
        </section>

        <section className="cs-slots">
          <h3 className="cs-section-title">CARREIRAS SALVAS</h3>
          {slots.length === 0 ? (
            <div className="cs-empty">
              <p>Nenhuma carreira salva ainda.</p>
              <Button className="cs-btn-empty" onClick={openCreator}><Plus /> Criar primeira carreira</Button>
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

      {/* Criador de carreira em tela inteira */}
      {creating && (
        <div className="cs-creator-screen">
          {pickerLoading ? (
            <div className="cs-creator-loading">
              <div className="cs-loading-mark"><Trophy size={38} /></div>
              <span className="cs-picker-kicker">CLUBE CAMPEÃO WORLD</span>
              <h2>PREPARANDO O MUNDO DO FUTEBOL</h2>
              <p>Carregando países, clubes e conferindo os elencos do DataPack…</p>
              <div className="cs-loading-track"><span /></div>
              <small>Organizando {clubCatalog.length.toLocaleString("pt-BR")} clubes · {loadedSquadCount.toLocaleString("pt-BR")} elencos encontrados</small>
            </div>
          ) : (
            <>
              <header className="cs-creator-topbar">
                <div className="cs-creator-brand"><Trophy size={25} /><div><b>NOVA CARREIRA</b><small>ESCOLHA SEU CLUBE E COMECE A JORNADA</small></div></div>
                <Button type="button" variant="ghost" className="cs-creator-exit" onClick={() => setCreating(false)}><X size={19} /> FECHAR</Button>
              </header>
              <div className="cs-creator-content">
                <section className="cs-creator-countries">
                  <div className="cs-creator-section-head"><span>01</span><div><h2>ESCOLHA O PAÍS</h2><p>Onde sua história vai começar?</p></div></div>
                  <div className="cs-creator-country-list">
                    {!loadDataPack() && <p className="g-mini">Modo demonstração: clubes brasileiros disponíveis sem importar arquivos. Elencos podem ser simulados. Importe um DataPack para ampliar o mundo.</p>}
                    {!countryCatalog.length && <div role="alert"><p>Nenhum país disponível. Verifique o DataPack ou tente novamente.</p><Button onClick={()=>window.location.reload()}>Tentar novamente</Button></div>}
                    {countryCatalog.map(({ name: country, code }) => {
                      const count = clubDirectory.filter((entry) => entry.country === country).length;
                      const flag = code ? String.fromCodePoint(...[...code].map((letter) => 127397 + letter.charCodeAt(0))) : country === "Brasil" ? "🇧🇷" : "🌍";
                      return <button type="button" key={country} className={`cs-creator-country ${selectedCountry === country ? "is-active" : ""}`} onClick={() => { setSelectedCountry(country); setSelectedDivision(""); setSelectedClubId(""); setPickerSearch(""); }}>
                        <span>{flag}</span><b>{country}</b><small>{count} clubes</small>{selectedCountry === country && <Check size={17} />}
                      </button>;
                    })}
                  </div>
                </section>
                <section className="cs-creator-clubs">
                  <div className="cs-creator-section-head"><span>02</span><div><h2>{selectedCountry ? `CLUBES · ${selectedCountry.toLocaleUpperCase("pt-BR")}` : "ESCOLHA SEU TIME"}</h2><p>{selectedCountry ? "Deslize pela lista ou pesquise o clube." : "Selecione um país para visualizar os clubes disponíveis."}</p></div></div>
                  {selectedCountry ? (
                    <>
                      <div className="cs-creator-search"><Search size={19} /><Input value={pickerSearch} onChange={(e) => setPickerSearch(e.target.value)} placeholder="Buscar clube pelo nome..." className="cs-creator-search-input" /></div>
                      {clubLogosLoading && <div className="cs-creator-logo-status"><LoaderCircle size={15} className="cs-spin" /> Carregando escudos dos clubes…</div>}
                      <div className="cs-creator-club-list">
                        {divisionGroups.map(([division, entries]) => <section key={division} style={{width:"100%", minWidth:0}}><h3 style={{padding:"12px 8px",fontSize:"14px",fontWeight:700}}>{division} · {entries.length} clubes</h3><div style={{display:"grid",gap:8}}>{entries.map(({ club }) => {
                          const free = FREE_CLUBS.includes(club.id);
                          const fromDataPack = dataPackClubIds.has(club.id);
                          const unlocked = isOwner || fromDataPack || isClubAvailable(buxAccount?.unlocked ?? [], club.id);
                          const price = buxItem(clubUnlockId(club.id))?.amount;
                          return <button type="button" key={club.id} disabled={!unlocked} className={`cs-creator-club ${selectedClubId === club.id ? "is-active" : ""} ${!unlocked ? "is-locked" : ""}`} onClick={() => {
                              setSelectedClubId(club.id);
                              setPreparedCareer(null);
                              setClubPreparing(true);
                              window.requestAnimationFrame(() => {
                                window.setTimeout(() => {
                                  try {
                                    const prepared = initializeSeason(createCareer(managerName.trim() || "Técnico", club.id));
                                    setPreparedCareer(prepared);
                                  } catch (error) {
                                    console.error("Falha ao preparar clube:", error);
                                    toast.error("Não foi possível preparar esse clube. Tente outro.");
                                    setSelectedClubId("");
                                  } finally {
                                    setClubPreparing(false);
                                  }
                                }, 40);
                              });
                            }}>
                            {clubLogoUrls[club.id] ? <img src={clubLogoUrls[club.id]} alt="" /> : <span className="cs-creator-club-fallback" style={{ background: club.color, color: club.color2 }}>{club.short.slice(0,3)}</span>}
                            <span className="cs-creator-club-copy"><b>{club.name}</b><small>{fromDataPack ? "DATAPACK" : free ? "GRÁTIS" : unlocked ? "DESBLOQUEADO" : `${price ?? "—"} Bux`}</small></span>
                            {selectedClubId === club.id && <Check className="cs-creator-selected-check" size={19} />}
                          </button>;
                        })}</div></section>)}
                        {filteredCountryClubs.length === 0 && <div className="cs-creator-empty">{countryClubs.length ? "Nenhum clube encontrado com essa busca." : "Ainda não há clubes vinculados a este país no DataPack."}</div>}
                      </div>
                    </>
                  ) : <div className="cs-creator-placeholder"><Globe2 size={42} /><b>O mundo está esperando</b><span>Escolha um país ao lado para ver seus clubes.</span></div>}
                </section>
                <aside className="cs-creator-summary">
                  <div className="cs-creator-section-head"><span>03</span><div><h2>SEU CONTRATO</h2><p>Defina o nome do técnico.</p></div></div>
                  <label className="cs-field-label" htmlFor="career-manager-name">NOME DO TÉCNICO</label>
                  <Input id="career-manager-name" value={managerName} onChange={(e) => setManagerName(e.target.value)} placeholder="Ex.: Rafael Costa" maxLength={28} className="cs-input" />
                  <div className="cs-creator-picked"><small>CLUBE ESCOLHIDO</small><b>{clubCatalog.find((club) => club.id === selectedClubId)?.name ?? "Nenhum clube selecionado"}</b><span>{selectedCountry || "Selecione um país"}</span></div>
                  <p className="cs-form-hint">{isOwner ? "Conta do proprietário · Bucks infinitos." : user ? buxLoadError ? "Não foi possível carregar seus Bucks. Os três clubes gratuitos continuam disponíveis." : buxAccount ? `Saldo: ${buxAccount.balance.toLocaleString("pt-BR")} Bux.` : "Carregando sua carteira Bux…" : "A carreira fica salva neste navegador. Entre na conta para usar a carteira Bux."}</p>
                  <Button className="cs-creator-start" disabled={busy || clubPreparing || !selectedClubId || !managerName.trim()} onClick={() => void startCareer(managerName.trim(), selectedClubId)}>{busy ? <><LoaderCircle className="cs-spin" size={18} /> PREPARANDO CARREIRA…</> : <>COMEÇAR CARREIRA <ChevronRight size={19} /></>}</Button>
                  <Button type="button" variant="outline" className="cs-creator-cancel" onClick={() => setCreating(false)}>VOLTAR</Button>
                </aside>
              </div>
            </>
          )}
        </div>
      )}

      {creating && clubPreparing && (
        <div className="cs-creator-loading cs-creator-loading-full" role="status" aria-live="polite">
          <div className="cs-loading-mark"><Trophy size={42} /></div>
          <span className="cs-picker-kicker">CLUBE CAMPEÃO WORLD</span>
          <h2>PREPARANDO SEU CLUBE</h2>
          <p>Carregando o elenco, organizando a temporada e otimizando os dados do time escolhido…</p>
          <div className="cs-loading-track"><span /></div>
          <small>{clubCatalog.find(club => club.id === selectedClubId)?.name ?? "Clube selecionado"}</small>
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

