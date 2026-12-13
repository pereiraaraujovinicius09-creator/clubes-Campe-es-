import {internationalWindowError} from "./registration-calendar";
import {agencyFee} from "./sport-operations";
import {transferPreferenceError} from "./professional-preferences";
import {ensureTraits} from "./player-traits";
import {leaderDeparture} from "./dressing-room";
import {conditionAt,moveWorldCondition} from "./world-condition";
import {registrationError,scheduleTransferPayments,tickTransferPayments} from "./financial-compliance";
import {buyerUtility,sellerPremium} from "./manager-systems";
import { CLUBS } from './clubs';
import { dataPackClubCatalog } from './datapack';
import { addDays, aiSquad, money, seeded, squadFromApi, type CareerV2, type Player } from './career';
import { book, budgetError, trackTransferCash } from './finance';
import {careerClub} from './seasons';
import {clubStrategy,transferPreference} from './world-coaches';
import {worldState,settleAiClub,worldTickClubs,worldTransferWindow,worldEvent,reviewOwnership} from './world-life';
import {isRetired,retireRoster} from './world-retirement';
import {repairPlayerValue} from "./player-economy";

export type WorldClub = { id: string; apiId: number; name: string; country: string | null; fetchedAt: string | null };
export type DealTerms = { agency?:boolean; kind: 'buy' | 'loan'; fee: number; wage: number; months: number; signingBonus?: number; performanceBonus?: number; installments?:number };
export type Negotiation = DealTerms & { playerSnapshot?: Player; id: string; playerId: string; fromClub: string; created: string; expires: string; status: 'pending' | 'counter' | 'accepted' | 'rejected' | 'completed' };
export type Loan = { playerId: string; owner: string; borrower: string; until: string; originalWage: number; originalContract?: string | undefined };
export type TransferRecord = { id: string; date: string; player: string; playerId: string; from: string; to: string; kind: 'buy' | 'loan' | 'return' | 'renew' | 'release'; fee: number; wage: number; until?: string | undefined; ai: boolean };

export const marketClubName = (c: CareerV2, id: string) => id === 'livre' ? 'Sem clube' : [dataPackClubCatalog().find(x=>x.id===id),c.seasonState?.clubs.find(x=>x.id===id),c.worldClubs?.find(x=>x.id===id)].find(x=>x&&x.name&&!/^\d+$/.test(x.name))?.name??(/^[0-9]+$/.test(id)?"Clube não identificado":id);
export const playerIdentity = (p: Player) => p.apiId ? `api:${p.apiId}` : p.id.includes('-api-') ? `api:${p.id.split('-api-')[1]}` : p.id;
const same = (a: Player, b: Player) => playerIdentity(a) === playerIdentity(b);
export const clubSquad = (c: CareerV2, id: string): Player[] => id === c.clubId ? c.squad : c.otherSquads?.[id] ?? (id!=='livre'&&(dataPackClubCatalog().some(x => x.id === id)||c.seasonState?.clubs.some(x=>x.id===id)) ? aiSquad(c, id) : []);
function putSquad(c: CareerV2, id: string, squad: Player[]) {
  if (id === c.clubId) c.squad = squad; else { c.otherSquads ??= {}; c.otherSquads[id] = squad; }
}
function budget(c: CareerV2, id: string) {
  if (id === c.clubId) return c.balance;
  c.aiBalances ??= {};
  return c.aiBalances[id] ??= dataPackClubCatalog().find(x => x.id === id)?.budget ?? 100_000_000; // game budget, never an official club valuation
}
function cash(c: CareerV2, id: string, amount: number) {
  if (id === 'livre') return;
  if (id === c.clubId) {
    book(c, amount >= 0 ? 'venda_jogadores' : 'compra_jogadores', 'Mercado de transferências (simulação)', amount);
    trackTransferCash(c, amount);
  } else { c.aiBalances ??= {}; c.aiBalances[id] = budget(c, id) + amount; }
}
function record(c: CareerV2, p: Player, from: string, to: string, kind: TransferRecord['kind'], fee: number, wage: number, until?: string) {
  c.transferHistory ??= [];
  const row: TransferRecord = { id: `tr-${c.date}-${p.id}-${c.transferHistory.length}`, date: c.date, player: p.name, playerId: p.id, from, to, kind, fee, wage, until, ai: from !== c.clubId && to !== c.clubId };
  c.transferHistory.unshift(row);
  c.news.unshift({ id: row.id, date: c.date, kind: 'transfer', title: `${kind === 'loan' ? 'Empréstimo' : kind === 'return' ? 'Retorno' : kind === 'renew' ? 'Renovação' : kind === 'release' ? 'Fim de contrato' : 'Transferência'}: ${p.name}`, body: `${marketClubName(c, from)} → ${marketClubName(c, to)} · ${money(fee)}. Negociação simulada da carreira.` });
}

