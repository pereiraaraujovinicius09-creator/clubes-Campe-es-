import { useState } from "react";
import { Coins, HeartPulse, Target, Zap, Package, ShieldCheck } from "lucide-react";
import { BUX_DAILY_CAP, BUX_GOALS, BUX_NOTICE, activeBuffs, buxItem, effectLines, goalProgress, type BuxAccount, type BuxItem } from "@/lib/game/bux";
import type { CareerV2 } from "@/lib/game/career";
import "./bux-office.css";

const fmt = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("pt-BR", { timeZone: "UTC" });
const BUFFS = ["energy_basic", "energy_pro", "medical_basic", "medical_pro"].map((id) => buxItem(id)).filter((x): x is BuxItem => !!x);
type Props = { career: CareerV2; day: string; account: BuxAccount | null; guest: boolean; loadError: boolean; busy: string | null; onBuy: (item: BuxItem) => void; onClaim: (goalId: string) => void; onRetry: () => void; onUseBoost: () => void; onUseMedicalKit: () => void };
type View = "items" | "shop" | "goals";

export function BuxShopView({ career, day, account, guest, loadError, busy, onBuy, onClaim, onRetry, onUseBoost, onUseMedicalKit }: Props) {
 const [view,setView]=useState<View>("items");
 const active=activeBuffs(career.buxBuffs??[],career.date);
 const boosts=career.consumables?.boost??2, kits=career.consumables?.medicalKit??2;
 const injured=(career.squad??[]).filter(p=>p.injured).length;
 const average=Math.round((career.squad??[]).reduce((n,p)=>n+(p.energy??100),0)/Math.max(1,career.squad?.length??0));
 const available=!guest&&!!account&&!loadError;
 const tabs=[["items",Package,"Meus itens"],["shop",Zap,"Melhorias"],["goals",Target,"Metas diárias"]] as const;
 const status=guest?"Entre na sua conta para guardar e usar Bux.":loadError?"Não foi possível carregar o seu saldo.":!account?"Carregando carteira…":null;
 return <section className="bx-office nx-bux-office ae-bux" data-aether-department="bux">
  <header className="bx-heading"><div><Coins size={20}/><div className="nx-bux-title"><small>Dinheiro do jogo · Fictício</small><h2>Central Bux</h2></div></div><div className="nx-bux-balance"><small>SALDO DISPONÍVEL</small><strong>{account&&!guest&&!loadError?"Saldo: "+(account.balance>=9999999999?"∞":account.balance.toLocaleString("pt-BR"))+" Bux":"Saldo: —"}</strong></div>{loadError&&<button className="bx-secondary" onClick={onRetry}>TENTAR DE NOVO</button>}</header>
  <nav className="bx-tabs" aria-label="Seções Bux" role="tablist">{tabs.map(([id,Icon,label])=><button type="button" key={id} role="tab" aria-selected={view===id} aria-controls={"bx-"+id} onClick={()=>setView(id)}><Icon size={16}/>{label}</button>)}</nav>
  <div className="nx-bux-overview"><div><small>BOOSTS</small><b>{boosts}</b></div><div><small>KITS MÉDICOS</small><b>{kits}</b></div><div><small>MELHORIAS ATIVAS</small><b>{active.length}</b></div><div><small>METAS · BUX HOJE</small><b>{available&&account?`${account.earnedToday}/${BUX_DAILY_CAP}`:"—"}</b></div></div><div className="bx-workspace">
   <section id="bx-items" role="tabpanel" aria-label="Meus itens" className="bx-items" hidden={view!=="items"}>
    <article className="bx-item bx-energy"><header><span className="bx-symbol"><Zap size={28}/></span><div><h3>Boost de energia</h3><small>ITEM CONSUMÍVEL</small></div><strong className="bx-stock">{boosts}<small>disponíveis</small></strong></header><div className="bx-item-body"><p>Recupera a energia de todo o elenco para 100%.</p><div className="bx-stat"><span>Energia média do elenco</span><b>{career.squad?.length?average+"%":"—"}</b></div><div className="bx-track"><i style={{width:average+"%"}}/></div></div><footer><button className="bx-action" disabled={boosts<=0||busy!==null} onClick={onUseBoost}><Zap size={16}/> USAR BOOST</button><small>{boosts<=0?"Estoque esgotado":"Consome 1 unidade"}</small></footer></article>
    <article className="bx-item bx-medical"><header><span className="bx-symbol"><HeartPulse size={28}/></span><div><h3>Kit Médico</h3><small>ITEM CONSUMÍVEL</small></div><strong className="bx-stock">{kits}<small>disponíveis</small></strong></header><div className="bx-item-body"><p>Recupera todos os jogadores lesionados.</p><div className="bx-stat"><span>Atletas lesionados</span><b>{injured}</b></div><small>{injured?"Elenco com atletas em recuperação.":"Nenhum atleta lesionado."}</small></div><footer><button className="bx-action" disabled={kits<=0||injured===0||busy!==null} onClick={onUseMedicalKit}><HeartPulse size={16}/> USAR KIT</button><small>{kits<=0?"Estoque esgotado":injured?"Consome 1 unidade":"Disponível quando houver lesões"}</small></footer></article>
   </section>
   <section id="bx-shop" role="tabpanel" aria-label="Melhorias" className="bx-catalog" hidden={view!=="shop"}>
    {available&&account?<ul className="bx-list">{BUFFS.map(item=>{const on=active.find(b=>b.itemId===item.id);return <li key={item.id}><span className="bx-mini-icon">{item.kind==="energy_buff"?<Zap size={21}/>:<HeartPulse size={21}/>}</span><div className="bx-description"><b>{item.name}</b><small>{effectLines(item).join(" · ")} · {item.durationDays} dias</small>{on&&<small>ativo até {fmt(on.until)}</small>}</div><div className="bx-purchase"><strong>{item.amount} Bux</strong><button className="bx-action" disabled={busy!==null||account.balance<item.amount} onClick={()=>onBuy(item)}>{busy===item.id?"COMPRANDO…":on?"ESTENDER":"COMPRAR"}</button></div></li>})}</ul>:<div className="bx-empty"><ShieldCheck size={30}/><b>Carteira Bux</b><p>{status}</p></div>}
   </section>
   <section id="bx-goals" role="tabpanel" aria-label="Metas diárias" className="bx-catalog" hidden={view!=="goals"}>
    {available&&account?<><header className="bx-goal-head"><b>Recompensas de hoje</b><strong>{account.earnedToday}/{BUX_DAILY_CAP} Bux</strong></header><ul className="bx-list">{BUX_GOALS.map(goal=>{const p=goalProgress(goal,career.buxDaily,day),claimed=account.claimedToday.includes(goal.id),capped=account.earnedToday+goal.amount>BUX_DAILY_CAP;const label=claimed?"RESGATADO":!p.done?"EM ANDAMENTO":capped?"LIMITE DIÁRIO":`RESGATAR +${goal.amount}`;return <li key={goal.id}><span className="bx-mini-icon"><Target size={21}/></span><div className="bx-description"><b>{goal.name}</b><small>{p.value}/{p.target} · +{goal.amount} Bux</small><div className="bx-track"><i style={{width:Math.min(100,100*p.value/Math.max(1,p.target))+"%"}}/></div></div><button className="bx-action" disabled={claimed||!p.done||capped||busy!==null} onClick={()=>onClaim(goal.id)}>{busy===goal.id?"RESGATANDO…":label}</button></li>})}</ul><small className="bx-goal-note">Renova à meia-noite (Brasília) · até {BUX_DAILY_CAP} Bux por dia.</small></>:<div className="bx-empty"><Target size={30}/><b>Metas do dia</b><p>{status}</p></div>}
   </section>
  </div>
  <footer className="bx-note">{status&&view==="items"?status+" · ":""}{BUX_NOTICE}</footer>
 </section>;
}
