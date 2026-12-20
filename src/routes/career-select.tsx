import {initializeProfession} from "@/lib/game/professional-career";
import {StudioCreator} from "@/components/aether/studio-creator";
import {CloudCareers} from "@/components/game/cloud-careers";
import {StudioLibrary} from "@/components/aether/studio-library";
import "@/components/ui/future-console.css";
import "@/components/ui/console-layout.css";
import "@/components/ui/aether-departments.css";
import {AetherMark} from "@/components/ui/aether-brand";
import { createFileRoute,useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState, useRef } from "react";
import { motion } from "motion/react";
import { ProgressLoading } from "@/components/ui/progress-loading";
import { Shield } from "lucide-react";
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
import { createSlotDurable, deleteSlotDurable, getSlotDurable, listSlots, migrateLegacySave, migrateLegacySlots, setActiveSlot } from "@/lib/game/career-slots";
import { saveSlotCareer } from "@/lib/game/career-slot-storage";
import { initializeSeason } from "@/lib/game/seasons";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/career-select")({
  validateSearch:(s:Record<string,unknown>):{newCareer?:boolean} =>
    s["newCareer"]===true||s["newCareer"]==="true"?{newCareer:true}:{},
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
  const navigate=useNavigate();
  const { user, ready, signOut } = useAuth();
  const [accountBusy, setAccountBusy] = useState(false);
  const [slots, setSlots] = useState<ReturnType<typeof listSlots>>([]);
  const [cloudUser, setCloudUser] = useState<string | null>(null);
  const [openDelete, setOpenDelete] = useState<string | null>(null);
  const [openRename, setOpenRename] = useState<string | null>(null);
  const [renameName, setRenameName] = useState("");
  const [creating, setCreating] = useState(false);
  const [step,setStep]=useState(0);
  const [creationProgress,setCreationProgress]=useState(0);
  const [creationStage,setCreationStage]=useState("Preparando dados do clube");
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
  const filteredCountryClubs = useMemo(() => {
    const plain=(value:string)=>value.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLocaleLowerCase("pt-BR");
    const q = plain(pickerSearch);
    return countryClubs.filter(entry=>!q || plain(entry.club.name).includes(q) || plain(entry.club.short).includes(q));
  }, [countryClubs, pickerSearch]);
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
    } catch(error) { console.warn("Falha ao carregar mundo:",error); setCreating(false); toast.error("Não foi possível carregar a base oficial. Tente novamente."); } finally { setPickerLoading(false); }
  };

  // Consume the launcher intent once. Closing the creator must return to the library.
  const {newCareer}=Route.useSearch();
  const started=useRef(false);
  useEffect(()=>{
    if(!ready||!newCareer||started.current)return;
    started.current=true;
    void openCreator();
  },[ready,newCareer]);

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
    if (!loadDataPack()) { toast.error("A base oficial ainda não está disponível."); return; }
    if (!isOwner && !dataPackClubIds.has(clubId) && !isClubAvailable(buxAccount?.unlocked ?? [], clubId)) {
      toast.error("Esse clube está bloqueado. Desbloqueie-o na Central Bux ou escolha uma das três opções gratuitas.");
      return;
    }
    setBusy(true);setCreationProgress(0);setCreationStage("Preparando dados do clube");
    try {
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const base = preparedCareer && selectedClubId === clubId ? structuredClone(preparedCareer) : createCareer(manager, clubId);
      setCreationProgress(25);setCreationStage("Configurando treinador");
      base.manager = manager;
      const welcome = base.news.find(item => item.id === "welcome");
      if (welcome) welcome.title = manager + " é o novo técnico do " + (clubCatalog.find(club => club.id === clubId)?.name ?? "clube") + "!";
      base.managerProfile={...profile};base.financeMode=financeMode;initializeProfession(base);
      if(profile.style!=="equilibrado")base.teamTactics={...DEFAULT_TACTICS,mentality:profile.style==="ofensivo"?"ofensiva":"defensiva"};
      setCreationProgress(50);setCreationStage("Organizando calendário");
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      let c = base.seasonState ? base : initializeSeason(base);
      if(financeMode==="sandbox"&&capital>0){const result=injectClubCapital(c,capital);if(result.error)throw Error(result.error);c=result.career;}
      setCreationProgress(75);setCreationStage("Salvando a carreira");
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      const slot=await createSlotDurable(manager, clubId, c, user?.id ?? null);
      await saveSlotCareer(slot,user?.id??null,c);
      setCreationProgress(100);setCreationStage("Carreira criada");
      // Vai direto para o jogo da carreira recém-criada.
      await navigate({to:"/career",replace:true});
    } catch (error) {
      console.error("Falha na criação da carreira:",error);
      setBusy(false);
      toast.error("Não foi possível criar a carreira. Verifique o espaço de armazenamento do aparelho e tente novamente.");
    }
  };

  useEffect(()=>{const back=(e:Event)=>{if(busy){e.preventDefault();return;}if(openDelete||openRename){e.preventDefault();setOpenDelete(null);setOpenRename(null);}else if(creating){e.preventDefault();if(step>0)setStep(v=>v-1);else setCreating(false);}};window.addEventListener("ccw-android-back",back);return()=>window.removeEventListener("ccw-android-back",back);},[busy,openDelete,openRename,creating,step]);
  const handleDelete = async (id: string) => {
    try{await deleteSlotDurable(id, user?.id ?? null);}catch{toast.error("Não foi possível excluir a carreira.");return;}
    setOpenDelete(null);
    refresh();
    toast.success("Carreira excluída.");
  };

  const handleRename = async (id: string) => {
    if (!renameName.trim()) {toast.error("Informe um nome válido para a carreira.");return;}
    try{const c=await getSlotDurable(id,user?.id??null);if(!c)throw Error("Carreira indisponível");await saveSlotCareer(id,user?.id??null,{...c,manager:renameName.trim()});}catch{toast.error("Não foi possível renomear a carreira.");return;}
    setOpenRename(null);
    setRenameName("");
    refresh();
    toast.success("Carreira renomeada.");
  };

  if (busy) return <ProgressLoading club={clubCatalog.find(c=>c.id===selectedClubId)} title="Criando sua carreira" description="Preparando seu primeiro dia no clube." stage={creationStage} progress={creationProgress}/>;
  return (
    <div className="cc95-library cc86-library reboot-library cc-mobile-library cc-fc-library aether-library" data-aether="library">
      {user && cloudUser===user.id && <CloudCareers key={user.id} user={user.id}
        close={()=>setCloudUser(null)} onRestored={(id,copy)=>{
          setActiveSlot(id,user.id);
          setCloudUser(null);
          refresh();
          toast.success(copy?"Cópia aberta. A carreira local foi preservada.":"Carreira restaurada neste aparelho.");
          void navigate({to:"/career"});
        }}/>}
      <StudioLibrary key={user?.id??"guest"} onCloud={()=>setCloudUser(user?.id??null)} connected={!!user} slots={slots.map(s=>({id:s.id,clubName:s.clubName,manager:s.manager,season:s.season,division:s.division,cash:money(s.balance),open:()=>{setActiveSlot(s.id,user?.id??null);void navigate({to:"/career"});},rename:()=>{setOpenRename(s.id);setRenameName(s.name);},remove:()=>setOpenDelete(s.id)}))} onBack={()=>navigate({to:"/",replace:true})} onCreate={()=>void openCreator()}/>
      {creating&&<StudioCreator step={step} loading={pickerLoading} busy={busy} profile={profile} managerName={managerName} onName={setManagerName} onProfile={patch=>setProfile(p=>({...p,...patch}))} countries={countryCatalog.map(x=>({name:x.name,code:x.code}))} country={selectedCountry} onCountry={name=>{setSelectedCountry(name);setSelectedClubId("");setSelectedDivision("");setPickerSearch("");}} query={pickerSearch} onQuery={setPickerSearch} logosLoading={clubLogosLoading} divisions={divisionGroups.map(([name,entries])=>({name,clubs:entries.map(({club})=>{const unlocked=isOwner||dataPackClubIds.has(club.id)||isClubAvailable(buxAccount?.unlocked??[],club.id);return {id:club.id,name:club.name,short:club.short,color:club.color,color2:club.color2,logo:clubLogoUrls[club.id],rating:club.rating,unlocked,lockLabel:(buxItem(clubUnlockId(club.id))?.amount??"—")+" Bux"};})}))} selectedClub={selectedClubId} onClub={(id,division)=>{setSelectedClubId(id);setSelectedDivision(division);setPreparedCareer(null);}} summary={(()=>{const c=clubCatalog.find(x=>x.id===selectedClubId);return c?{name:c.name,division:selectedDivision,country:selectedCountry,cash:money(c.budget),debt:money(c.debt),stadium:c.stadium}:undefined})()} financeMode={financeMode} onFinanceMode={mode=>{setFinanceMode(mode);if(mode==="realistic")setCapital(0);}} capital={capital} onCapital={setCapital} onStep={setStep} onClose={()=>setCreating(false)} onStart={()=>void startCareer(managerName.trim(),selectedClubId)} disabled={pickerLoading||busy||(step===0&&(!managerName.trim()||!profile.nationality.trim()||!Number.isFinite(profile.age)||profile.age<18||profile.age>80))||(step>0&&!selectedClubId)}/>}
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
            <p className="cs-panel-sub">{user?"Você vai remover esta carreira do aparelho. Se existir uma cópia na nuvem, ela será mantida.":"Você vai apagar a carreira local, incluindo o elenco, as finanças e o histórico. Esta ação não pode ser desfeita."}</p>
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