export function importWorldSquad(c: CareerV2, club: Omit<WorldClub, 'id'>, api: Parameters<typeof squadFromApi>[2]) {
  const next = structuredClone(c);
  const id = CLUBS.find(x => x.apiId === club.apiId)?.id ?? `world-${club.apiId}`;
  if (id === c.clubId) return next; // never replace the manager's squad
  next.worldClubs ??= [];
  next.worldClubs = [...next.worldClubs.filter(x => x.id !== id), { ...club, id }];
  // Once imported, the career's ownership is authoritative. A later API refresh must not undo deals.
  if (next.otherSquads?.[id]) return next;
  const occupied = [...next.squad, ...Object.values(next.otherSquads ?? {}).flat()];
  const players = squadFromApi(id, CLUBS.find(x => x.id === id)?.rating ?? 76, api).filter(p => !isRetired(next,p)&&!occupied.some(x => same(x, p))).map(p => ({ ...p, contractUntil: addDays(next.date, 730) }));
  putSquad(next, id, players);
  next.market = [...next.market.filter(p=>!players.some(x=>same(x,p))), ...players];
  return next;
}

/** A contract ending within 180 days discounts the asking fee by 20%. */
export function askingFee(c: CareerV2, p: Player, kind: 'buy' | 'loan' = 'buy') {
  const expiring = p.contractUntil && p.contractUntil <= addDays(c.date, 180) ? 0.8 : 1;
  return Math.round(repairPlayerValue(p).value * (kind === 'loan' ? 0.12 : 1.1) * expiring);
}

