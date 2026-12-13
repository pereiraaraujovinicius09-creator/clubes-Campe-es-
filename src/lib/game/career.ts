import {simulateUserFixture} from "./user-fixture";
import {tickOperations,registrationEligible} from "./sport-operations";
import {tickNationalCareer} from "./national-career";
import {tickInstitution} from "./institution";
import {tickArchivedClubs,tickProfession,recordProfessionalMatch,isUnemployed} from "./professional-career";
import {tickProperty} from "./property-office";
import {conditionAt,trimWorldCondition} from "./world-condition";
import {facilities,tickFacilities,tickMembership,ticketIncome,pitchEffects,inspectManagedVenues} from "./facility-management";
import {classifyInjury,medicalDay,medicalRisk,protectedTraining,INJURY_LABEL} from "./medical-care";
import {fatigue,matchLoad,recoveryLoad,injuryProbability,buyerUtility,dailyEnergy,quickMatchEnergy} from "./manager-systems";
import {CALENDAR_DAY_MS,waitForUI,calendarDistance,dateSimulationDuration} from "./season-pace";
import { CLUBS, KIT_BRANDS, clubById } from "./clubs";
import {verifiedPosition} from "./transfermarkt-positions";
import {internationalMarket} from "./international-market";
import {chooseFormation,formationSlots,roleFit,parsePosition,normalizeFormation,restorePosition,type Role} from "./player-positions";
import {marketValue,repairPlayerValue} from "./player-economy";
import { dataPackSquad, dataPackClubCatalog, dataPackClubDirectory, dataPackCompetitionCatalog,loadDataPack } from "./datapack";
import { BRASILEIRAO_2026,brasil2026Squad } from "./data/brasileirao-2026";
import { brDay, trackMatch } from "./bux";
import { applyTraits, ensureTraits, moraleDelta, playerAttributes } from "./player-traits";
import { negotiationActive, negotiationPlayer, processMarketDay, transferPlayer, type WorldClub, type Negotiation, type Loan, type TransferRecord } from './transfers';
import { amortize, book, createFinance, finance, ledgerWeek, processFinanceDay, type FinanceState } from './finance';
import { SECTOR_WEIGHTS_2025, SPONSOR_COMPANIES, SPONSOR_MAP_2025, startingDebt, type DataStatus } from './finance-data';
import { academy, processAcademyDay, type AcademyState } from './academy';
import { DEFAULT_STAFF } from './staff';
import {clubLife,tickClubLife,recordClubLife,supporterDemand,type ClubLife} from "./club-life";
import {isRetired,ageUnstoredPlayer} from './world-retirement';
import {dressingRoom,trackDressingRoom,type DressingRoom} from "./dressing-room";
import {tickClubPlan} from "./club-planning";
import { allFixtures, careerClub, initializeSeason, leagueFixtures, progressCup, recordFixture, seasonFinished, simulateDue, simulateDueSteps, type Goal, type SeasonState } from './seasons';

export type Pos = "GOL" | "DEF" | "MEI" | "ATA";
export type Player = { id: string; name: string; pos: Pos; role?:Role; secondaryRoles?:Role[]; positionUnknown?:boolean; positionSource?:string; positionVerified?:"transfermarkt"; transfermarktId?:string; age: number; rating: number; value: number; wage: number; clubId: string; real?: boolean; nationality?: string; apiId?: number; contractUntil?: string | undefined; ageUnknown?: boolean; academy?: boolean; potential?: number; developmentXP?: number; minutesPlayed?: number; trainingMinutes?: number; trainingSessions?: number; stamina?: number; energy?: number; fatigue?: number; injured?: boolean; injuryDays?: number; medical?:import("./medical-care").MedicalRecord; discipline?: Record<string,{yellow:number;ban:number}>; traits?: import('./player-traits').PlayerTraits };
export type MatchDiscipline = Record<string,{yellow:boolean;red:boolean}>;
export type Fixture = { venueOverride?:import("./facility-management").VenueOverride;postponedFrom?:string;formatPhase?: string; formatGroup?: string; report?: import('./match-report').MatchReport; round: number; date: string; home: string; away: string; hg?: number; ag?: number; id?: string; division?: string; competitionId?: string; competitionName?: string; competition?: 'league' | 'cup'; scheduleSource?: 'simulated' | 'API-Football'; resultSource?: 'simulated'; gate?: {attendance:number;fill:number;income:number;ticketPrice:number}; goals?: Goal[]; penalties?: [number, number]; winner?: string };
export type NewsItem = { id: string; date: string; title: string; body: string; kind: "info" | "offer" | "transfer" | "result" };
export type Offer = { id: string; playerId: string; fromClub: string; fee: number; expires: string; countered?: boolean };

export type CareerV2 = {
  version: 2;
  clubLife?:ClubLife;
  heart?:import('./club-heart').ClubHeart;
  worldLife?:import('./world-life').WorldLife;
  dressingRoom?:DressingRoom;
  clubPlan?:import("./club-planning").ClubPlan;
  moments?: {initialized:boolean;pending:import("./career-moments").CareerMoment[];seen:string[]};
  annualStats?: {year:string;matches:number;players:Record<string,import("./annual-awards").AnnualStat>};
  annualAwards?: Record<string,import("./annual-awards").AnnualAwards>;
  drawReveal?: Record<string,number>;
  internationalMarketVersion?: number;
  positionRevision?: number;
  /** Bônus de Bux ativos nesta carreira (validade em datas do jogo). */
  buxBuffs?: import("./bux").ActiveBuff[];
  /** Itens consumíveis pertencem ao save da carreira. */
  consumables?: { boost: number; medicalKit: number };
  /** Progresso das metas diárias de Bux (dia real do Brasil). */
  buxDaily?: import("./bux").DailyProgress;
  trainingFocus?: string[];
  medicalPlans?:Record<string,"standard"|"prevention">;
  trainingIntensity?: 'recovery'|'normal'|'high';
  manager: string;
  operations?:Record<string,import("./sport-operations").Operations>;
  nationalCareer?:import("./national-career").NationalCareer;
  institutions?:Record<string,import("./institution").Institution>;
  profession?:import("./professional-career").ProfessionalCareer;
  managerProfile?: import("./manager-profile").ManagerProfile;
  financeMode?: "realistic" | "sandbox";
  clubId: string;
  season: string;
  date: string; // ISO yyyy-mm-dd
  balance: number;
  squad: Player[];
  fixtures: Fixture[];
  market: Player[];
  offers: Offer[];
  news: NewsItem[];
  transferredIn: string[];
  transferredOut: string[];
  formation: import("./player-positions").Formation;
  lineupIds?: string[];
  lineupPositions?: Record<string,{x:number;y:number}>;
  debt: number;
  stadium: { name?:string; propertyId?:string; capacity: number; ticketPrice: number; level: number; building?: { until: string; seats: number } };
  sponsors: Sponsor[];
  sponsorOffers: SponsorOffer[];
  otherSquads?: Record<string, Player[]>;
  worldClubs?: WorldClub[];
  negotiations?: Negotiation[];
  marketWatchlist?: {playerId:string;priority:'alta'|'media'|'baixa';added:string}[];
  marketSaleList?: {playerId:string;asking:number}[];
  loans?: Loan[];
  transferHistory?: TransferRecord[];
  aiBalances?: Record<string, number>;
  seasonState?: SeasonState;
  finance?: FinanceState;
  propertyOffice?:import("./property-office").PropertyOffice;
  facilities?:Record<string,import("./facility-management").FacilityState>;
  membership?:import("./facility-management").Membership;
  sponsorAccounts?:Record<string,import("./commercial-contracts").SponsorAccount>;
  transferPayments?:import("./financial-compliance").TransferPayment[];
  financialClaims?: Record<string,import("./financial-compliance").FinancialClaim[]>;
  academy?: AcademyState;
  staff?: import('./staff').StaffMember[];
  teamTactics?: import('./tactics').TeamTactics;
  ledger: { week: string; income: number; expense: number; items: { label: string; value: number }[] }[];
};

export type SponsorSlot = "Máster" | "Material esportivo" | "Manga" | "Costas" | "Naming rights" | "Treinamento" | "Placas" | "CT naming rights";
/** `real` / `brandStatus` describe only the brand identity. Contract values are always simulated. */
export type Sponsor = { id: string; company: string; slot: SponsorSlot; weekly: number; until: string; real?: boolean; brandStatus?: DataStatus; brandSource?: string | undefined; sector?: string | undefined; bonusWin?: number | undefined; startedAt?: string | undefined };
export type SponsorOffer = { id: string; company: string; slot: SponsorSlot; weekly: number; weeks: number; expires: string; sector?: string | undefined; bonusWin?: number | undefined; countered?: boolean };

