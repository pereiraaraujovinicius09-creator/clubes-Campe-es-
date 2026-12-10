import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { ManagerAvatar } from "@/components/game/manager-avatar";
import { DEFAULT_MANAGER,MANAGER_SKINS,MANAGER_HAIR,MANAGER_OUTFITS,type ManagerProfile } from "@/lib/game/manager-profile";
import { DEFAULT_TACTICS } from "@/lib/game/tactics";
import { injectClubCapital } from "@/lib/game/finance";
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
  const [step,setStep]=useState(0);
  const [profile,setProfile]=useState<ManagerProfile>({...DEFAULT_MANAGER});
  const [financeMode,setFinanceMode]=useState<"realistic"|"sandbox">("realistic");
  const [capital,setCapital]=useState(0);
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
    setCreating(true);setStep(0);setProfile({...DEFAULT_MANAGER});setFinanceMode("realistic");setCapital(0);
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
      base.managerProfile={...profile};base.financeMode=financeMode;
      if(profile.style!=="equilibrado")base.teamTactics={...DEFAULT_TACTICS,mentality:profile.style==="ofensivo"?"ofensiva":"defensiva"};
      let c = base.seasonState ? base : initializeSeason(base);
      if(financeMode==="sandbox"&&capital>0){const result=injectClubCapital(c,capital);if(result.error)throw Error(result.error);c=result.career;}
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

      {creating&&<div className="new-career-studio">
       <header className="ncs-head"><Trophy size={25}/><b>CRIAR CARREIRA</b><nav>{["TREINADOR","CLUBE","CONTRATO"].map((name,i)=><button key={name} disabled={i>step} aria-current={i===step?"step":undefined} onClick={()=>setStep(i)}><span>{i+1}</span>{name}</button>)}</nav><button className="ncs-close" onClick={()=>setCreating(false)} aria-label="Fechar"><X size={20}/></button></header>
       {pickerLoading?<div className="ncs-loading"><Trophy size={42}/><h2>PREPARANDO O MUNDO</h2><p>Carregando clubes e elencos do DataPack...</p><div className="cs-loading-track"><span/></div></div>:<motion.div key={step} initial={{opacity:0,x:8}} animate={{opacity:1,x:0}} transition={{duration:.18}} className="ncs-body">
       {step===0&&<div className="ncs-profile"><aside className="ncs-preview"><span>SEU TREINADOR</span><ManagerAvatar profile={profile}/><h2>{managerName.trim()||"Novo técnico"}</h2><small>{profile.nationality} · {profile.age} anos</small></aside><section className="ncs-custom">
       <h2>IDENTIDADE DO TREINADOR</h2><div className="ncs-inputs"><label>Nome<Input maxLength={28} value={managerName} onChange={e=>setManagerName(e.target.value)} placeholder="Nome do técnico"/></label><label>Idade<Input type="number" min={18} max={80} value={profile.age} onChange={e=>setProfile(p=>({...p,age:Number(e.target.value)}))}/></label><label>Nacionalidade<Input maxLength={40} value={profile.nationality} onChange={e=>setProfile(p=>({...p,nationality:e.target.value}))}/></label><label>Estilo<select value={profile.style} onChange={e=>setProfile(p=>({...p,style:e.target.value as ManagerProfile["style"]}))}><option value="equilibrado">Equilibrado</option><option value="ofensivo">Ofensivo</option><option value="defensivo">Defensivo</option></select></label></div>
       <div className="ncs-custom-grid"><div><b>Tom de pele</b><div className="ncs-swatches">{MANAGER_SKINS.map((v,i)=><button key={v} aria-label={"Tom de pele "+(i+1)} aria-pressed={profile.skin===i} style={{background:v}} onClick={()=>setProfile(p=>({...p,skin:i}))}/>)}</div></div><div><b>Cor do cabelo</b><div className="ncs-swatches">{MANAGER_HAIR.map((v,i)=><button key={v} aria-label={"Cor de cabelo "+(i+1)} aria-pressed={profile.hairColor===i} style={{background:v}} onClick={()=>setProfile(p=>({...p,hairColor:i}))}/>)}</div></div><div><b>Cabelo</b><div className="ncs-options">{["Raspado","Curto","Penteado","Cacheado","Degradê"].map((v,i)=><button key={v} aria-pressed={profile.hair===i} onClick={()=>setProfile(p=>({...p,hair:i}))}>{v}</button>)}</div></div><div><b>Barba</b><div className="ncs-options">{["Sem barba","Bigode","Completa"].map((v,i)=><button key={v} aria-pressed={profile.beard===i} onClick={()=>setProfile(p=>({...p,beard:i}))}>{v}</button>)}</div></div><div><b>Roupa</b><div className="ncs-swatches">{MANAGER_OUTFITS.map((v,i)=><button key={v} aria-label={["Terno","Camiseta branca","Agasalho azul","Agasalho vermelho"][i]} aria-pressed={profile.outfit===i} style={{background:v}} onClick={()=>setProfile(p=>({...p,outfit:i}))}/>)}</div></div></div></section></div>}
       {step===1&&<div className="ncs-clubs"><aside><h2>PAÍSES</h2>{countryCatalog.map(({name,code})=><button className="ncs-country" aria-pressed={selectedCountry===name} key={name} onClick={()=>{setSelectedCountry(name);setSelectedClubId("");setSelectedDivision("");setPickerSearch("");}}><span>{code?String.fromCodePoint(...[...code].map(x=>127397+x.charCodeAt(0))):"🌍"}</span>{name}</button>)}</aside><section><h2>{selectedCountry||"ESCOLHA UM PAÍS"}</h2><Input value={pickerSearch} onChange={e=>setPickerSearch(e.target.value)} placeholder="Buscar clube"/>{clubLogosLoading&&<small>Carregando escudos…</small>}{divisionGroups.map(([division,entries])=><div className="ncs-division" key={division}><h3>{division}</h3><div>{entries.map(({club})=>{const unlocked=isOwner||dataPackClubIds.has(club.id)||isClubAvailable(buxAccount?.unlocked??[],club.id);return <button key={club.id} disabled={!unlocked} aria-pressed={selectedClubId===club.id} onClick={()=>{setSelectedClubId(club.id);setSelectedDivision(division);setPreparedCareer(null);}}>{clubLogoUrls[club.id]?<img src={clubLogoUrls[club.id]} alt=""/>:<span className="ncs-crest" style={{background:club.color,color:club.color2}}>{club.short}</span>}<b>{club.name}</b><small>{unlocked?"GER "+club.rating:(buxItem(clubUnlockId(club.id))?.amount??"—")+" Bux"}</small></button>;})}</div></div>)}</section><aside className="ncs-club-summary"><h2>SEU CLUBE</h2>{selectedClubId?(()=>{const club=clubCatalog.find(x=>x.id===selectedClubId);return club?<><h3>{club.name}</h3><p>{selectedCountry} · {selectedDivision}</p><label>Orçamento inicial<b>{money(club.budget)}</b></label><label>Dívida estimada<b>{money(club.debt)}</b></label><label>Estádio<b>{club.stadium}</b></label></>:null})():<p>Escolha o clube para continuar.</p>}<small>Clubes bloqueados podem ser desbloqueados pela Central Bux.</small></aside></div>}
       {step===2&&<div className="ncs-contract"><aside className="ncs-preview"><ManagerAvatar profile={profile}/><h2>{managerName}</h2><small>{clubCatalog.find(x=>x.id===selectedClubId)?.name}</small></aside><section><h2>REGRAS DA SUA CARREIRA</h2><div className="ncs-mode"><button aria-pressed={financeMode==="realistic"} onClick={()=>{setFinanceMode("realistic");setCapital(0);}}><b>REALISTA</b><small>Orçamento limitado, credores rigorosos e reserva de caixa.</small></button><button aria-pressed={financeMode==="sandbox"} onClick={()=>setFinanceMode("sandbox")}><b>LIVRE</b><small>Permite aportes de dinheiro fictício no clube.</small></button></div>{financeMode==="sandbox"&&<div className="ncs-capital"><b>APORTE INICIAL · DINHEIRO DO JOGO</b><div className="ncs-options">{[0,10e6,50e6,100e6,500e6].map(v=><button key={v} aria-pressed={capital===v} onClick={()=>setCapital(v)}>{v?money(v):"Sem aporte"}</button>)}</div><p>Não envolve dinheiro real, Bux ou compras.</p></div>}<div className="ncs-contract-summary"><b>Contrato de treinador</b><span>{managerName} · {profile.nationality}</span><span>{clubCatalog.find(x=>x.id===selectedClubId)?.name} · {selectedDivision}</span><span>Estilo: {profile.style} · Modo {financeMode==="realistic"?"realista":"livre"}</span></div></section></div>}
       </motion.div>}
       <footer className="ncs-footer"><button disabled={busy} onClick={()=>step===0?setCreating(false):setStep(x=>x-1)}><ArrowLeft size={16}/> VOLTAR</button><span>ETAPA {step+1} DE 3</span><button className="ws-gold-action" disabled={pickerLoading||busy||(step===0&&(!managerName.trim()||!profile.nationality.trim()||!Number.isFinite(profile.age)||profile.age<18||profile.age>80))||(step>0&&!selectedClubId)} onClick={()=>step<2?setStep(x=>x+1):void startCareer(managerName.trim(),selectedClubId)}>{busy?"CRIANDO CARREIRA…":step===2?"ASSINAR E INICIAR":"CONTINUAR"}<ChevronRight size={18}/></button></footer>
       </div>}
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