export function initialTransferFee(t:DealTerms){return Math.ceil(t.fee/(t.installments??1));}
function validTerms(t: DealTerms) {
  return [1,2,3,6].includes(t.installments??1)&&(t.kind==='buy'||(t.installments??1)===1) && (t.kind === 'buy' || t.kind === 'loan') && Number.isFinite(t.fee) && t.fee >= 0 && Number.isFinite(t.wage) && t.wage >= 0 && Number.isFinite(t.signingBonus ?? 0) && (t.signingBonus ?? 0) >= 0 && Number.isFinite(t.performanceBonus ?? 0) && (t.performanceBonus ?? 0) >= 0 && Number.isInteger(t.months) && t.months >= 1 && t.months <= (t.kind === 'loan' ? 12 : 60);
}
export const negotiationActive=(d:Negotiation,date:string)=>["pending","counter","accepted"].includes(d.status)&&d.expires>=date;
export function negotiationPlayer(c:CareerV2,d:Negotiation):Player|undefined {
  const current=d.fromClub==="livre"?c.market.find(p=>p.id===d.playerId&&p.clubId==="livre"):clubSquad(c,d.fromClub).find(p=>p.id===d.playerId);
  const candidate=current??(d.fromClub==="livre"&&negotiationActive(d,c.date)?d.playerSnapshot:undefined);return candidate&&!isRetired(c,candidate)?candidate:undefined;
}
export function counterIncomingOffer(c:CareerV2,id:string,fee:number):{career:CareerV2;error?:string}{
  const offer=c.offers.find(o=>o.id===id),player=c.squad.find(p=>p.id===offer?.playerId);
  if(!offer||!player||offer.expires<c.date||offer.countered)return {career:c,error:"Proposta vencida ou já renegociada."};
  if(!Number.isFinite(fee)||fee<=offer.fee)return {career:c,error:"Informe um valor maior que a proposta atual."};
  const next=structuredClone(c);
  const accepted=fee<=Math.min(offer.fee*1.18,Math.round(player.value*1.2),budget(next,offer.fromClub));
  next.offers=accepted?next.offers.map(o=>o.id===id?{...o,fee,countered:true,expires:addDays(c.date,3)}:o):next.offers.filter(o=>o.id!==id);
  next.news.unshift({id:"counter-"+id,date:c.date,kind:"offer",title:accepted?"Contraproposta aceita: "+player.name:"Contraproposta recusada: "+player.name,body:marketClubName(c,offer.fromClub)+(accepted?" aceitou o novo valor de "+money(fee)+". Confirme a venda no Mercado.":" desistiu da negociação.")});
  return {career:next};
}
export function proposeDeal(c: CareerV2, playerId: string, terms: DealTerms): { career: CareerV2; error?: string } {
  const ban=registrationError(c);if(ban)return {career:c,error:ban};
  const listed = c.market.find(x => x.id === playerId);
  const p = listed && (listed.clubId === 'livre' ? listed : clubSquad(c, listed.clubId).find(x=>x.id===playerId));
  if (!p || isRetired(c,p) || p.clubId === c.clubId) return { career: c, error: 'Jogador indisponível.' };
  const windowError=internationalWindowError(c.date,p.clubId,c.clubId);if(windowError)return {career:c,error:windowError};
  if (!validTerms(terms)) return { career: c, error: 'Valores ou duração inválidos.' };
  if (c.loans?.some(x => x.playerId === p.id)) return { career: c, error: 'Jogador já está emprestado.' };
  if (c.negotiations?.some(x => x.playerId === p.id && ['pending', 'counter', 'accepted'].includes(x.status))) return { career: c, error: 'Já existe uma negociação aberta.' };
  const commission=agencyFee(p,terms.fee,terms.agency===true);
  if (initialTransferFee(terms) + (terms.signingBonus ?? 0)+commission > c.balance) return { career: c, error: 'Saldo insuficiente para a proposta e as luvas.' };
  const overBudget = budgetError(c, terms.fee + (terms.signingBonus ?? 0)+commission, terms.wage);
  if (overBudget) return { career: c, error: overBudget };
  const next = structuredClone(c);
  next.negotiations ??= [];
  next.negotiations.unshift({ ...terms, id: `deal-${c.date}-${p.id}-${next.negotiations.length}`, playerId, playerSnapshot: {...p}, fromClub: p.clubId, created: c.date, expires: addDays(c.date, 7), status: 'pending' });
  return { career: next };
}