// ---------- deterministic random ----------
export function seeded(seed: string) {
  let v = 2166136261;
  for (const c of seed) v = Math.imul(v ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { v = (Math.imul(v, 1664525) + 1013904223) >>> 0; return v / 4294967296; };
}

const FIRST = ["Lucas", "Gabriel", "Mateus", "Rafael", "Thiago", "Bruno", "Diego", "Caio", "Igor", "Vitor", "Pedro", "André", "Renan", "Danilo", "Felipe", "Hugo", "Marcos", "Wesley", "Gustavo", "Léo", "Matheus", "Kaio", "Éverton", "Rodrigo", "Yuri", "Luan", "Alex", "Vinícius", "Henrique", "Arthur", "Breno", "Davi"];
const LAST = ["Silva", "Santos", "Souza", "Oliveira", "Pereira", "Lima", "Costa", "Ribeiro", "Almeida", "Rocha", "Martins", "Barbosa", "Araújo", "Teixeira", "Moura", "Cardoso", "Nunes", "Freitas", "Gomes", "Vieira", "Mendes", "Batista", "Ramos", "Dias", "Pires", "Lopes"];

/** Simulated FC-style market curve; existing saved values are preserved. */
export const playerValue=marketValue;
export const playerWage = (rating: number) => Math.round(Math.pow(Math.max(rating - 50, 1), 2.2) * 90 / 1000) * 1000;

export function ensurePotential(p: Player): Player {
  const peak = p.pos === "GOL" ? 31 : 28;
  const roll = seeded("potential:" + p.id)();
  const upside = p.age < 21 ? 5 + Math.floor(roll * 19) : p.age < 25 ? 2 + Math.floor(roll * 11) : Math.max(0, peak - p.age);
  const potential = Math.max(p.rating, Math.min(99, p.potential ?? Math.min(98, p.rating + upside)));
  return p.potential === potential ? p : {...p, potential};
}
export function developPlayer(raw: Player, workload: number): Player {
  const p = ensurePotential(raw);
  const peak = p.pos === "GOL" ? 31 : 28;
  if (p.age >= peak || p.rating >= p.potential! || p.injured) return p;
  const ageFactor = p.age <= 19 ? 1.5 : p.age <= 23 ? 1.1 : 0.55;
  const xp = (p.developmentXP ?? 0) + Math.max(0, workload) * ageFactor;
  const gain = Math.min(p.potential! - p.rating, Math.floor(xp / 100));
  const rating = p.rating + gain;
  return {...p, rating, developmentXP: rating === p.potential ? 0 : xp - gain * 100, value: gain ? playerValue(rating,p.age,p.potential) : p.value};
}
export function agePlayer(raw: Player): Player {
  const p = ensurePotential(raw);
  const declineAge = p.pos === "GOL" ? 35 : 32;
  const age = p.age + 1;
  const rating = Math.max(1, p.rating - (age >= declineAge ? (age >= declineAge + 3 ? 2 : 1) : 0));
  return {...p, age, rating, value:playerValue(rating,age,p.potential)};
}

const LAYOUT: Pos[] = ["GOL", "GOL", "DEF", "DEF", "DEF", "DEF", "DEF", "DEF", "MEI", "MEI", "MEI", "MEI", "MEI", "MEI", "ATA", "ATA", "ATA", "ATA", "ATA", "DEF", "MEI", "GOL"];

export function generateSquad(clubId: string, rating: number, salt = "s1"): Player[] {
  const r = seeded(`${clubId}:${salt}`);
  return LAYOUT.map((pos, i) => {
    const starter = i < 19;
    const rt = Math.round(rating - (starter ? 6 : 12) + r() * (starter ? 11 : 9));
    const age = 18 + Math.floor(r() * 16);
    const player: Player = {
      id: `${clubId}-${salt}-${i}`, clubId, pos, age, rating: rt,
      name: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`,
      value: playerValue(rt, age), wage: playerWage(rt),
    };
    return ensurePotential(applyTraits(player, `traits:${clubId}:${salt}:${i}`));
  });
}

export function mapApiPos(p?: string): Pos {
  const u = (p ?? "").toLowerCase();
  if (u.startsWith("goal")) return "GOL";
  if (u.startsWith("def")) return "DEF";
  if (u.startsWith("att") || u.startsWith("for")) return "ATA";
  return "MEI";
}

export function squadFromApi(clubId: string, rating: number, api: { id: number | string; name: string; position?: string; age?: number | null }[]): Player[] {
  const r = seeded(`${clubId}:api`);
  return api.slice(0, 32).map((a) => {
    const age = a.age ?? 24;
    const rt = Math.round(rating - 7 + r() * 11 - (age < 20 ? 4 : 0));
    const player: Player = { stamina: Math.max(50, Math.min(99, Math.round(65 + (rt - 60) * 0.55 + (r() * 18 - 9)))), id: `${clubId}-api-${a.id}`, apiId: Number(a.id), clubId, name: a.name, ...parsePosition(a.position), age, ageUnknown: a.age == null, rating: rt, value: playerValue(rt, age), wage: playerWage(rt), real: true };
    return ensurePotential(applyTraits(player, `traits-api:${clubId}:${a.id}`));
  });
}

// ---------- calendar ----------
export function makeFixtures(seed: string, clubIds?: string[]): Fixture[] {
  const ids = [...(clubIds?.length ? clubIds : dataPackClubCatalog().map((c) => c.id))];
  const r = seeded(seed);
  for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [ids[i], ids[j]] = [ids[j]!, ids[i]!]; }
  const n = ids.length;
  const rounds: [string, string][][] = [];
  const arr = [...ids];
  for (let rd = 0; rd < n - 1; rd++) {
    const games: [string, string][] = [];
    for (let i = 0; i < n / 2; i++) {
      const a = arr[i]!, b = arr[n - 1 - i]!;
      games.push(rd % 2 === 0 ? [a, b] : [b, a]);
    }
    rounds.push(games);
    arr.splice(1, 0, arr.pop()!);
  }
  const all = [...rounds, ...rounds.map((g) => g.map(([a, b]) => [b, a] as [string, string]))];
  const start = new Date("2026-01-18T00:00:00Z");
  return all.flatMap((games, rd) => {
    const d = new Date(start);
    d.setUTCDate(start.getUTCDate() + Math.floor(rd * 3.5));
    const date = d.toISOString().slice(0, 10);
    return games.map(([home, away]): Fixture => ({ round: rd + 1, date, home, away, division: "A", competition: "league", scheduleSource: "simulated" }));
  });
}

// ---------- table ----------
export type Row = { clubId: string; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; form: ("V" | "E" | "D")[] };
export const DEFAULT_TIEBREAKERS=["wins","goalDifference","goalsFor"] as const;
export const IMPLEMENTED_TIEBREAKERS=["wins","goalDifference","goalsFor","awayWins","headToHeadPoints","headToHeadGoalDifference","headToHeadAwayGoals"] as const;
type TableRules=Pick<import('./datapack').CompetitionRules,"points"|"tiebreakers">;
export function computeTable(fixtures: Fixture[], ids?: string[], rules?:TableRules): Row[] {
  const participants = (ids ?? (fixtures.length ? [...new Set(fixtures.flatMap(f => [f.home, f.away]))] : CLUBS.map(c => c.id))).filter(id=>id!=="BYE");
  const rows = new Map<string, Row>(participants.map(id => [id, { clubId: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] }]));
  const [win,draw,loss]=rules?.points??[3,1,0];
  const played=fixtures.filter(f=>f.hg!=null&&f.ag!=null&&rows.has(f.home)&&rows.has(f.away)).sort((a,b)=>a.date.localeCompare(b.date));
  const awayWins=new Map<string,number>();
  for (const f of played) {
    const h = rows.get(f.home)!, a = rows.get(f.away)!;
    const hg=f.hg!,ag=f.ag!;
    h.p++; a.p++; h.gf += hg; h.ga += ag; a.gf += ag; a.ga += hg;
    if (hg > ag) { h.w++; h.pts += win; a.l++;a.pts+=loss; h.form.push("V"); a.form.push("D"); }
    else if (hg < ag) { a.w++; a.pts += win; h.l++;h.pts+=loss; awayWins.set(f.away,(awayWins.get(f.away)??0)+1);h.form.push("D"); a.form.push("V"); }
    else { h.d++; a.d++; h.pts+=draw; a.pts+=draw; h.form.push("E"); a.form.push("E"); }
  }
  const names=new Map(dataPackClubCatalog().map(c=>[c.id,c.name]));
  const fallback=(x:Row,y:Row)=>(names.get(x.clubId)??clubById(x.clubId).name).localeCompare(names.get(y.clubId)??clubById(y.clubId).name)||x.clubId.localeCompare(y.clubId);
  const criteria=["points",...(rules?.tiebreakers?.length?rules.tiebreakers:DEFAULT_TIEBREAKERS)];
  const partition=(group:Row[],index:number,headGroup?:Set<string>):Row[]=>{
    if(group.length<2)return group;
    if(index>=criteria.length)return [...group].sort(fallback);
    const criterion=criteria[index]!;
    const direct=criterion.startsWith("headToHead");
    // Consecutive head-to-head criteria use the same mini-table of clubs tied at entry.
    const tied=direct?(headGroup??new Set(group.map(r=>r.clubId))):undefined;
    const mini=new Map<string,{pts:number;gd:number;away:number}>();
    if(tied)for(const f of played){
      if(!tied.has(f.home)||!tied.has(f.away))continue;
      const h=mini.get(f.home)??{pts:0,gd:0,away:0},a=mini.get(f.away)??{pts:0,gd:0,away:0};
      const hg=f.hg!,ag=f.ag!;
      h.pts+=hg>ag?win:hg===ag?draw:loss;a.pts+=ag>hg?win:hg===ag?draw:loss;
      h.gd+=hg-ag;a.gd+=ag-hg;a.away+=ag;mini.set(f.home,h);mini.set(f.away,a);
    }
    const value=(r:Row)=>{
      switch(criterion){
        case "points":return r.pts;case "wins":return r.w;case "goalDifference":return r.gf-r.ga;case "goalsFor":return r.gf;case "awayWins":return awayWins.get(r.clubId)??0;
        case "headToHeadPoints":return mini.get(r.clubId)?.pts??0;case "headToHeadGoalDifference":return mini.get(r.clubId)?.gd??0;case "headToHeadAwayGoals":return mini.get(r.clubId)?.away??0;
        default:return 0;
      }
    };
    const buckets=new Map<number,Row[]>();
    for(const r of group){const v=value(r);const same=buckets.get(v)??[];same.push(r);buckets.set(v,same);}
    return [...buckets].sort(([a],[b])=>b-a).flatMap(([,bucket])=>partition(bucket,index+1,tied));
  };
  return partition([...rows.values()].map(r=>({...r,form:r.form.slice(-5)})),0);
}

// ---------- strength ----------
export function bestEleven(squad:Player[],formation:CareerV2["formation"]="4-3-3"){return chooseFormation(squad,formation);}
/** One lineup source for quick matches, minutes and formation strength. */
export function disciplineKey(f:Fixture|undefined){return f?.competitionId??(f?.competition==="cup"?"cup":f?.division??"A");}
export function eligiblePlayers(c:CareerV2):Player[]{
  const key=disciplineKey(nextFixture(c));
  return c.squad.filter(p=>!p.injured&&!(p.discipline?.[key]?.ban)&&registrationEligible(c,p,nextFixture(c)));
}
export function matchEleven(c: CareerV2): Player[] {
  const eligible=eligiblePlayers(c);
  const manual=[...new Set(c.lineupIds??[])].map(id=>eligible.find(p=>p.id===id)).filter((p):p is Player=>!!p);
  return manual.length===11?manual:bestEleven(eligible,c.formation);
}
/** Generic simulated discipline: one match after a red or three accumulated yellows. */
export function applyDiscipline(p:Player,key:string,cards?:{yellow:boolean;red:boolean}):Player{
 const prior=p.discipline?.[key]??{yellow:0,ban:0};
 let yellow=prior.yellow,ban=Math.max(0,prior.ban-1);
 if(cards?.red){ban=Math.max(ban,1);}
 else if(cards?.yellow){yellow++;if(yellow>=3){yellow=0;ban=Math.max(ban,1);}}
 if(!p.discipline&&!cards)return p;
 return {...p,discipline:{...p.discipline,[key]:{yellow,ban}}};
}
export function matchLineStrength(xi: Player[], formation: CareerV2["formation"]) {
  const shape=formationSlots(formation);
  const d=shape.filter(s=>s.group==="DEF").length,m=shape.filter(s=>s.group==="MEI").length,a=shape.filter(s=>s.group==="ATA").length;
  const average=(pos:Pos,fallback:number)=>{
    const slots=formationSlots(formation);
    const players=xi.map((p,i)=>({p,slot:slots[i]})).filter(x=>x.slot?.group===pos);
    return players.length?players.reduce((sum,{p,slot})=>{const a=playerAttributes(p);const skill=pos==="GOL"?(a.reflexes+a.handling)/2:pos==="ATA"?(a.finishing+a.control)/2:pos==="DEF"?(a.tackling+a.positioning)/2:(a.passing+a.vision)/2;return sum+p.rating*.7+skill*.3-(slot?roleFit(p,slot)*.55:0)-((100-(p.energy??100))*.075)-fatigue(p)*.075+((p.traits?.morale??70)-70)*.035;},0)/players.length:fallback-12;
  };
  const avg=xi.length?xi.reduce((sum,p)=>sum+p.rating,0)/xi.length:60;
  return {attack:average("ATA",avg)*0.65+average("MEI",avg)*0.35+(a-2)*4+(m-4)*0.5,defense:average("DEF",avg)*0.65+average("GOL",avg)*0.25+average("MEI",avg)*0.1+(d-4)*4,overall:avg};
}
export const teamRating = (squad: Player[], formation?: CareerV2["formation"]) => {
  const xi = bestEleven(squad, formation);
  return xi.length ? Math.round(xi.reduce((s, p) => s + p.rating, 0) / xi.length) : 60;
};

export function aiSquad(career: CareerV2, clubId: string, date=career.date) {
  const stored = career.otherSquads?.[clubId];
  const clubName=careerClub(career,clubId).name;
  if (stored) return stored.filter(p => p.clubId === clubId&&!isRetired(career,p)).map(p=>conditionAt(career,ensurePotential(ensureTraits(repairPlayerValue(verifiedPosition(p,clubName,career.season)))),date));
  const imported = dataPackSquad(clubId),packed=imported.length?imported:brasil2026Squad(clubId);
  const source=packed.length?packed:generateSquad(clubId,clubById(clubId).rating);
  return source.filter(p=>!career.transferredIn.includes(p.id)&&!isRetired(career,p)).map(p=>conditionAt(career,ageUnstoredPlayer(career,ensurePotential(ensureTraits(verifiedPosition(p,clubName,career.season)))),date));
}
export function aiRating(career: CareerV2, clubId: string) {
  return teamRating(aiSquad(career, clubId));
}

// ---------- create ----------
export function createCareer(manager: string, clubId: string, apiSquad?: Player[]): CareerV2 {
  const worldCatalog = dataPackClubCatalog();
  const importedCompetitions = dataPackCompetitionCatalog();
  const club = worldCatalog.find(x => x.id === clubId) ?? clubById(clubId);
  const selectedLeague = importedCompetitions.find(comp => comp.type === "league" && comp.teamIds.includes(clubId));
  const hasCareerLeague = !!selectedLeague;
  const fallbackDirectory = hasCareerLeague ? [] : dataPackClubDirectory();
  const selectedDirectoryEntry = fallbackDirectory.find(entry => entry.id === clubId);
  const sameDivision = selectedDirectoryEntry?.division
    ? fallbackDirectory.filter(entry => entry.country === selectedDirectoryEntry.country && entry.division === selectedDirectoryEntry.division)
    : [];
  // Sem divisão identificada, não transformar um país inteiro do DataPack em uma liga gigante.
  const fallbackIds = sameDivision.length >= 2
    ? sameDivision.map(entry => entry.id)
    : worldCatalog.map(entry => entry.id);
  const fallbackLeagueIds = [clubId, ...fallbackIds.filter(id => id !== clubId)].slice(0, 24);
  const importedSquad = dataPackSquad(clubId);
  const packedSquad = brasil2026Squad(clubId);
  const rawSquad = importedSquad.length >= 11 ? importedSquad : (packedSquad.length >= 16 ? packedSquad : (apiSquad && apiSquad.length >= 16 ? apiSquad : generateSquad(clubId, club.rating)));
  const squad = rawSquad.map(p=>verifiedPosition(p,club.name,"2026")).map(repairPlayerValue).map(ensurePotential).map(p => ({ ...p, stamina: p.stamina ?? Math.max(50, Math.min(99, Math.round(65 + (p.rating - 60) * 0.55 + (seeded("stamina:" + p.id)() * 18 - 9)))), energy: p.energy ?? 100 }));
  const base: CareerV2 = {
    version: 2, positionRevision:4, manager, clubId, season: "2026", date: "2026-01-05", balance: club.budget, consumables: { boost: 2, medicalKit: 2 },
    squad, otherSquads: {}, fixtures: hasCareerLeague ? [] : makeFixtures(`${clubId}:${manager}:2026`, fallbackLeagueIds), market: [], offers: [], news: [],
    transferredIn: [], transferredOut: [], formation: "4-3-3",
    debt: startingDebt(clubId, club.debt).value, stadium: { capacity: validCapacity(club.capacity), ticketPrice: 60, level: 1 }, sponsors: initialSponsors(clubId), sponsorOffers: [], staff: DEFAULT_STAFF.map(s => ({ ...s, hiredAt: "2026-01-05" })), ledger: [],
  };
  base.finance = createFinance(base);
  base.market = refreshMarket(base, "2026-01-05");
  base.news = [{ id: "welcome", date: base.date, kind: "info", title: `${manager} é o novo técnico do ${club.name}!`, body: `A diretoria espera brigar na parte de cima da tabela. Orçamento disponível: ${money(club.budget)}.` }];
  return base;
}

export function refreshMarket(career: CareerV2, date: string): Player[] {
  const r = seeded(`market:${date}`);
  const pool: Player[] = [];
  for (const c of CLUBS) {
    if (c.id === career.clubId) continue;
    const sq = aiSquad(career, c.id);
    for (let i = 0; i < 2; i++) pool.push(sq[Math.floor(r() * sq.length)]!);
  }
  for (const club of career.worldClubs ?? []) {
    if (CLUBS.some(x => x.id === club.id)) continue;
    pool.push(...(career.otherSquads?.[club.id] ?? []).filter(p => !career.loans?.some(l => l.playerId === p.id)));
  }
  pool.push(...internationalMarket(career));
  // Keep watched players visible while their club still owns them.
  for(const watched of career.marketWatchlist??[]){
    const previous=career.market.find(p=>p.id===watched.playerId);
    if(previous&&previous.clubId!==career.clubId){
      const p=previous.clubId==="livre"?previous:aiSquad(career,previous.clubId).find(x=>x.id===previous.id);
      if(p)pool.push(p);
    }
  }
  // Keep active negotiations visible even when weekly scouting refreshes the market.
  for(const deal of career.negotiations??[]){
    if(!negotiationActive(deal,date))continue;
    const p=negotiationPlayer(career,deal);if(p)pool.push(p);
  }
  // Retain actual released players across weekly scouting refreshes.
  const released=new Set((career.transferHistory??[]).filter(t=>t.kind==='release').map(t=>t.playerId));
  pool.push(...career.market.filter(p=>p.clubId==='livre'&&released.has(p.id)));
  // free agents
  for (let i = 0; i < 6; i++) {
    const pos = (["GOL", "DEF", "MEI", "ATA"] as Pos[])[Math.floor(r() * 4)]!;
    const age = 27 + Math.floor(r() * 8); const rt = 64 + Math.floor(r() * 12);
    const player: Player = { id: `fa-${date}-${i}`, clubId: "livre", pos, age, rating: rt, value: 0, wage: playerWage(rt), name: `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}` };
    pool.push(applyTraits(player, `traits-fa:${date}:${i}`));
  }
  return [...new Map(pool.filter(p => p && !isRetired(career,p) && !career.squad.some(x => x.id === p.id) && !career.loans?.some(l => l.playerId === p.id)).map((p) => [p.id, p])).values()].sort((a, b) => b.rating - a.rating);
}

export const money = (v: number) => {
  if(!Number.isFinite(v))return "—";
  const a=Math.abs(v);
  const s=a>=1_000_000?`R$ ${(a/1_000_000).toLocaleString("pt-BR",{maximumFractionDigits:1})} mi`:a>=1000?`R$ ${(a/1000).toLocaleString("pt-BR",{maximumFractionDigits:1})} mil`:`R$ ${a.toLocaleString("pt-BR",{maximumFractionDigits:2})}`;
  return v<0?"-"+s:s;
};

// ---------- flow ----------
export const nextFixture = (c: CareerV2) => {
 let best:Fixture|undefined;
 for(const rows of [c.fixtures,c.seasonState?.cup??[],...Object.values(c.seasonState?.competitionFixtures??{})])for(const f of rows){
   if(f.hg!=null||(f.home!==c.clubId&&f.away!==c.clubId))continue;
   if(!best||f.date<best.date||(f.date===best.date&&f.competition!=="cup"))best=f;
 }
 return best;
};
export const currentRound = (c: CareerV2) => leagueFixtures(c).filter(f => f.hg == null && (f.home === c.clubId || f.away === c.clubId)).sort((a,b) => a.date.localeCompare(b.date))[0]?.round ?? 39;

export function addDays(date: string, n: number) { const d = new Date(`${date}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }

/** Advance one day. Blocked on match day until the match is played. */
export function* advanceDaySteps(c: CareerV2, inPlace = false): Generator<void,{career:CareerV2;blocked?:string}> {
  let nf = nextFixture(c);
  if(isUnemployed(c)){let guard=0;while(nf&&c.date>=nf.date&&guard++<12){const r=simulateUserFixture(c);const played=yield* completeRoundSteps(c,r.homeGoals,r.awayGoals,r.goals,brDay(),undefined,undefined,r.savedReport,false);if(played===c)break;c=played;nf=nextFixture(c);}}
  if (nf && c.date >= nf.date) return { career: c, blocked: "Hoje é dia de jogo! Jogue a partida para continuar." };
  const next: CareerV2 = inPlace ? c : structuredClone(c);
  next.date = addDays(c.date, 1);
  next.squad = next.squad.map(p => p.injured
    ? { ...medicalDay(p,next), energy: dailyEnergy(p,protectedTraining(p,next)?"recovery":next.trainingIntensity) }
    : { ...p, energy: dailyEnergy(p,protectedTraining(p,next)?"recovery":next.trainingIntensity) });
  const weekday = new Date(next.date+"T00:00:00Z").getUTCDay();
  if(weekday===1)next.squad=next.squad.map(p=>{if(!p.traits||p.traits.adaptation>=90)return p;const peers=p.nationality?next.squad.filter(x=>x.id!==p.id&&x.nationality===p.nationality).length:0;return {...p,traits:{...p.traits,adaptation:Math.min(90,p.traits.adaptation+(peers?4:2)),chemistry:Math.min(90,p.traits.chemistry+1)}};});
  next.squad=next.squad.map(p=>({...p,fatigue:recoveryLoad(p,protectedTraining(p,next)?"recovery":next.trainingIntensity,weekday>=1&&weekday<=5)}));
  if (weekday >= 1 && weekday <= 5) next.squad = next.squad.map(p=>{
    if(p.injured || (p.energy??100)<50)return ensurePotential(p);
    const focus=next.trainingFocus?.includes(p.id)??false;
    const load=protectedTraining(p,next)?'recovery':next.trainingIntensity??'normal';
    if(load==='recovery'&&!focus)return p;
    const minutes=load==='recovery'?30:load==='high'?(focus?90:60):(focus?75:45);
    const energy=Math.max(0,(p.energy??100)-(load==='high'?2:0));
    return developPlayer({...p,energy,trainingMinutes:(p.trainingMinutes??0)+minutes,trainingSessions:(p.trainingSessions??0)+1},(focus?7:3)*(load==='high'?1.2:load==='recovery'?0.5:1));
  });
  if (weekday === 1) for (const [id,players] of Object.entries(next.otherSquads ?? {})) next.otherSquads![id] = players.map(p=>developPlayer(p,10));
  tickFacilities(next);inspectManagedVenues(next);tickOperations(next);
  yield* simulateDueSteps(next,next.date);
  processMarketDay(next);
  const r = seeded(`day:${next.date}:${c.clubId}`);
  processFinanceDay(next); // wages, staff, sponsors, upkeep, installments and interest
  tickClubLife(next,careerClub(next,next.clubId).rating);
  tickMembership(next);tickProperty(next);tickInstitution(next);tickProfession(next);tickArchivedClubs(next);tickNationalCareer(next);if(next.date.endsWith("-01"))trimWorldCondition(next);
  tickClubPlan(next);
  processAcademyDay(next); // youth training, scouting, youth competitions and yearly intake
  if (next.stadium.building && next.date >= next.stadium.building.until) {
    next.stadium.capacity += next.stadium.building.seats; next.stadium.level += 1;
    next.news.unshift({ id: `stad-${next.date}`, date: next.date, kind: "info", title: "Obra concluída no estádio!", body: `Capacidade agora: ${next.stadium.capacity.toLocaleString("pt-BR")} lugares.` });
    delete next.stadium.building;
  }
  next.sponsorOffers = next.sponsorOffers.filter((o) => o.expires >= next.date);
  if (r() < 0.12) addSponsorOffer(next, r);
  // expire offers
  next.offers = next.offers.filter((o) => o.expires >= next.date);
  // AI offer for one of your players
  if (r() < 0.22 && next.squad.length > 18) {
    const targets=next.squad.filter(p=>!next.loans?.some(l=>l.playerId===p.id)&&!next.offers.some(o=>o.playerId===p.id));
    const candidates=dataPackClubCatalog().filter(x=>x.id!==c.clubId);
    const buyer=candidates[Math.floor(r()*candidates.length)];
    if(buyer){const cash=next.aiBalances?.[buyer.id]??buyer.budget;const roster=aiSquad(next,buyer.id);
      const ranked=targets.map(p=>{const asking=next.marketSaleList?.find(x=>x.playerId===p.id)?.asking;const fee=Math.max(1,Math.round(Math.min(asking??p.value,p.value*1.15)*(.92+r()*.18)));return {p,fee,score:buyerUtility(roster,p,cash,fee)+(asking!=null?12:0)};}).filter(x=>x.score>=48).sort((a,b)=>b.score-a.score);
      const target=ranked[0];if(target){const o:Offer={id:"of-"+next.date+"-"+target.p.id,playerId:target.p.id,fromClub:buyer.id,fee:target.fee,expires:addDays(next.date,3)};next.offers.unshift(o);next.news.unshift({id:o.id,date:next.date,kind:"offer",title:"Proposta do "+buyer.name,body:buyer.name+" busca reforço para "+target.p.pos+" e oferece "+money(o.fee)+" por "+target.p.name+". Prazo: 3 dias."});}
    }
  }
  if (new Date(`${next.date}T00:00:00Z`).getUTCDay() === 1) next.market = refreshMarket(next, next.date);
  next.news = next.news.slice(0, 40);
  return { career: next };
}

export function advanceDay(c:CareerV2,inPlace=false):{career:CareerV2;blocked?:string}{
  const steps=advanceDaySteps(c,inPlace);let step=steps.next();while(!step.done)step=steps.next();return step.value;
}
const yieldToUI=()=>new Promise<void>(resolve=>setTimeout(resolve,0));
export type SeasonFinishProgress={date:string;remaining:number;days:number;percent:number};
export async function advanceToSeasonEndAsync(c:CareerV2,onProgress:(p:SeasonFinishProgress)=>void=()=>{},onCheckpoint?:(c:CareerV2)=>Promise<unknown>):Promise<{career:CareerV2;error?:string}>{
 let next=structuredClone(c),days=0;
 const remaining=()=>allFixtures(next).filter(f=>f.hg==null||f.ag==null).length;
 const total=Math.max(1,remaining());let percent=0,lastYield=performance.now();
 const report=()=>{const left=remaining();percent=Math.max(percent,Math.min(99,Math.floor((1-left/total)*100)));onProgress({date:next.date,remaining:left,days,percent});};
 report();await yieldToUI();
 while(!nextFixture(next)&&!seasonFinished(next)&&days<730){
   // If every known match is complete, try drawing the next phase once.
   // No dates can resolve an incomplete bracket with zero pending games.
   if(!remaining()){
     progressCup(next);
     if(seasonFinished(next)||nextFixture(next))break;
     if(!remaining())return {career:next,error:"Uma competição não conseguiu gerar a próxima fase. Seu progresso foi preservado."};
   }
   const steps=advanceDaySteps(next,true);let step=steps.next();
   while(!step.done){
     if(performance.now()-lastYield>=12){await yieldToUI();lastYield=performance.now();}
     step=steps.next();
   }
   next=step.value.career;if(step.value.blocked)break;days++;
   report();await yieldToUI();lastYield=performance.now();
   if(onCheckpoint&&days%14===0)await onCheckpoint(next);
 }
 const finished=seasonFinished(next)||!!nextFixture(next);
 if(finished)onProgress({date:next.date,remaining:remaining(),days,percent:100});
 return {career:next,...(!finished?{error:"Ainda existem competições pendentes. O progresso foi salvo; confira o calendário."}:{})};
}
export function advanceToSeasonEnd(c:CareerV2):CareerV2 {
  let next=structuredClone(c);
  for(let day=0;day<730&&!seasonFinished(next)&&!nextFixture(next);day++){
    const result=advanceDay(next,true);if(result.blocked)break;next=result.career;
  }
  return next;
}
export type CalendarProgress={date:string;remaining:number;days:number;percent:number};
export async function advanceCalendarPaced(c:CareerV2,mode:"day"|"match",options:{onProgress?:(p:CalendarProgress)=>void;onCheckpoint?:(c:CareerV2)=>Promise<unknown>;shouldStop?:()=>boolean;wait?:(ms:number)=>Promise<void>}={}):Promise<{career:CareerV2;blocked?:string}>{
 let next=structuredClone(c),days=0,lastYield=performance.now();
 const distance=()=>{const f=nextFixture(next);return f?Math.max(0,Math.round((Date.parse(f.date)-Date.parse(next.date))/86400000)):0;};
 const startDistance=Math.max(1,mode==="day"?1:distance());
 const report=()=>options.onProgress?.({date:next.date,remaining:mode==="day"?Math.max(0,1-days):distance(),days,percent:Math.min(100,Math.floor(days/startDistance*100))});
 const wait=options.wait??waitForUI;
 report();await yieldToUI();
 if(mode==="match"&&!nextFixture(next))return {career:next};
 while(days<(mode==="day"?1:400)&&!options.shouldStop?.()){
   const target=nextFixture(next);
   if(mode==="match"&&(!target||next.date>=target.date))break;
   const began=performance.now(),steps=advanceDaySteps(next,true);let step=steps.next();
   while(!step.done){if(performance.now()-lastYield>=12){await yieldToUI();lastYield=performance.now();}step=steps.next();}
   if(step.value.blocked)return step.value;
   next=step.value.career;days++;report();
   if(options.onCheckpoint&&days%7===0)await options.onCheckpoint(next);
   await wait(Math.max(0,CALENDAR_DAY_MS-(performance.now()-began)));
   lastYield=performance.now();
 }
 return {career:next};
}
export function advanceToMatch(c: CareerV2) {
  let cur = structuredClone(c); let guard = 0;
  while(guard++<400){const target=nextFixture(cur)?.date;if(!target||cur.date>=target)break;const r=advanceDay(cur,true);if(r.blocked)break;cur=r.career;}
  return cur;
}

/** Record the user's match and simulate every other game of that round. */
function* completeRoundSteps(c: CareerV2, hg: number, ag: number, goals?: Goal[], today: string = brDay(), playedMinutes?: Record<string,number>, cards?:MatchDiscipline, report?:import('./match-report').MatchReport,advanceAfter=true):Generator<void,CareerV2> {
  const nf = nextFixture(c);
  if (!nf) return c;
  const next: CareerV2 = structuredClone(c);
  if (c.date < nf.date || !Number.isInteger(hg) || !Number.isInteger(ag) || hg < 0 || ag < 0) return c;
  const target = allFixtures(next).find(f => f.hg == null && f.ag == null && f.home === nf.home && f.away === nf.away && f.round === nf.round && f.competition === nf.competition && f.competitionId === nf.competitionId && f.id === nf.id);
  if (!target) return c;
  recordFixture(next, target, hg, ag, goals,playedMinutes);
  if(report)target.report=structuredClone(report);
  const starters = new Set(matchEleven(c).map(p=>p.id));
  const won = nf.home === c.clubId ? hg > ag : ag > hg;
  next.squad = next.squad.map(p=>{
    const minutes=Math.max(0,Math.min(90,Math.round(playedMinutes ? (playedMinutes[p.id]??0) : starters.has(p.id)?90:0)));
    const updated={...applyDiscipline(ensureTraits(p),disciplineKey(nf),cards?.[p.id]),minutesPlayed:(p.minutesPlayed??0)+minutes};
    if(updated.traits&&minutes){const result=hg===ag?'draw':won?'win':'loss';updated.traits={...updated.traits,morale:Math.max(15,Math.min(100,updated.traits.morale+moraleDelta(result,updated.traits.personality)*.45)),chemistry:Math.min(99,updated.traits.chemistry+.15*minutes/90),experience:Math.min(99,updated.traits.experience+.08*minutes/90)};}
    if(minutes)updated.fatigue=matchLoad(p,minutes);
    if(!playedMinutes&&minutes){updated.energy=quickMatchEnergy(p,minutes,next.teamTactics?.pressing==="alta"?2:next.teamTactics?.pressing==="baixa"?0:1);if(!updated.injured&&seeded("match-injury:"+nf.date+":"+nf.home+":"+nf.away+":"+p.id)()<injuryProbability(updated,minutes)*pitchEffects(next,nf).risk*medicalRisk(updated,next)){Object.assign(updated,classifyInjury({...updated,injured:true},nf.date,"quick"));next.news.unshift({id:"medical-"+nf.date+"-"+p.id,date:next.date,kind:"info",title:"Lesão: "+p.name,body:(updated.medical?INJURY_LABEL[updated.medical.kind]+". ":"")+"Departamento médico estima "+updated.injuryDays+" dias de recuperação."});}}
    return minutes?developPlayer(updated,(won?8:6)*minutes/90):ensurePotential(updated);
  });
  yield* simulateDueSteps(next, nf.date);
  progressCup(next);
  const isHome = nf.home === c.clubId;
  const my = isHome ? hg : ag, opp = isHome ? ag : hg;
  next.buxDaily = trackMatch(next.buxDaily, today, { my, opp, cup: nf.competition === 'cup' });
  const club = careerClub(c,c.clubId);
  const gate = isHome ? gateIncome(c,nf) : null;
  if(gate)target.gate=gate;
  const award = my > opp ? 1_200_000 : my === opp ? 500_000 : 200_000;
  book(next, "premiacao", `Premiação · rodada ${nf.round}`, award);
  if (gate) book(next, "bilheteria", `Bilheteria · ${gate.attendance.toLocaleString("pt-BR")} torcedores`, gate.income);
  if (my > opp) for (const s of next.sponsors) if (s.bonusWin) book(next, "bonus_patrocinio", `Bônus por vitória · ${s.company}`, s.bonusWin);
  const prize = award + (gate?.income ?? 0);
  const oppClub = careerClub(c,isHome ? nf.away : nf.home);
  if(nf.home!=="BYE"&&nf.away!=="BYE"){const minutes=playedMinutes??Object.fromEntries([...starters].map(id=>[id,90]));recordClubLife(next,my,opp,minutes,club.rating,oppClub.rating);recordProfessionalMatch(next,my>opp,my===opp);trackDressingRoom(next,target,minutes,Object.fromEntries(matchEleven(c).map((p,i)=>[p.id,formationSlots(c.formation)[i]?.group??p.pos])));}
  next.news.unshift({ id: `res-${nf.id ?? `${nf.competitionId ?? nf.competition}-${nf.round}-${nf.home}-${nf.away}`}`, date: next.date, kind: "result", title: `${my > opp ? "Vitória" : my === opp ? "Empate" : "Derrota"}: ${club.short} ${my} x ${opp} ${oppClub.short}`, body: `Rodada ${nf.round} · ${nf.competitionName ?? (nf.competition === "cup" ? "Copa" : "Liga")}.${gate ? ` Público: ${gate.attendance.toLocaleString("pt-BR")}.` : ""} Receita: ${money(prize)}.` });
  // Use the regular daily path so contracts, loans and salary charges cannot be skipped.
  if(!advanceAfter)return next;
  const day=yield* advanceDaySteps(next,true);return day.career;
}
export function completeRound(c:CareerV2,hg:number,ag:number,goals?:Goal[],today:string=brDay(),playedMinutes?:Record<string,number>,cards?:MatchDiscipline,report?:import('./match-report').MatchReport):CareerV2{
 const steps=completeRoundSteps(c,hg,ag,goals,today,playedMinutes,cards,report);let step=steps.next();while(!step.done)step=steps.next();return step.value;
}

export function calendarSimulationMaxDate(c:CareerV2):string{
 const latest=allFixtures(c).reduce((d,f)=>f.date>d?f.date:d,c.season+"-12-31");
 const limit=addDays(c.date,366);
 return latest<limit?latest:limit;
}
export type DateSimulationProgress=CalendarProgress&{matches:number;target:string;plannedMs:number};
type DateMatch={homeGoals:number;awayGoals:number;goals:Goal[];savedReport:import('./match-report').MatchReport};
export async function simulateUntilDate(c:CareerV2,target:string,simulate:(c:CareerV2)=>DateMatch,options:{onProgress?:(p:DateSimulationProgress)=>void;onCheckpoint?:(c:CareerV2)=>Promise<unknown>;shouldStop?:()=>boolean;wait?:(ms:number)=>Promise<void>}={}):Promise<{career:CareerV2;matches:number;stopped:boolean;error?:string}>{
 const total=calendarDistance(c.date,target);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(target)||!total||target>calendarSimulationMaxDate(c)||!Number.isFinite(Date.parse(target+"T12:00:00Z"))||new Date(target+"T12:00:00Z").toISOString().slice(0,10)!==target)return {career:c,matches:0,stopped:false,error:"Escolha uma data futura dentro do calendário desta temporada."};
 let next=structuredClone(c),matches=0,lastYield=performance.now(),lastSaveDay=0;
 const plannedMs=dateSimulationDuration(c.date,target),started=performance.now();
 const wait=options.wait??waitForUI,stop=()=>!!options.shouldStop?.();
 const report=(done=false)=>{const days=calendarDistance(c.date,next.date);options.onProgress?.({date:next.date,target,days,remaining:calendarDistance(next.date,target),matches,plannedMs,percent:done?100:Math.min(99,Math.floor(days/total*100))});};
 async function drain<T>(steps:Generator<void,T>){let step=steps.next();while(!step.done){if(performance.now()-lastYield>=12){await yieldToUI();lastYield=performance.now();}step=steps.next();}return step.value;}
 report();await yieldToUI();
 let guard=0;
 while(!stop()){
   const nf=nextFixture(next);
   if(nf&&nf.date<=next.date&&nf.date<=target){
     if(++guard>2000)return {career:next,matches,stopped:false,error:"Uma competição excedeu o limite de partidas. O progresso foi preservado."};
     const result=simulate(next);
     const played=await drain(completeRoundSteps(next,result.homeGoals,result.awayGoals,result.goals,brDay(),undefined,undefined,result.savedReport,false));
     if(played===next||nextFixture(played)===nf)return {career:next,matches,stopped:false,error:"Não foi possível registrar uma partida pendente."};
     next=played;matches++;report();
     if(options.onCheckpoint)await options.onCheckpoint(next);
     await yieldToUI();lastYield=performance.now();continue;
   }
   if(next.date>=target)break;
   const day=await drain(advanceDaySteps(next,true));
   if(day.blocked)return {career:next,matches,stopped:false,error:day.blocked};
   next=day.career;const days=calendarDistance(c.date,next.date);report();
   if(options.onCheckpoint&&days-lastSaveDay>=7){await options.onCheckpoint(next);lastSaveDay=days;}
   // Pace against the original budget, so processing time counts toward the
   // estimate instead of piling extra delays on a slow device.
   let delay=Math.max(0,started+plannedMs*days/total-performance.now());
   while(delay>0&&!stop()){const chunk=Math.min(delay,250);await wait(chunk);delay-=chunk;}
   await yieldToUI();lastYield=performance.now();
 }
 const stopped=stop();report(!stopped&&next.date===target);
 return {career:next,matches,stopped};
}

// ---------- transfers ----------
export function buyPlayer(c: CareerV2, playerId: string): { career: CareerV2; error?: string } {
  const p = c.market.find((x) => x.id === playerId);
  if (!p) return { career: c, error: "Jogador não está mais disponível." };
  if (c.squad.length >= 32) return { career: c, error: "Elenco cheio (máximo 32). Venda alguém primeiro." };
  const fee = p.clubId === "livre" ? 0 : Math.round(p.value * 1.1);
  if (fee > c.balance) return { career: c, error: `Saldo insuficiente. Precisa de ${money(fee)}.` };
  return transferPlayer(c, playerId, p.clubId, c.clubId, { kind: 'buy', fee, wage: p.wage, months: 24 });
}

export function sellPlayer(c: CareerV2, playerId: string, fee: number, toClub?: string): { career: CareerV2; error?: string } {
  if (c.squad.length <= 16) return { career: c, error: "Elenco mínimo de 16 jogadores." };
  const p = c.squad.find((x) => x.id === playerId);
  if (!p) return { career: c };
  const buyer = toClub ?? CLUBS.find(x => x.id !== c.clubId && aiSquad(c, x.id).length < 32 && (c.aiBalances?.[x.id] ?? x.budget) >= fee)?.id;
  if (!buyer) return { career: c, error: 'Nenhum clube comprador tem saldo ou vaga.' };
  return transferPlayer(c, playerId, c.clubId, buyer, { kind: 'buy', fee, wage: p.wage, months: 24 });
}


// ---------- finances ----------
export function ensureFields(c: CareerV2): CareerV2 {
  const formation=normalizeFormation(c.formation);
  if(formation!==c.formation)c={...c,formation,lineupIds:undefined,lineupPositions:undefined,...(c.teamTactics?{teamTactics:{...c.teamTactics,formation}}:{})};
  const club = careerClub(c,c.clubId);
  const next = initializeSeason({
    ...c,
    consumables: c.consumables ?? { boost: 2, medicalKit: 2 },
    debt: c.debt ?? club.debt,
    stadium: {...c.stadium,capacity:validCapacity(c.stadium?.capacity,club.capacity),ticketPrice:validTicketPrice(c.stadium?.ticketPrice),level:Math.max(1,Number(c.stadium?.level)||1)},
    sponsors: (c.sponsors ?? initialSponsors(c.clubId)).map(s => labelSponsor(c.clubId, s)),
    sponsorOffers: c.sponsorOffers ?? [],
    ledger: c.ledger ?? [],
    squad: c.squad.map(p => ensureTraits({ ...p, stamina: p.stamina ?? Math.max(50, Math.min(99, Math.round(65 + (p.rating - 60) * 0.55 + (seeded('stamina:' + p.id)() * 18 - 9)))), energy: p.energy ?? 100, contractUntil: p.contractUntil ?? addDays(c.date, 730) })),
    negotiations: c.negotiations ?? [], loans: c.loans ?? [], transferHistory: c.transferHistory ?? [], worldClubs: c.worldClubs ?? [], aiBalances: c.aiBalances ?? {}, staff: c.staff ?? DEFAULT_STAFF.map(s => ({ ...s, hiredAt: c.date })),
  });
  if(next.internationalMarketVersion!==1){
    const international=internationalMarket(next);
    next.market=[...new Map([...(next.market??[]),...international].map(p=>[p.id,p])).values()].sort((a,b)=>b.rating-a.rating);
    next.internationalMarketVersion=1;
  }
  const source=new Map<string,Player>(),savedPlayers=[...next.squad,...(next.market??[]),...Object.values(next.otherSquads??{}).flat(),...(next.negotiations??[]).flatMap(d=>d.playerSnapshot?[d.playerSnapshot]:[])];
  const wanted=new Set(savedPlayers.map(p=>p.id));
  const register=(p:Player)=>{if(!wanted.has(p.id))return;const previous=source.get(p.id);if(!previous||(!previous.role&&p.role)||previous.positionUnknown&&!p.positionUnknown)source.set(p.id,p);};
  for(const team of Object.values(BRASILEIRAO_2026))for(const p of team.players)register(p);
  for(const squad of Object.values(loadDataPack()?.squads??{}))for(const p of squad)if(wanted.has(p.id))register(restorePosition(p));
  const repair=(p:Player)=>{const original=source.get(p.id);const restored=repairPlayerValue(restorePosition(original&&!original.positionUnknown&&!p.positionVerified?{...p,pos:original.pos,role:original.role??(original.pos===p.pos?p.role:undefined),secondaryRoles:original.secondaryRoles??(original.pos===p.pos?p.secondaryRoles:undefined),positionSource:original.positionSource??p.positionSource,positionUnknown:false}:p));return verifiedPosition(restored,careerClub(next,original?.clubId??p.clubId).name,next.season);};
  next.squad=next.squad.map(repair);
  next.market=(next.market??[]).map(repair);
  if(next.otherSquads)next.otherSquads=Object.fromEntries(Object.entries(next.otherSquads).map(([id,players])=>[id,players.map(repair)]));
  if(next.negotiations)next.negotiations=next.negotiations.map(d=>d.playerSnapshot?{...d,playerSnapshot:repair(d.playerSnapshot)}:d);
  // Repair legacy automatic XIs once, then preserve future manual changes.
  if(next.positionRevision!==4){
    next.positionRevision=4;
    next.lineupIds=bestEleven(eligiblePlayers(next),next.formation).map(p=>p.id);
    next.teamTactics=next.teamTactics?{...next.teamTactics,playerInstructions:{}}:next.teamTactics;
  }
  if(next.lineupPositions)next.lineupPositions=Object.fromEntries(matchEleven(next).map((p,i)=>[p.id,formationSlots(next.formation)[i]!.point]));
  next.clubLife=clubLife(next,club.rating);
  next.dressingRoom=dressingRoom(next);
  academy(next); // older saves get an academy without touching anything else
  finance(next); // older saves: existing debt becomes an installment contract, nothing is reset
  return next;
}

/** Consome um Boost e recupera a energia de todo o elenco. */
export function useTeamBoost(c: CareerV2): { career: CareerV2; error?: string } {
  const stock = c.consumables ?? { boost: 2, medicalKit: 2 };
  if (stock.boost <= 0) return { career: c, error: "Você não tem Boost disponível." };
  const next = structuredClone(c);
  next.consumables = { ...stock, boost: stock.boost - 1 };
  next.squad = next.squad.map(p => ({ ...p, energy: 100 }));
  return { career: next };
}

/** Consome um Kit Médico e recupera todos os jogadores lesionados. */
export function useMedicalKit(c: CareerV2): { career: CareerV2; error?: string } {
  const stock = c.consumables ?? { boost: 2, medicalKit: 2 };
  const injured = c.squad.filter(p => p.injured);
  if (stock.medicalKit <= 0) return { career: c, error: "Você não tem Kit Médico disponível." };
  if (!injured.length) return { career: c, error: "Nenhum jogador está lesionado." };
  const next = structuredClone(c);
  next.consumables = { ...stock, medicalKit: stock.medicalKit - 1 };
  next.squad = next.squad.map(p => p.injured ? { ...p, injured: false, injuryDays:0, medical:p.medical?{...p.medical,recoveryUntil:addDays(c.date,14)}:undefined } : p);
  return { career: next };
}

/** Keeps the "real" badge only where the brand matches the IBOPE Repucom 2025 map. */
function labelSponsor(clubId: string, s: Sponsor): Sponsor {
  const map = SPONSOR_MAP_2025[clubId];
  const verified = !!map && ((s.slot === "Máster" && s.company === map.master) || (s.slot === "Material esportivo" && s.company === map.kit));
  return { ...s, real: verified, brandStatus: verified ? "pesquisa" : s.brandStatus === "pesquisa" ? "simulado" : s.brandStatus ?? "simulado", brandSource: verified ? "ibope-2025" : undefined, sector: s.sector ?? SPONSOR_COMPANIES.find(x => x.name === s.company)?.sector };
}

function initialSponsors(clubId: string): Sponsor[] {
  const club = clubById(clubId);
  const map = SPONSOR_MAP_2025[clubId];
  const r = seeded(`sp:${clubId}`);
  const scale = club.rating >= 80 ? 1 : club.rating >= 75 ? 0.6 : 0.35;
  const pick = () => SPONSOR_COMPANIES[Math.floor(r() * SPONSOR_COMPANIES.length)]!;
  const sleeve = pick();
  const masterName = map?.master ?? pick().name;
  const list: Sponsor[] = [
    { id: "sp-master", company: masterName, slot: "Máster", weekly: Math.round(1_500_000 * scale / 1000) * 1000, until: "2026-12-31", bonusWin: Math.round(45_000 * scale / 1000) * 1000, startedAt: "2025-01-01" },
    { id: "sp-kit", company: map?.kit ?? KIT_BRANDS[Math.floor(r() * KIT_BRANDS.length)]!, slot: "Material esportivo", weekly: Math.round(750_000 * scale / 1000) * 1000, until: "2027-12-31", startedAt: "2025-01-01" },
    { id: "sp-sleeve", company: sleeve.name, slot: "Manga", weekly: Math.round(120_000 * scale / 1000) * 1000, until: "2026-06-30", startedAt: "2025-01-01" },
  ];
  return list.map(s => labelSponsor(clubId, s));
}

export const SLOT_BASE: Record<SponsorSlot, number> = { "Máster": 1_500_000, "Material esportivo": 750_000, "Manga": 120_000, "Costas": 220_000, "Naming rights": 500_000, "Treinamento":140_000,"Placas":75_000,"CT naming rights":180_000 };

function pickSector(r: () => number) {
  const entries = Object.entries(SECTOR_WEIGHTS_2025);
  let roll = r() * entries.reduce((t, [, w]) => t + w, 0);
  for (const [sector, w] of entries) { roll -= w; if (roll <= 0) return sector; }
  return "Outros";
}

function addSponsorOffer(c: CareerV2, r: () => number) {
  const taken = new Set(c.sponsors.map((s) => s.slot));
  const slots = (Object.keys(SLOT_BASE) as SponsorSlot[]).filter(s=>!taken.has(s)&&!c.sponsorOffers.some(o=>o.slot===s));
  if(!slots.length)return;
  const slot = slots[Math.floor(r() * slots.length)]!;
  const pos = computeTable(leagueFixtures(c)).findIndex((x) => x.clubId === c.clubId) + 1;
  const prestige = (careerClub(c,c.clubId).rating - 60) / 25 + (pos > 0 && pos <= 6 ? 0.2 : 0)+(c.clubLife?.fans??65)/250+.08*Math.log10(Math.max(1,c.stadium.capacity)/10000);
  // Máster space is dominated by betting brands in 2025 (IBOPE Repucom); other spaces follow the sector mix.
  const sector = pickSector(r);
  const eligible=SPONSOR_COMPANIES.filter(x=>x.sector!=="Apostas");
  const matching=eligible.filter(x=>x.sector===sector);
  const pool=matching.length?matching:eligible;
  const selected=pool[Math.floor(r() * pool.length)]!;
  const company="Grupo Fictício "+["Horizonte","Atlântico","Estelar","Vértice","Aurora","Nexus","Meridiano","Ponte","Orbe","Pioneiro"][Math.floor(r()*10)]+" "+selected.sector;
  if (c.sponsors.some((s) => s.company === company) || c.sponsorOffers.some((o) => o.company === company)) return;
  const weekly = Math.round((SLOT_BASE[slot] * Math.max(0.25, prestige) * (0.8 + r() * 0.5)) / 1000) * 1000;
  const bonusWin = slot === "Máster" || slot === "Naming rights" ? Math.round(weekly * 0.03 / 1000) * 1000 : 0;
  const o: SponsorOffer = { id: `so-${c.date}-${slot}`, company, slot, sector, weekly, bonusWin, weeks: [52, 104, 156][Math.floor(r() * 3)]!, expires: addDays(c.date, 7) };
  c.sponsorOffers.unshift(o);
  c.news.unshift({ id: o.id, date: c.date, kind: "offer", title: `${company} quer patrocinar o clube`, body: `${slot}: ${money(weekly)}/semana por ${o.weeks} semanas${taken.has(slot) ? " (substitui o contrato atual)" : ""}. Proposta simulada. Veja em Clube › Patrocínio.` });
}

export function acceptSponsor(c: CareerV2, offerId: string): CareerV2 {
  const o = c.sponsorOffers.find((x) => x.id === offerId);
  if (!o||o.expires<c.date||c.sponsors.some(s=>s.slot===o.slot&&s.until>=c.date)) return c;
  const next = structuredClone(c);
  next.sponsors = next.sponsors.filter((s) => s.slot !== o.slot);
  next.sponsors.push({ id: `sp-${o.id}`, company: o.company, slot: o.slot, weekly: o.weekly, until: addDays(c.date, o.weeks * 7), sector: o.sector, bonusWin: o.bonusWin, startedAt: c.date, brandStatus: "simulado", real: false });
  next.sponsorOffers = next.sponsorOffers.filter((x) => x.id !== offerId);
  next.news.unshift({ id: `spok-${o.id}`, date: c.date, kind: "transfer", title: `Novo patrocínio: ${o.company}`, body: `${o.slot} · ${money(o.weekly)} por semana. Contrato simulado.` });
  return next;
}

/** One counter-proposal per offer: the company accepts +12% or walks away (deterministic per offer). */
export function counterSponsor(c: CareerV2, offerId: string): { career: CareerV2; accepted: boolean } {
  const o = c.sponsorOffers.find((x) => x.id === offerId);
  if (!o || o.countered) return { career: c, accepted: false };
  const next = structuredClone(c);
  const accepted = seeded(`counter:${o.id}:${c.clubId}`)() < 0.55;
  if (accepted) next.sponsorOffers = next.sponsorOffers.map((x) => x.id === offerId ? { ...x, weekly: Math.round(x.weekly * 1.12 / 1000) * 1000, countered: true } : x);
  else next.sponsorOffers = next.sponsorOffers.filter((x) => x.id !== offerId);
  return { career: next, accepted };
}

export const SPONSOR_EXIT_FEE = 0.25;
export function sponsorExitFee(c: CareerV2, s: Sponsor) {
  const weeks = Math.max(0, Math.ceil((Date.parse(`${s.until}T00:00:00Z`) - Date.parse(`${c.date}T00:00:00Z`)) / (7 * 86_400_000)));
  return Math.round(weeks * s.weekly * SPONSOR_EXIT_FEE);
}
export function cancelSponsor(c: CareerV2, sponsorId: string): { career: CareerV2; error?: string } {
  const s = c.sponsors.find((x) => x.id === sponsorId);
  if (!s) return { career: c, error: "Contrato não encontrado." };
  if (s.slot === "Material esportivo") return { career: c, error: "O contrato de material esportivo não pode ser rescindido no meio da temporada." };
  const fee = sponsorExitFee(c, s);
  if (fee > c.balance) return { career: c, error: `Multa rescisória de ${money(fee)} maior que o caixa.` };
  const next = structuredClone(c);
  next.sponsors = next.sponsors.filter((x) => x.id !== sponsorId);
  book(next, "multas", `Rescisão com ${s.company}`, -fee);
  return { career: next };
}

export const currentWeek = ledgerWeek;

export function payDebt(c: CareerV2, amount: number, debtId?: string): { career: CareerV2; error?: string } {
  return amortize(c, amount, debtId);
}

export function validCapacity(value:unknown,fallback=15000){
 const n=Number(value),f=Number(fallback);
 return Number.isFinite(n)&&n>=1000?Math.round(n):Number.isFinite(f)&&f>=1000?Math.round(f):15000;
}
export function validTicketPrice(value:unknown){const n=Number(value);return Number.isFinite(n)&&n>=10?Math.min(300,Math.round(n)):60;}
export function gateIncome(c: CareerV2,fixture?:Fixture) {
 const table=computeTable(leagueFixtures(c)),rank=table.findIndex(r=>r.clubId===c.clubId);
 const club=careerClub(c,c.clubId),capacity=fixture?.venueOverride?.capacity??validCapacity(c.stadium?.capacity,club.capacity),ticketPrice=validTicketPrice(c.stadium?.ticketPrice);
 const opponent=fixture?careerClub(c,fixture.home===c.clubId?fixture.away:fixture.home):undefined;
 const stage=fixture?.formatPhase??"";
 const demand=(fixture?.venueOverride?.neutral?.55:.72)+Math.max(-.12,Math.min(.16,(club.rating-65)*.006))+(rank>=0?(.12-.24*rank/Math.max(1,table.length-1)):0)+(opponent?Math.max(-.06,Math.min(.12,(opponent.rating-65)*.005)):0)+(/semi|final/i.test(stage)?.16:fixture?.competition==="cup"?.06:0);
 const priceFactor=Math.max(.2,Math.min(1.18,1.23-ticketPrice/250));
 const attendance=Math.min(capacity,Math.max(1,Math.round(capacity*Math.min(1,Math.max(.12,(demand+supporterDemand(c)+Math.min(0,(facilities(c).quality.cleanliness-65)*.003))*priceFactor)))));
 return {attendance,fill:attendance/capacity,income:ticketIncome(c,attendance,ticketPrice),ticketPrice};
}
export function nextHomeFixture(c:CareerV2){return allFixtures(c).find(f=>f.home===c.clubId&&f.away!=="BYE"&&f.hg==null);}
export const EXPANSION = { seats: 5000, cost: 25_000_000, days: 60 };
export function expandStadium(c: CareerV2): { career: CareerV2; error?: string } {
  if (c.stadium.building) return { career: c, error: "Já existe uma obra em andamento." };
  if (c.balance < EXPANSION.cost) return { career: c, error: `Precisa de ${money(EXPANSION.cost)} em caixa.` };
  const next = structuredClone(c);
  next.stadium.building = { until: addDays(c.date, EXPANSION.days), seats: EXPANSION.seats };
  book(next, "obras", "Obra de ampliação do estádio", -EXPANSION.cost);
  return { career: next };
}
