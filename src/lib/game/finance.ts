import {processSponsorContracts,paySponsorWeek} from "./commercial-contracts";
import {advanceClaims,registerOverdue} from "./financial-compliance";
import type { CareerV2 } from "./career";
import { clubById } from "./clubs";
import { STAFF_SALARY_IBGE_2024, startingDebt, type DataStatus } from "./finance-data";

export type FinanceCategory =
  | "televisao" | "venda_patrimonio" | "eventos_arena" | "socios" | "aporte" | "bilheteria" | "patrocinio" | "bonus_patrocinio" | "premiacao" | "venda_jogadores" | "emprestimo_recebido"
  | "viagens" | "agentes" | "juridico" | "aluguel_instalacoes" | "premio_elenco" | "luvas" | "salarios_jogadores" | "salarios_funcionarios" | "categorias_base" | "manutencao" | "juros" | "amortizacao" | "compra_jogadores" | "obras" | "multas";

export const CATEGORY_LABEL: Record<FinanceCategory, string> = {
  televisao:"Direitos de transmissão",viagens:"Viagens e logística",agentes:"Comissões de agentes",venda_patrimonio:"Venda de patrimônio",aluguel_instalacoes:"Aluguel de instalações",eventos_arena:"Locação da arena",socios:"Sócio-torcedor",
  aporte: "Aporte fictício de capital", bilheteria: "Bilheteria", patrocinio: "Patrocínios", bonus_patrocinio: "Bônus de patrocínio", premiacao: "Premiação",
  venda_jogadores: "Venda de jogadores", emprestimo_recebido: "Empréstimos recebidos",
  juridico:"Departamento jurídico",premio_elenco:"Prêmios ao elenco",luvas:"Luvas contratuais", salarios_jogadores: "Salários do elenco", salarios_funcionarios: "Salários de funcionários", categorias_base: "Categorias de base", manutencao: "Manutenção do estádio",
  juros: "Juros", amortizacao: "Amortização de dívidas", compra_jogadores: "Compra de jogadores", obras: "Obras", multas: "Multas contratuais",
};
export const INCOME: FinanceCategory[] = ["televisao","venda_patrimonio","eventos_arena","socios","aporte","bilheteria", "patrocinio", "bonus_patrocinio", "premiacao", "venda_jogadores", "emprestimo_recebido"];
export const EXPENSE: FinanceCategory[] = ["viagens","agentes","juridico","aluguel_instalacoes","premio_elenco","luvas","salarios_jogadores", "salarios_funcionarios", "categorias_base", "manutencao", "juros", "amortizacao", "compra_jogadores", "obras", "multas"];

export type DebtContract = {
  id: string;
  label: string;
  kind: "estrutural" | "bancario";
  original: number;
  balance: number;
  monthlyRate: number;
  installmentsTotal: number;
  installmentsPaid: number;
  startedAt: string;
  status: DataStatus; // origin of the opening balance; rates and terms are always simulated
  note: string;
};

export type FinanceState = {
  version: 1;
  capitalBySeason?: Record<string,number>;
  debtProposal?: {debtId:string;months:number;downPayment:number;submitted:string;due:string;status:"pending"|"accepted"|"rejected";message?:string};
  debts: DebtContract[];
  months: Record<string, Partial<Record<FinanceCategory, number>>>;
  budget: { season: string; transfer: number; transferSpent: number; wagesMonthly: number };
  staff: { count: number; monthlySalary: number };
};

// Simulated game rules.
export const STRUCTURAL_DEBT = { monthlyRate: 0.003, installments: 360 };
export const LOAN_OPTIONS = [
  { months: 12, monthlyRate: 0.015 },
  { months: 24, monthlyRate: 0.017 },
  { months: 36, monthlyRate: 0.019 },
] as const;
export const OVERDRAFT_RATE = 0.02;