export function transferPlayer(c: CareerV2, playerId: string, from: string, to: string, terms: DealTerms, internalAiInPlace=false): { career: CareerV2; error?: string } {
  const ban=registrationError(c,to);if(ban)return {career:c,error:ban};
  const p = clubSquad(c, from).find(x => x.id === playerId) ?? (from === 'livre' ? c.market.find(x => x.id === playerId && x.clubId === 'livre') : undefined);
  if (!p || isRetired(c,p) || from === to) return { career: c, error: 'Jogador indisponível no clube de origem.' };
  const windowError=internationalWindowError(c.date,from,to);if(windowError)return {career:c,error:windowError};
  if (!validTerms(terms)) return { career: c, error: 'Valores ou duração inválidos.' };
  if (c.loans?.some(x => x.playerId === p.id)) return { career: c, error: 'Não é possível negociar um jogador emprestado.' };
  if (to === 'livre') return { career: c, error: 'Selecione um clube comprador.' };
  if (from !== 'livre' && clubSquad(c, from).length <= 16) return { career: c, error: 'Elenco mínimo de 16 jogadores no clube vendedor.' };
  const reserved = c.loans?.filter(x => x.owner === to).length ?? 0;
  if (clubSquad(c, to).length + reserved >= 32) return { career: c, error: 'Elenco cheio (máximo 32, incluindo vagas de empréstimos).' };
  if (clubSquad(c, to).some(x => same(x, p))) return { career: c, error: 'Jogador já está no clube.' };
  const next = internalAiInPlace&&from!==c.clubId&&to!==c.clubId?c:structuredClone(c);
  const commission=agencyFee(p,terms.fee,terms.agency===true);
  if (initialTransferFee(terms) + (terms.signingBonus ?? 0)+commission > budget(next, to)) return { career: c, error: 'Clube comprador sem saldo suficiente para taxa e luvas.' };
  if (terms.wage < p.wage) return { career: c, error: 'Jogador recusou o salário oferecido.' };
  const preference=transferPreferenceError(c,p,to,terms.wage);if(preference)return {career:c,error:preference};
  if (to === c.clubId) { const overBudget = budgetError(c, terms.fee + (terms.signingBonus ?? 0)+commission, terms.wage); if (overBudget) return { career: c, error: overBudget }; }
  if (to !== c.clubId && terms.fee > Math.round(p.value * (terms.kind === 'loan' ? 0.16 : 1.2))) return { career: c, error: 'O clube recusou o valor pedido.' };
  const until = addDays(c.date, terms.months * 30);
  const adapted=ensureTraits(from===c.clubId?p:conditionAt(c,p));const signed = { ...adapted,traits:{...adapted.traits!,adaptation:45,chemistry:45}, clubId: to, wage: terms.wage, signingBonus: terms.signingBonus ?? 0, performanceBonus: terms.performanceBonus ?? 0, contractUntil: terms.kind === 'buy' ? until : p.contractUntil };
  if(from!=='livre')putSquad(next, from, clubSquad(next, from).filter(x => !same(x, p)));
  putSquad(next, to, [...clubSquad(next, to), signed]);
  moveWorldCondition(next,signed,to);if(from===c.clubId)leaderDeparture(next,p);
  const upfront=from==="livre"?terms.fee:scheduleTransferPayments(next,to,from,p.id,terms.fee,terms.installments??1);
  cash(next,to,-upfront);cash(next,from,upfront);
  if(to===c.clubId&&terms.fee>upfront)trackTransferCash(next,-(terms.fee-upfront));
  if (terms.signingBonus) { if(to===c.clubId){book(next, 'luvas', `Luvas · ${p.name}`, -terms.signingBonus);trackTransferCash(next,-terms.signingBonus);}else cash(next,to,-terms.signingBonus); }
  if(commission){if(to===c.clubId){book(next,"agentes","Comissão contratual simulada",-commission);trackTransferCash(next,-commission);}else cash(next,to,-commission);}
  if (terms.kind === 'loan') {
    next.loans ??= [];
    next.loans.push({ playerId: p.id, owner: from, borrower: to, until, originalWage: p.wage, originalContract: p.contractUntil });
  }
  next.market = next.market.filter(x => !same(x, p));
  if(to!==c.clubId&&from!==c.clubId&&terms.kind==='buy')next.market.push(signed);
  if(next.marketWatchlist)next.marketWatchlist=next.marketWatchlist.filter(x=>x.playerId!==p.id);
  if(next.marketSaleList)next.marketSaleList=next.marketSaleList.filter(x=>x.playerId!==p.id);
  next.offers = next.offers.filter(x => x.playerId !== p.id);
  if (to === c.clubId) next.transferredIn = [...new Set([...next.transferredIn, p.id])];
  if (from === c.clubId) next.transferredOut = [...new Set([...next.transferredOut, p.id])];
  record(next, p, from, to, terms.kind, terms.fee, terms.wage, until);
  return { career: next };
}

export function acceptNegotiation(c: CareerV2, id: string, agreedTerms?: DealTerms) {
  const deal = c.negotiations?.find(x => x.id === id);
  if (!deal || !['accepted', 'counter'].includes(deal.status) || deal.expires < c.date) return { career: c, error: 'Proposta indisponível ou vencida.' };
  const terms={ ...deal, ...(agreedTerms ?? {}) };
  if(terms.kind!==deal.kind||terms.fee<deal.fee||(terms.installments??1)!==(deal.installments??1))return {career:c,error:'O clube não aceitou essas condições. Aceite o valor negociado ou envie nova proposta.'};
  if(terms.wage<deal.wage)return {career:c,error:'O jogador exige pelo menos o salário negociado.'};
  const p=negotiationPlayer(c,deal);
  if(!p)return {career:c,error:'O jogador deixou o clube de origem. Cancele esta proposta.'};
  const source=deal.fromClub==='livre'&&!c.market.some(x=>x.id===p.id)?{...c,market:[...c.market,p]}:c;
  const result = transferPlayer(source, deal.playerId, deal.fromClub, c.clubId, terms);
  if (!result.error) result.career.negotiations = (result.career.negotiations ?? []).map(x => x.id === id ? { ...x, status: 'completed' } : x);
  return result;
}

export function renewContract(c: CareerV2, playerId: string, wage: number, months: number) {
  const p = c.squad.find(x => x.id === playerId);
  if (!p || c.loans?.some(x => x.playerId === playerId) || !validTerms({ kind: 'buy', fee: 0, wage, months }) || wage < p.wage) return { career: c, error: 'Renovação inválida: confira salário, duração e vínculo.' };
  const next = structuredClone(c);
  const until = addDays(c.date, months * 30);
  if(p.contractUntil&&until<=p.contractUntil)return {career:c,error:'A renovação deve ampliar a duração do vínculo atual.'};
  const overBudget=budgetError(c,0,wage,p.wage);
  if(overBudget)return {career:c,error:overBudget};
  next.squad = next.squad.map(x => x.id === playerId ? { ...x, wage, contractUntil: until } : x);
  record(next, p, c.clubId, c.clubId, 'renew', 0, wage, until);
  return { career: next };
}