const iso = (date: string, n: number) => { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

export function ledgerWeek(c: CareerV2) {
  const d = new Date(`${c.date}T00:00:00Z`);
  const monday = iso(c.date, -((d.getUTCDay() + 6) % 7));
  let wk = c.ledger[0];
  if (!wk || wk.week !== monday) { wk = { week: monday, income: 0, expense: 0, items: [] }; c.ledger.unshift(wk); c.ledger = c.ledger.slice(0, 8); }
  return wk;
}

/** The single entry point for money moving in or out of the manager's club. */
export function book(c: CareerV2, category: FinanceCategory, label: string, value: number) {
  if (!Number.isFinite(value)||!value) return;
  const f = finance(c);
  c.balance += value;
  const wk = ledgerWeek(c);
  if (value >= 0) wk.income += value; else wk.expense -= value;
  wk.items.push({ label, value });
  const key = c.date.slice(0, 7);
  const month = (f.months[key] ??= {});
  month[category] = (month[category] ?? 0) + value;
  const keys = Object.keys(f.months).sort();
  for (const old of keys.slice(0, Math.max(0, keys.length - 24))) delete f.months[old];
}

export const payroll = (c: CareerV2) => c.squad.reduce((s, p) => s + p.wage, 0);

export function installment(d: Pick<DebtContract, "balance" | "monthlyRate" | "installmentsTotal" | "installmentsPaid">) {
  const n = d.installmentsTotal - d.installmentsPaid;
  if (d.balance <= 0 || n <= 0) return 0;
  if (n === 1 || d.monthlyRate === 0) return Math.round(d.balance * (1 + d.monthlyRate));
  return Math.round((d.balance * d.monthlyRate) / (1 - Math.pow(1 + d.monthlyRate, -n)));
}

export const monthlyInstallments = (c: CareerV2) => finance(c).debts.reduce((s, d) => s + installment(d), 0);
export const syncDebt = (c: CareerV2) => { c.debt = finance(c).debts.reduce((s, d) => s + d.balance, 0); };

function boardBudget(c: CareerV2, season: string): FinanceState["budget"] {
  const wages = payroll(c);
  return { season, transfer: Math.max(0, Math.round((c.balance * 0.5) / 100_000) * 100_000), transferSpent: 0, wagesMonthly: Math.round((wages * 1.1) / 10_000) * 10_000 };
}

export function createFinance(c: CareerV2): FinanceState {
  const club = clubById(c.clubId);
  const start = startingDebt(c.clubId, club.debt);
  const isOfficial = start.status === "oficial" && start.value === c.debt;
  const debts: DebtContract[] = c.debt > 0 ? [{
    id: "debt-estrutural", label: "Dívida histórica renegociada", kind: "estrutural", original: c.debt, balance: c.debt,
    monthlyRate: STRUCTURAL_DEBT.monthlyRate, installmentsTotal: STRUCTURAL_DEBT.installments, installmentsPaid: 0, startedAt: c.date,
    status: isOfficial ? "oficial" : "estimativa",
    note: isOfficial ? start.note : "Saldo inicial estimado pelo jogo, não confirmado como dívida em demonstração oficial. Juros e prazo simulados.",
  }] : [];
  const staffCount = Math.round(60 + Math.max(0, club.rating - 65) * 6);
  return { version: 1, debts, months: {}, budget: boardBudget(c, c.season), staff: { count: staffCount, monthlySalary: STAFF_SALARY_IBGE_2024 } };
}

export function finance(c: CareerV2): FinanceState {
  return (c.finance ??= createFinance(c));
}

export const transferRemaining = (c: CareerV2) => { const b = finance(c).budget; return Math.max(0, b.transfer - b.transferSpent); };

/** Board budget rules for the manager's club. */
export function budgetError(c: CareerV2, fee: number, wage: number, replacingWage = 0) {
  const b = finance(c).budget;
  if (fee > transferRemaining(c)) return `Orçamento de transferências insuficiente. Disponível: R$ ${transferRemaining(c).toLocaleString("pt-BR")}.`;
  if (payroll(c) - replacingWage + wage > b.wagesMonthly) return "A folha salarial passaria do orçamento mensal aprovado pela diretoria.";
  return undefined;
}

export function trackTransferCash(c: CareerV2, amount: number) {
  const b = finance(c).budget;
  if (amount < 0) b.transferSpent += -amount; else b.transfer += amount;
}

/** Move money between the transfer budget and the monthly wage budget (12 months of wages). */
export function reallocateBudget(c: CareerV2, monthlyWageDelta: number): { career: CareerV2; error?: string } {
  const next = structuredClone(c);
  const b = finance(next).budget;
  const transferDelta = -monthlyWageDelta * 12;
  if (b.wagesMonthly + monthlyWageDelta < payroll(next)) return { career: c, error: "O orçamento salarial não pode ficar abaixo da folha atual." };
  if (b.transfer + transferDelta < b.transferSpent) return { career: c, error: "Orçamento de transferências insuficiente para essa troca." };
  b.wagesMonthly += monthlyWageDelta; b.transfer += transferDelta;
  return { career: next };
}

export function loanCapacity(c: CareerV2) {
  const yearlySponsors = c.sponsors.reduce((s, x) => s + x.weekly, 0) * 52;
  const bank = finance(c).debts.filter((d) => d.kind === "bancario").reduce((s, d) => s + d.balance, 0);
  return Math.max(0, Math.round((Math.max(10_000_000, yearlySponsors * 0.6) - bank) / 1_000_000) * 1_000_000);
}

export function takeLoan(c: CareerV2, amount: number, months: number): { career: CareerV2; error?: string } {
  const option = LOAN_OPTIONS.find((o) => o.months === months);
  if (!option || !Number.isFinite(amount) || amount <= 0) return { career: c, error: "Condições de empréstimo inválidas." };
  if (amount > loanCapacity(c)) return { career: c, error: "O banco recusou: valor acima do limite de crédito do clube." };
  const next = structuredClone(c);
  const f = finance(next);
  f.debts.push({ id: `loan-${next.date}-${f.debts.length}`, label: `Empréstimo bancário ${months}x`, kind: "bancario", original: amount, balance: amount, monthlyRate: option.monthlyRate, installmentsTotal: months, installmentsPaid: 0, startedAt: next.date, status: "simulado", note: "Empréstimo simulado da carreira." });
  book(next, "emprestimo_recebido", `Empréstimo bancário ${months}x`, amount);
  syncDebt(next);
  return { career: next };
}

export function amortize(c: CareerV2, amount: number, debtId?: string): { career: CareerV2; error?: string } {
  const next = structuredClone(c);
  const f = finance(next);
  const target = debtId ? f.debts.find((d) => d.id === debtId) : [...f.debts].filter((d) => d.balance > 0).sort((a, b) => b.monthlyRate - a.monthlyRate)[0];
  if (!target) return { career: c, error: "Dívida não encontrada." };
  if(!Number.isFinite(amount)||amount<=0)return {career:c,error:"Informe um valor válido."};
  const value = Math.min(Math.floor(amount), target.balance);
  if(c.financeMode==="realistic"&&next.balance-value<cashReserve(next))return {career:c,error:"A diretoria exige reserva de caixa para salários e parcelas."};
  if (value <= 0) return { career: c };
  if (value > next.balance) return { career: c, error: "Saldo insuficiente para essa amortização." };
  target.balance -= value;
  book(next, "amortizacao", `Amortização antecipada · ${target.label}`, -value);
  f.debts = f.debts.filter((d) => d.balance > 0 || d.kind === "estrutural");
  syncDebt(next);
  return { career: next };
}

export function payInstallments(c: CareerV2) {
  const f = finance(c);
  let total = 0;
  for (const d of f.debts) {
    const due = installment(d);
    if (!due) continue;
    const interest = Math.round(d.balance * d.monthlyRate);
    const principal = Math.min(d.balance, due - interest);
    d.balance -= principal; d.installmentsPaid += 1; total += due;
    book(c, "juros", `Juros · ${d.label}`, -interest);
    book(c, "amortizacao", `Parcela ${d.installmentsPaid}/${d.installmentsTotal} · ${d.label}`, -principal);
  }
  const finished = f.debts.filter((d) => d.balance <= 0 && d.kind === "bancario");
  f.debts = f.debts.filter((d) => !finished.includes(d));
  syncDebt(c);
  if (total) c.news.unshift({ id: `debt-${c.date}`, date: c.date, kind: "info", title: "Parcelas das dívidas pagas", body: `R$ ${total.toLocaleString("pt-BR")} debitados. Dívida restante: R$ ${c.debt.toLocaleString("pt-BR")}.${finished.length ? ` ${finished.length} empréstimo(s) quitado(s).` : ""}` });
}

/** Daily money routine. Runs from advanceDay so it can never be skipped. */
export function processFinanceDay(c: CareerV2) {
  const f = finance(c);
  resolveDebtProposal(c);
  advanceClaims(c);
  processSponsorContracts(c);
  if (f.budget.season !== c.season) {
    f.budget = boardBudget(c, c.season);
    c.news.unshift({ id: `budget-${c.season}`, date: c.date, kind: "info", title: `Orçamento ${c.season} aprovado`, body: `Transferências: R$ ${f.budget.transfer.toLocaleString("pt-BR")} · Folha mensal: R$ ${f.budget.wagesMonthly.toLocaleString("pt-BR")}. Valores definidos pela regra do jogo.` });
  }
  if (new Date(`${c.date}T00:00:00Z`).getUTCDay() === 1) weekly(c);
  if (c.date.endsWith("-01")) {
    payInstallments(c);
    if (c.balance < 0) book(c, "juros", "Juros do saldo negativo (simulado)", -Math.round(-c.balance * OVERDRAFT_RATE));
  }
}

function weekly(c: CareerV2) {
  c.sponsors = c.sponsors.filter((s) => {
    if (s.until < c.date) { c.news.unshift({ id: `spend-${s.id}-${c.date}`, date: c.date, kind: "info", title: `Fim do contrato com ${s.company}`, body: `O espaço ${s.slot} está livre. Aguarde novas propostas.` }); return false; }
    return true;
  });
  const f = finance(c);
  paySponsorWeek(c);
  const wages=Math.round((payroll(c)*12)/52);
  const paid=Math.min(wages,Math.max(0,Math.floor(c.balance)));
  book(c,"salarios_jogadores","Salários do elenco",-paid);
  if(paid<wages)registerOverdue(c,c.clubId,"Elenco profissional",wages-paid,"wages");
  book(c, "salarios_funcionarios", `Salários de ${f.staff.count} funcionários`, -Math.round((f.staff.count * f.staff.monthlySalary * 12) / 52));
  book(c, "manutencao", "Manutenção do estádio", -Math.round(c.stadium.capacity * 9));
}

export function weeklyFixed(c: CareerV2) {
  const f = finance(c);
  const sponsors = c.sponsors.reduce((s, x) => s + x.weekly, 0);
  const wages = Math.round((payroll(c) * 12) / 52);
  const staff = Math.round((f.staff.count * f.staff.monthlySalary * 12) / 52);
  const upkeep = Math.round(c.stadium.capacity * 9);
  return { sponsors, wages, staff, upkeep, net: sponsors - wages - staff - upkeep };
}

export function monthStatement(c: CareerV2, key: string) {
  const m = finance(c).months[key] ?? {};
  const income = INCOME.reduce((s, k) => s + (m[k] ?? 0), 0);
  const expense = EXPENSE.reduce((s, k) => s - (m[k] ?? 0), 0);
  return { key, rows: m, income, expense, result: income - expense };
}

/** All capital is simulated and isolated to an individual career. */
export function cashReserve(c:CareerV2){return Math.ceil(payroll(c)+monthlyInstallments(c));}
export const CAPITAL_LIMIT=500_000_000;
export function injectClubCapital(c:CareerV2,amount:number):{career:CareerV2;error?:string}{
 if(c.financeMode!=="sandbox")return{career:c,error:"Aportes estão disponíveis somente no modo livre."};
 if(!Number.isSafeInteger(amount)||amount<=0)return{career:c,error:"Valor de aporte inválido."};
 const n=structuredClone(c),f=finance(n),spent=f.capitalBySeason?.[n.season]??0;
 if(amount+spent>CAPITAL_LIMIT)return{career:c,error:"Limite de R$ 500 milhões por temporada atingido."};
 (f.capitalBySeason??={})[n.season]=spent+amount;
 book(n,"aporte","Aporte de capital fictício",amount);f.budget.transfer+=Math.floor(amount*.6);
 return{career:n};
}
export function requestDebtNegotiation(c:CareerV2,debtId:string,months:number,downPayment:number):{career:CareerV2;error?:string}{
 const n=structuredClone(c),f=finance(n),d=f.debts.find(x=>x.id===debtId&&x.balance>0);
 if(!d)return{career:c,error:"Contrato não encontrado."};
 if(f.debtProposal?.status==="pending")return{career:c,error:"Já existe uma proposta em análise."};
 if(f.debtProposal&&c.date<iso(f.debtProposal.submitted,30))return{career:c,error:"Aguarde 30 dias entre propostas."};
 if(![36,60,120,180,240,360].includes(months)||!Number.isSafeInteger(downPayment)||downPayment<Math.ceil(d.balance*.05)||downPayment>=d.balance)return{career:c,error:"Entrada mínima de 5% da dívida e prazo válido."};
 if(c.balance-downPayment<cashReserve(n))return{career:c,error:"Entrada compromete a reserva de caixa."};
 f.debtProposal={debtId,months,downPayment,submitted:c.date,due:iso(c.date,7),status:"pending"};
 return{career:n};
}
export function resolveDebtProposal(c:CareerV2){
 const f=finance(c),p=f.debtProposal;if(!p||p.status!=="pending"||p.due>c.date)return;
 const d=f.debts.find(x=>x.id===p.debtId&&x.balance>0);
 const reject=(message:string)=>{p.status="rejected";p.message=message;c.news.unshift({id:"debt-proposal-"+p.submitted,date:c.date,kind:"info",title:"Renegociação recusada",body:message});};
 if(!d||p.downPayment>=d.balance||c.balance-p.downPayment<cashReserve(c)){reject("O saldo ou a reserva de caixa mudou.");return;}
 const rate=Math.max(d.monthlyRate,.006),newBalance=d.balance-p.downPayment;
 const due=installment({balance:newBalance,monthlyRate:rate,installmentsTotal:p.months,installmentsPaid:0});
 const monthlyRevenue=c.sponsors.reduce((sum,s)=>sum+s.weekly,0)*52/12;
 const available=Math.max(0,monthlyRevenue-payroll(c)-f.staff.count*f.staff.monthlySalary-c.stadium.capacity*9*52/12);
 const other=f.debts.filter(x=>x.id!==d.id).reduce((sum,x)=>sum+installment(x),0);
 if(due+other>available*.8){reject("Credor recusou: receitas recorrentes não cobrem as parcelas propostas.");return;}
 d.balance=newBalance;d.installmentsTotal=p.months;d.installmentsPaid=0;d.monthlyRate=rate;
 book(c,"amortizacao","Entrada da renegociação", -p.downPayment);syncDebt(c);p.status="accepted";p.message="Novo prazo aprovado. Saldo restante preservado, com juros renegociados.";
 c.news.unshift({id:"debt-proposal-"+p.submitted,date:c.date,kind:"info",title:"Renegociação aprovada",body:p.message});
}