/** Runs only when game time advances; never calls the external API. */
export function processMarketDay(c: CareerV2) {
  tickTransferPayments(c);
  for (const deal of c.negotiations ?? []) {
    if (deal.expires < c.date && ['pending', 'counter', 'accepted'].includes(deal.status)) { deal.status = 'rejected'; continue; }
    if (deal.status !== 'pending' || deal.created >= c.date) continue;
    const p = negotiationPlayer(c,deal);
    if (!p) { deal.status = 'rejected'; continue; }
    const competition=(c.negotiations??[]).filter(x=>x.id!==deal.id&&x.playerId===p.id&&negotiationActive(x,c.date)).length;
    const expiring=!!p.contractUntil&&p.contractUntil<=addDays(c.date,180);
    const ask = Math.round(askingFee(c,p,deal.kind)*(p.clubId==="livre"||expiring?1:sellerPremium(clubSquad(c,p.clubId),p,competition)));
    if (deal.fee >= ask && deal.wage >= p.wage) deal.status = 'accepted';
    else if (deal.fee >= ask * 0.65) { deal.status = 'counter'; deal.fee = ask; deal.wage = Math.max(p.wage, deal.wage); }
    else deal.status = 'rejected';
  }
  for (const loan of [...c.loans ?? []]) {
    if (loan.until > c.date) continue;
    const p = clubSquad(c, loan.borrower).find(x => x.id === loan.playerId);
    if (!p) continue;
    // The owner may not fill this reserved roster slot while the loan is active.
    putSquad(c, loan.borrower, clubSquad(c, loan.borrower).filter(x => x.id !== p.id));
    const returned={...(loan.borrower===c.clubId?p:conditionAt(c,p)),clubId:loan.owner,wage:loan.originalWage,contractUntil:loan.originalContract};
    putSquad(c,loan.owner,[...clubSquad(c,loan.owner),returned]);moveWorldCondition(c,returned,loan.owner);
    c.loans = (c.loans ?? []).filter(x => x !== loan);
    c.transferredIn = c.transferredIn.filter(x => x !== p.id); c.transferredOut = c.transferredOut.filter(x => x !== p.id);
    record(c, p, loan.borrower, loan.owner, 'return', 0, loan.originalWage);
  }
  // User contracts retain the existing rules. AI contracts are reviewed in a bounded rotation.
  for (const p of [...c.squad]) {
    if(!p.contractUntil||p.contractUntil>=c.date||c.loans?.some(x=>x.playerId===p.id))continue;
    if(c.squad.length<=16){const until=addDays(c.date,365);putSquad(c,c.clubId,c.squad.map(x=>x.id===p.id?{...x,contractUntil:until}:x));record(c,p,c.clubId,c.clubId,'renew',0,p.wage,until);}
    else {putSquad(c,c.clubId,c.squad.filter(x=>x.id!==p.id));c.market.push({...p,clubId:'livre',value:0,contractUntil:undefined});record(c,p,c.clubId,'livre','release',0,p.wage);}
  }
  processAutonomousWorld(c);
}
const blockedPlayer=(c:CareerV2,p:Player)=>c.loans?.some(x=>x.playerId===p.id)||c.negotiations?.some(x=>x.playerId===p.id&&negotiationActive(x,c.date));
const depthMin:Record<Player["pos"],number>={GOL:2,DEF:5,MEI:4,ATA:3};
const canLose=(squad:Player[],p:Player)=>squad.length>18&&squad.filter(x=>x.pos===p.pos).length>depthMin[p.pos];
function releaseAI(c:CareerV2,id:string,p:Player,compensation=0){
 const roster=clubSquad(c,id);if(!canLose(roster,p)||blockedPlayer(c,p))return false;
 if(compensation>budget(c,id))return false;
 putSquad(c,id,roster.filter(x=>!same(x,p)));if(compensation)cash(c,id,-compensation);
 c.market=c.market.filter(x=>!same(x,p));c.market.push({...p,clubId:'livre',contractUntil:undefined,value:0});
 record(c,p,id,'livre','release',0,p.wage);
 if(compensation)worldEvent(c,{id:'world-exit-'+c.date+'-'+p.id,date:c.date,kind:'info',title:marketClubName(c,id)+' rescinde com '+p.name,body:'Rescisão antecipada por decisão de elenco. Indenização simulada: '+money(compensation)+'.'});
 return true;
}
export function reviewAIContracts(c:CareerV2,id:string){
 if(id===c.clubId||id==='livre')return;
 let roster=clubSquad(c,id);if(!roster.length)return;
 const retired=retireRoster(c,id,roster);if(retired!==roster){putSquad(c,id,retired);roster=retired;}
 const known=!!c.otherSquads?.[id];
 const firstYear=c.seasonState?.history[0]?.year??c.season;
 const initial=(p:Player)=>p.contractUntil??(String(Number(firstYear)+Math.floor(seeded('contract:'+p.id)()*3))+'-12-31');
 const average=roster.reduce((n,p)=>n+p.rating,0)/roster.length;
 // Set stable initial contracts only for saved rosters or when an actual renewal/release is needed.
 if(known&&roster.some(p=>!p.contractUntil)){roster=roster.map(p=>({...p,contractUntil:initial(p)}));putSquad(c,id,roster);}
 const due=roster.filter(p=>initial(p)<c.date&&!blockedPlayer(c,p));
 if(due.length&&!known){roster=roster.map(p=>({...p,contractUntil:initial(p)}));putSquad(c,id,roster);}
 for(const p of due){
  const current=clubSquad(c,id);if(!current.some(x=>x.id===p.id))continue;
  const keep=!canLose(current,p)||((p.rating>=average-2||p.age<=22)&&budget(c,id)>=Math.max(0,p.wage*2));
  if(!keep&&releaseAI(c,id,p))continue;
  const until=addDays(c.date,p.age>=32?365:730),wage=p.wage;
  putSquad(c,id,current.map(x=>x.id===p.id?{...x,contractUntil:until,wage}:x));record(c,p,id,id,'renew',0,wage,until);
 }
 // Rare mutual termination: weak, surplus veteran and only when the club can pay.
 if(worldTransferWindow(c.date)&&seeded('exit:'+id+':'+c.date)()<.055){
  const current=clubSquad(c,id),p=[...current].filter(x=>x.age>=30&&x.rating<=average-5&&canLose(current,x)&&!blockedPlayer(c,x)).sort((a,b)=>a.rating-b.rating)[0];
  if(p)releaseAI(c,id,p,Math.round(p.wage*2));
 }
}
export function processAutonomousWorld(c:CareerV2){
 const state=worldState(c);if(state.lastDate===c.date)return;state.lastDate=c.date;
 const catalog=dataPackClubCatalog(),ids=[...new Set([...catalog.map(x=>x.id),...c.seasonState?.clubs.map(x=>x.id)??[],...Object.keys(c.otherSquads??{})])].filter(id=>id!==c.clubId&&id!=='livre'&&id!=='BYE');
 if(!ids.length)return;
 const local=Object.values(c.seasonState?.divisions??{}).find(xs=>xs.includes(c.clubId))?.filter(id=>id!==c.clubId&&ids.includes(id))??[];
 const selected=worldTickClubs(state,ids,local);
 // Separate commercial rotation from roster work. Each date does bounded work, even with thousands of clubs.
 for(const id of selected.commercial){const club=catalog.find(x=>x.id===id)??c.seasonState?.clubs.find(x=>x.id===id);if(club){settleAiClub(c,club);reviewOwnership(c,club);}}
 const activeIds=selected.sporting;
 for(const id of activeIds)reviewAIContracts(c,id);
 // Previously owned players with explicit expiring contracts are still handled outside the rotation.
 for(const [id,squad] of Object.entries(c.otherSquads??{}))if(id!==c.clubId&&id!=='livre'&&!activeIds.includes(id)&&squad.some(p=>p.contractUntil&&p.contractUntil<c.date))reviewAIContracts(c,id);
 const window=worldTransferWindow(c.date);
 const random=seeded('world-market:'+c.clubId+':'+c.date);
 for(const to of activeIds){
  const buyer=clubSquad(c,to),cashAvailable=budget(c,to),strategy=clubStrategy(c,to);
  if(!buyer.length||buyer.length>=32||cashAvailable<=0)continue;
  // Outside registration windows only out-of-contract players are considered.
  const sellers=window?[...new Set([...activeIds.filter(id=>id!==to),...Array.from({length:2},()=>ids[Math.floor(random()*ids.length)]!).filter(id=>id!==to)])].slice(0,4):[];
  const free=c.market.filter(p=>p.clubId==='livre'&&!isRetired(c,p)&&!blockedPlayer(c,p)).slice(0,30);
  const kind=window&&random()<(strategy==='economical'?.48:strategy==='developer'?.28:.15)?'loan':'buy';
  const candidates:{p:Player;from:string;fee:number;score:number;kind:'buy'|'loan'}[]=[];
  for(const from of sellers){
   const roster=clubSquad(c,from);if(roster.length<=18)continue;
   for(const p of roster){
    if(!canLose(roster,p)||blockedPlayer(c,p)||buyer.some(x=>same(x,p)))continue;
    const fee=Math.max(1,Math.round(p.value*(kind==='loan'?.12:Math.min(1.2,sellerPremium(roster,p)))));
    const score=buyerUtility(buyer,p,cashAvailable,fee)+transferPreference(strategy,p,cashAvailable,fee);
    if(score>=52&&cashAvailable-fee>=p.wage*3&&fee<=cashAvailable*(strategy==='economical'?.28:strategy==='developer'?.45:.65))candidates.push({p,from,fee,score,kind});
   }
  }
  for(const p of free){if(buyer.some(x=>same(x,p)))continue;const score=buyerUtility(buyer,p,cashAvailable,0)+transferPreference(strategy,p,cashAvailable,0);if(score>=60&&cashAvailable>=p.wage*4)candidates.push({p,from:'livre',fee:0,score:score-3,kind:'buy'});}
  candidates.sort((a,b)=>b.score-a.score||a.p.id.localeCompare(b.p.id));const pick=candidates[0];
  if(!pick||random()>(window?(strategy==='ambitious'?.84:strategy==='economical'?.48:.70):.22))continue;
  transferPlayer(c,pick.p.id,pick.from,to,{kind:pick.kind,fee:pick.fee,wage:pick.p.wage,months:pick.kind==='loan'?6:strategy==='developer'&&pick.p.age<=23?36:24},true);
 }
}
