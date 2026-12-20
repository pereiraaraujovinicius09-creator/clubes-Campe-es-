import {appendSquads,readWorld} from "./world-reader";
import {verifiedPosition} from "./transfermarkt-positions";
import {repairSouthAmericanCatalog,brazilCupName,libName,sulName} from "./south-american-catalog";
import {registerClubIdentities} from "./clubs";
import type { Player, Pos } from "./career";
import {parsePosition,parseGroup,positionRoles,restorePosition,type Role} from "./player-positions";
import {repairPlayerValue,marketValue,MAX_PLAYER_OVERALL} from "./player-economy";
import { CLUBS } from "./clubs";

export const DATAPACK_STORAGE_KEY = "ccw-datapack-v1";
const PACK_DB = "ccw-datapack-storage";
const PACK_STORE = "packs";
const PACK_KEY = "active";
export const DATAPACK_MAX_BYTES = 1024 * 1024 * 1024;
let cachedDataPack: DataPackImport | null = null;
let dataPackReady = false;
const ASSET_DB = "ccw-datapack-assets";
const ASSET_STORE = "logos";
export type DataPackImport = { version: 1; importedAt: string; name: string; squads: Record<string, Player[]>; logoCount?: number; countries?: unknown[]; competitions?: unknown[]; clubs?: unknown[]; metadata?: Record<string, unknown> };
export type ParsedDataPackFile = { pack: DataPackImport; logos: Record<string, Blob> };

type ClubModel = import("./clubs").Club;
let clubCatalogCachePack: DataPackImport | null = null;
let clubCatalogCache: ClubModel[] | null = null;
let competitionCatalogCachePack: DataPackImport | null = null;
let competitionCatalogCache: DataPackCompetition[] | null = null;
let clubDirectoryCachePack: DataPackImport | null = null;
let clubDirectoryCache: DataPackDirectoryEntry[] | null = null;

const normalizePos = (value: unknown): Pos => {
  const p = String(value ?? "").trim().toLowerCase();
  if (/gol|gk|goal|keeper/.test(p)) return "GOL";
  if (/zag|def|back/.test(p)) return "DEF";
  if (/ata|for|strik|wing/.test(p)) return "ATA";
  return "MEI";
};
const numberValue = (value: unknown, fallback: number) => {
  const raw=String(value??"").replace(",", ".").replace(/[^0-9.-]/g,"");
  if(!raw||!/\d/.test(raw))return fallback;
  const n=Number(raw);return Number.isFinite(n)?n:fallback;
};
const keyOf = (value: unknown) => String(value ?? "").trim();
const nestedKey = (value: unknown) => { if (value && typeof value === "object") { const row = value as Record<string, unknown>; return keyOf(row["name"] ?? row["nome"] ?? row["code"] ?? row["isoCode"] ?? row["id"] ?? row["slug"]); } return keyOf(value); };
const normalizedName = (value: string) => value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
const canonicalClubId = (value: unknown) => {
  const raw = keyOf(value);
  if (/^\d+$/.test(raw)) return raw;
  const normalized = normalizedName(raw);
  return CLUBS.find(club => club.id.toLowerCase() === raw.toLowerCase() || [club.name, club.short].some(name => normalizedName(name) === normalized))?.id ?? raw.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
};

function rowsFromCsv(text: string): Record<string, unknown>[] {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim());
  if (lines.length < 2) throw new Error("O CSV precisa ter cabeçalho e pelo menos um jogador.");
  const delimiter = (lines[0]!.match(/;/g) ?? []).length > (lines[0]!.match(/,/g) ?? []).length ? ";" : ",";
  const parseLine = (line: string) => {
    const cells: string[] = []; let value = ""; let quoted = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]!;
      if (ch === '"') { if (quoted && line[i + 1] === '"') { value += '"'; i++; } else quoted = !quoted; }
      else if (ch === delimiter && !quoted) { cells.push(value.trim()); value = ""; }
      else value += ch;
    }
    cells.push(value.trim()); return cells;
  };
  const headers = parseLine(lines[0]!).map(h => normalizedName(h));
  return lines.slice(1).map(line => Object.fromEntries(parseLine(line).map((v, i) => [headers[i] ?? String(i), v])));
}

function positionFromRow(row:Record<string,unknown>,dictionary:Map<string,unknown>){
 const fields=Object.fromEntries(Object.entries(row).map(([k,v])=>[normalizedName(k),v]));
 const resolve=(x:unknown):unknown=>{if(Array.isArray(x))return x.map(resolve);if(x&&typeof x==="object"){const r=x as Record<string,unknown>;return r["name"]??r["nome"]??r["label"]??r["code"]??dictionary.get(String(r["id"]??""))??x;}return dictionary.get(String(x))??x;};
 const inputs=["primaryposition","mainposition","positionname","position","posicao","positionid","role","pos","positions","posicoes","playerposition","preferredposition","naturalposition"].map(k=>resolve(fields[k])).filter(v=>v!=null&&v!=="");
 const known=inputs.find(x=>parseGroup(x));
 const main=known??inputs[0];
 const parsed=parsePosition(main);
 if(!parsed.role&&!parsed.positionUnknown){
  const detailed=inputs.find(x=>positionRoles(x).length&&parseGroup(x)===parsed.pos);
  if(detailed)Object.assign(parsed,parsePosition(detailed));
 }
 const extra=["secondarypositions","secondaryposition","alternatepositions","otherpositions","positions","posicoes","posicoessecundarias"].flatMap(k=>positionRoles(resolve(fields[k])));
 return {...parsed,secondaryRoles:[...new Set([...(parsed.secondaryRoles??[]),...extra])].filter(r=>r!==parsed.role)};
}
function positionDictionary(root:Record<string,unknown>){const map=new Map<string,unknown>();for(const key of ["positions","positionTypes","playerPositions","posicoes","positionDefinitions"]){const obj=root[key];if(Array.isArray(obj)){for(const item of obj){if(item&&typeof item==="object"){const x=item as Record<string,unknown>;const id=x["id"]??x["code"]??x["value"];if(id!=null)map.set(String(id),x["name"]??x["nome"]??x["label"]??x["description"]??x["code"]);}}}else if(obj&&typeof obj==="object"){for(const [id,value] of Object.entries(obj))map.set(id,value);}}return map;}
function normalizeRows(rows: Record<string, unknown>[],dictionary=new Map<string,unknown>(), official=false) {
  const squads: Record<string, Player[]> = {};
  for (const row of rows) {
    const clubId = canonicalClubId(row["clubId"] ?? row["clubid"] ?? row["club_id"] ?? row["clubeId"] ?? row["clubeid"] ?? row["clube_id"] ?? row["club"] ?? row["clube"]);
    const name = keyOf(row["name"] ?? row["nome"] ?? row["player"] ?? row["jogador"]);
    if (!clubId || !name) continue;
    const id = keyOf(row["id"] ?? row["playerId"] ?? row["playerid"] ?? row["player_id"]) || clubId + "-dp-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    const age = Math.max(15, Math.min(60, numberValue(row["age"] ?? row["idade"], 24)));
    const rating = Math.max(1, Math.min(MAX_PLAYER_OVERALL, numberValue(row["rating"] ?? row["ovr"] ?? row["ger"] ?? row["overall"] ?? row["overallRating"] ?? row["general"] ?? row["ability"], 60)));
    const transfermarktId=keyOf(row["transfermarktId"]??row["transfermarktid"]??row["transfermarkt_id"]??row["tmId"]??row["tm_id"]);
    const nationality=nestedKey(row["nationality"] ?? row["nationalityName"] ?? row["country"] ?? row["countryName"] ?? row["pais"] ?? row["nacao"] ?? row["nationality_code"] ?? row["nationalityCode"] ?? row["nation"]);
    const player: Player = {
      id, name, clubId, ...(official && row["primaryPosition"]
        ? officialPosition(row["primaryPosition"] as Role, row["secondaryPositions"] as Role | undefined)
        : positionFromRow(row,dictionary)),
      age, ageUnknown: !Number.isFinite(Number(row["age"] ?? row["idade"])) || Number(row["age"] ?? row["idade"])<=0, rating,
      value: Math.max(0, numberValue(row["value"] ?? row["marketValue"]??row["marketvalue"]??row["market_value"]??row["valor"], marketValue(rating,age))),
      wage: Math.max(0, numberValue(row["wage"] ?? row["salary"] ?? row["salario"], Math.round(rating * 1000))),
      real: true,
      ...(row["potential"] != null && Number.isFinite(Number(row["potential"])) ? {potential: Math.max(1,Math.min(99,Number(row["potential"])))} : {}),
      ...(transfermarktId?{transfermarktId}:{}),
      ...(nationality?{nationality}:{}),
    };
    (squads[clubId] ??= []).push(repairPlayerValue(player));
  }
  return squads;
}

function packFromText(text: string, fileName: string): DataPackImport {
  const extension = fileName.toLowerCase().split(".").pop();
  let squads: Record<string, Player[]>;
  let rootData: Record<string, unknown> | null = null;
  if (extension === "csv") squads = normalizeRows(rowsFromCsv(text));
  else if (extension === "json") {
    const parsed: unknown = JSON.parse(text);
    rootData = parsed && typeof parsed === "object" ? parsed as Record<string, unknown> : null;
    if (!parsed || typeof parsed !== "object") throw new Error("O JSON não contém um DataPack válido.");
    const root = parsed as Record<string, unknown>;
    const source = root["squads"] ?? root["rosters"] ?? root["clubs"] ?? root["teams"] ?? root["elencos"] ?? root["clubes"] ?? root["players"] ?? root["jogadores"] ?? root["squadsByClub"] ?? root["playersByTeam"];
    if (Array.isArray(source)) {
      const rows: Record<string, unknown>[] = [];
      for (const entry of source) {
        if (!entry || typeof entry !== "object") continue;
        const club = entry as Record<string, unknown>;
        const players = club["players"] ?? club["squad"] ?? club["roster"] ?? club["jogadores"] ?? club["elenco"] ?? club["athletes"] ?? club["squadPlayers"];
        if (Array.isArray(players)) {
          const clubId = club["clubId"] ?? club["club_id"] ?? club["id"] ?? club["slug"] ?? club["name"] ?? club["nome"];
          for (const player of players) if (player && typeof player === "object") rows.push({ ...(player as Record<string, unknown>), clubId: (player as Record<string, unknown>)["clubId"] ?? clubId });
        } else rows.push(club);
      }
      squads = normalizeRows(rows,positionDictionary(root));
    } else if (source && typeof source === "object") {
      const rows: Record<string, unknown>[] = [];
      for (const [clubId, value] of Object.entries(source as Record<string, unknown>)) {
        const players = Array.isArray(value) ? value : value && typeof value === "object"
          ? ((value as Record<string, unknown>)["players"] ?? (value as Record<string, unknown>)["squad"] ?? (value as Record<string, unknown>)["roster"] ?? (value as Record<string, unknown>)["jogadores"]) : [];
        if (Array.isArray(players)) for (const player of players) {
          if (player && typeof player === "object") rows.push({ ...(player as Record<string, unknown>), clubId: (player as Record<string, unknown>)["clubId"] ?? clubId });
        }
      }
      squads = normalizeRows(rows,positionDictionary(root));
    } else throw new Error("Não encontrei elencos. Use 'squads' ou 'clubs' com os jogadores.");
  } else throw new Error("Formato não suportado. Envie .zip, .json ou .csv.");
  const total = Object.values(squads).reduce((sum, players) => sum + players.length, 0);
  if (!total) throw new Error("Nenhum jogador válido encontrado. Confira se cada jogador tem nome e clube (clubId).");
  const list = (...keys: string[]) => { const values: unknown[] = []; for (const key of keys) { const value = (rootData as Record<string, unknown> | null)?.[key]; if (Array.isArray(value)) values.push(...value); else if (value && typeof value === "object") values.push(...Object.entries(value as Record<string, unknown>).map(([id, entry]) => entry && typeof entry === "object" ? { id, ...(entry as Record<string, unknown>) } : { id, name: String(entry ?? id) })); } return [...new Map(values.map(value => [JSON.stringify(value), value])).values()]; };
  return { version: 1, importedAt: new Date().toISOString(), name: fileName, squads,
    countries: list("countries","countriesList","countryList","paises","nations","nationalities"),
    competitions: list("competitions","competitionList","tournaments","tournamentList","leagues","leagueList","cups","competicoes","campeonatos","ligas","copas"),
    clubs: list("clubs","clubList","allClubs","clubes","teams","teamsList","times","nationalTeams","national_teams"),
    ...(rootData && typeof rootData === "object" ? {metadata: Object.fromEntries(Object.entries(rootData as Record<string, unknown>).filter(([key]) => !["squads","rosters","players","jogadores"].includes(key)))} : {})
  };
}


export type DataPackStage = { id: string; name: string; type: number; legs: number; cycles: number; groups: number; teamIds: string[]; raw: Record<string, unknown> };
export type CompetitionRules = { points: [number, number, number]; tiebreakers: string[]; promotion?: number; relegation?: number; verified: boolean; source?: string; referenceSeason?: string; playoff?: { upperPosition: number; lowerPosition: number; legs: number }; leaguePhase?: { teams: number; matchesPerClub: number; directRoundOf16: number; playoffThrough: number; knockoutLegs: number; finalLegs: number }; accessList?: string; promotionPlayoffs?: {direct:number;pairs:number[][];legs:number}; groupFormat?: {groups:number;teamsPerGroup:number;legs:number;advance:number} };
export type DataPackCompetition = { rules?: CompetitionRules; stages?: DataPackStage[]; id: string; name: string; type: "league" | "cup" | "international" | "national"; country?: string; season?: string; teamIds: string[]; raw: Record<string, unknown> };
const asRecord = (value: unknown): Record<string, unknown> | null => value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
const firstValue = (row: Record<string, unknown>, keys: string[], fallback: unknown = undefined) => {
  for (const key of keys) if (row[key] != null && row[key] !== "") return row[key];
  return fallback;
};
const asText = (value: unknown, fallback = "") => typeof value === "string" || typeof value === "number" ? String(value).trim() : fallback;
const asNumber = (value: unknown, fallback: number) => Number.isFinite(Number(value)) ? Number(value) : fallback;

/** Converts the different club/team field names used by football DataPacks into the game's club model. */
export function dataPackClubCatalog() {
  const pack = loadDataPack();
  if (!pack) return CLUBS;
  if (clubCatalogCachePack === pack && clubCatalogCache) return clubCatalogCache;

  const imported: Array<Record<string, unknown>> = Array.isArray(pack.clubs)
    ? pack.clubs.map(asRecord).filter((x): x is Record<string, unknown> => !!x)
    : [];
  const byId = new Map<string, import("./clubs").Club>();

  const makePackClub = (id: string, name: string, row: Record<string, unknown> = {}) => {
    const known = CLUBS.find(x => x.id === id || normalizedName(x.name) === normalizedName(name));
    const stadiumValue = firstValue(row, ["stadium","stadiumName","stadium_name","ground","venue","estadio","nomeEstadio"]);
    const stadiumObject = asRecord(stadiumValue);
    const stadium = stadiumObject
      ? asText(firstValue(stadiumObject, ["name","nome","title"]), "Estádio não informado")
      : asText(stadiumValue, known?.stadium ?? "Estádio não informado");
    const capacityValue = firstValue(row, ["capacity","stadiumCapacity","stadium_capacity","seats","attendance","capacidade","capacidadeEstadio"])
      ?? (stadiumObject ? firstValue(stadiumObject, ["capacity","seats","capacidade"]) : undefined);
    const debtValue = firstValue(row, ["debt","debtValue","totalDebt","financialDebt","divida","dividaTotal","dividaFinanceira"]);
    const supporterGroup=asText(firstValue(row,["supporterGroup","supportersGroup","fanGroup","torcidaOrganizada","torcida_organizada","torcidaPrincipal"]),known?.supporterGroup??"");
    return {
      ...(known ?? { id, name, short: name.slice(0, 3).toUpperCase(), city: "", stadium: "Estádio não informado", color: "#222222", color2: "#ffffff", rating: 65, budget: 10_000_000, apiId: -Math.abs(id.split("").reduce((n,ch)=>n+ch.charCodeAt(0),0)), capacity: 15000, debt: 0 }),
      id, name,
      ...(supporterGroup?{supporterGroup}:{}),
      short: asText(firstValue(row, ["short","code","abbreviation","sigla"]), known?.short ?? name.slice(0,3).toUpperCase()),
      city: asText(firstValue(row, ["city","cidade"]), known?.city ?? ""),
      // Preserve known club metadata when the pack omits it.
      stadium,
      rating: Math.max(40, Math.min(99, asNumber(firstValue(row, ["rating","overall","ovr","forca","strength"]), known?.rating ?? 65))),
      budget: Math.max(0, asNumber(firstValue(row, ["budget","balance","money","funds","budgetValue","orcamento"]), known?.budget ?? 10_000_000)),
      capacity: asNumber(capacityValue,0)>=1000?Math.round(asNumber(capacityValue,15000)):(known?.capacity??15000),
      debt: Math.max(0, asNumber(debtValue, known?.debt ?? 0)),
    };
  };

  for (const row of imported) {
    const rawId = firstValue(row, ["clubId","club_id","teamId","team_id","id","slug","name","nome"]);
    const name = asText(firstValue(row, ["name","clubName","teamName","nome","clube","team"]), asText(rawId));
    if (!name) continue;
    const id = canonicalClubId(rawId ?? name);
    if (!id) continue;
    byId.set(id, makePackClub(id, name, row));
  }

  // When the pack contains squads but no separate club catalog, its squad keys
  // are the authoritative list of playable clubs.
  for (const id of Object.keys(pack.squads ?? {})) {
    if (byId.has(id)) continue;
    const known = CLUBS.find(x => x.id === id);
    const name = known?.name ?? id.split("-").map(x => x.charAt(0).toUpperCase()+x.slice(1)).join(" ");
    const average = Math.round((pack.squads[id] ?? []).reduce((sum, player) => sum + player.rating, 0) / Math.max(1, (pack.squads[id] ?? []).length)) || 65;
    byId.set(id, makePackClub(id, name, { rating: average }));
  }

  // With an active DataPack, show only clubs actually supplied by that pack.
  clubCatalogCachePack = pack;
  clubCatalogCache = [...byId.values()];
  registerClubIdentities(clubCatalogCache,true);
  return clubCatalogCache;
}

/** Reads league/cup participants even when a DataPack uses team, club, participant or entry terminology. */
export function dataPackCompetitionCatalog(): DataPackCompetition[] {
  const pack = loadDataPack();
  if (!pack) return [];
  if (competitionCatalogCachePack === pack && competitionCatalogCache) return competitionCatalogCache;
  const stageToCompetition = new Map<string, string>();
  const stagesByCompetition = new Map<string, DataPackStage[]>();
  const stagesById = new Map<string, DataPackStage>();
  const membersByCompetition = new Map<string, string[]>();
  for (const item of Array.isArray(pack.metadata?.["stages"]) ? pack.metadata["stages"] : []) {
    const stage = asRecord(item); if (!stage) continue;
    const id = asText(stage["id"]), competition = asText(stage["competition"]);
    stageToCompetition.set(id, competition);
    const format: DataPackStage = { id, name: asText(stage["phaseName"] ?? stage["name"]), type: asNumber(stage["type"], 0), legs: asNumber(stage["legs"], 1), cycles: asNumber(stage["cycles"], 1), groups: asNumber(stage["groups"], 0), teamIds: [], raw: stage };
    stagesById.set(id, format);
    const list = stagesByCompetition.get(competition) ?? []; list.push(format); stagesByCompetition.set(competition, list);
  }
  for (const item of Array.isArray(pack.metadata?.["members"]) ? pack.metadata["members"] : []) {
    const member = asRecord(item); if (!member) continue;
    const competition = stageToCompetition.get(asText(member["stage"]));
    const stage = stagesById.get(asText(member["stage"]));
    const clubId = canonicalClubId(member["club"]);
    if (stage && clubId && !stage.teamIds.includes(clubId)) stage.teamIds.push(clubId);
    if (competition) { const ids = membersByCompetition.get(competition) ?? []; ids.push(asText(member["club"])); membersByCompetition.set(competition, ids); }
  }
  const rows = Array.isArray(pack.competitions) ? pack.competitions : [];
  const countryById = new Map((pack.countries ?? []).map(asRecord).filter((row): row is Record<string, unknown> => !!row).map(row => [asText(row["id"]), asText(row["name"])]));
  const clubs = dataPackClubCatalog();
  const clubsById = new Map(clubs.map(club => [club.id, club]));
  const clubsByName = new Map(clubs.flatMap(club => [[normalizedName(club.name), club] as const, [normalizedName(club.short), club] as const]));
  const result = rows.map((item, index):DataPackCompetition|null => {
    const row = asRecord(item);
    if (!row) return null;
    // Exclude only the fictional Brazilian fifth division; retain clubs and assets.
    if (asText(row["id"]) === "93290" && asText(row["country"]) === "28" && asText(row["code"]).toUpperCase() === "D5") return null;
    const name = asText(firstValue(row, ["realName","name","title","competitionName","leagueName","cupName","nome"]), "Competição " + (index + 1));
    const rawId = firstValue(row, ["id","competitionId","competition_id","slug","code"]);
    const id = canonicalClubId(rawId ?? name) || "competition-" + (index + 1);
    const kind = asText(firstValue(row, ["type","kind","format","competitionType"]), "").toLowerCase();
    const numericKind=row["kind"]==null?NaN:Number(row["kind"]);
    const type: DataPackCompetition["type"] = brazilCupName(name)?"cup":Number(row["country"])===0&&(libName(name)||sulName(name))?"international": numericKind === 2 ? "national" : numericKind === 0 ? "league" : numericKind === 1 ? (Number(row["country"]) === 0 ? "international" : "cup") : numericKind === 4 ? "cup" : /cup|cop|knockout|mata/.test(kind + " " + name.toLowerCase()) ? "cup"
      : /national|international|continental|world|sele[cç]|national team/.test(kind) ? "international"
      : "league";
    // 2027 national membership snapshot, matched against the installed pack IDs.
    const brazil2027: Record<string,string[]> = {
      "1410": "398 401 408 428 405 407 410 411 5383 414 5378 6976 6654 422 402 431 435 436 437 438".split(" "),
      "1420": "396 9180 400 5385 403 4182 3909 406 5382 6971 413 416 7012 9187 421 5549 427 429 8532 433".split(" "),
      "1424": "395 397 8907 8908 417 399 9179 5379 6655 7066 409 6861 432 418 50007 6704 5215 7587 7588 4180 425 8538 5388 5389".split(" "),
    };
    const updatedTeams = asText(row["country"])==="28" ? brazil2027[asText(row["id"])] : undefined;
    const rawTeams = updatedTeams ?? firstValue(row, ["teamIds","team_ids","clubIds","club_ids","teams","clubs","participants","entries","times","clubes"], []);
    const teamEntries = Array.isArray(rawTeams) ? rawTeams : rawTeams && typeof rawTeams === "object" ? Object.entries(rawTeams as Record<string, unknown>).map(([id, entry]) => entry && typeof entry === "object" ? { id, ...(entry as Record<string, unknown>) } : id) : [];
    const sourceEntries=updatedTeams?teamEntries:[...teamEntries,...(membersByCompetition.get(asText(row["id"]))??[])];
    const teamIds = sourceEntries.map((entry) => {
      const value = asRecord(entry);
      const raw = value ? firstValue(value, ["id","clubId","club_id","teamId","team_id","slug","name","nome"]) : entry;
      const text = asText(raw);
      if (!text) return "";
      const found = clubsById.get(text) ?? clubsById.get(canonicalClubId(text)) ?? clubsByName.get(normalizedName(text));
      return found?.id ?? canonicalClubId(text);
    }).filter((x): x is string => !!x);
    if(updatedTeams && teamIds.some(id=>!clubsById.has(id))) throw new Error("Participante brasileiro ausente no DataPack: "+name);
    if(asText(row["country"])==="28" && asText(row["id"])==="13200"){
      const upper = new Set(Object.values(brazil2027).flat());
      const replacements = "5380 6974 3908 5381 4293 4294".split(" ");
      const unique = [...new Set(teamIds)].filter(id=>!upper.has(id)&&clubsById.has(id));
      for(const id of replacements) if(unique.length<96&&!upper.has(id)&&clubsById.has(id)&&!unique.includes(id)) unique.push(id);
      teamIds.splice(0,teamIds.length,...unique);
    }
    const continental = normalizedName(name);
    const entrants = /libertadores/.test(continental) ? ["Flamengo","Palmeiras","Cruzeiro","Fluminense","Bahia","Grêmio","Santos","Athletico-PR"] : /sulamericana|sudamericana/.test(continental) ? ["Corinthians","São Paulo","Vasco","Atlético-MG","Coritiba","Red Bull Bragantino"] : undefined;
    if (entrants && Number(row["country"])===0) {
      const aliases:Record<string,string[]> = {"athleticopr":["athleticoparanaense","atleticopr"],"vasco":["vascodagama"],"atleticomg":["atleticomineiro"],"redbullbragantino":["bragantino","rbbragantino"]};
      const resolved=entrants.map(n=>[normalizedName(n),...(aliases[normalizedName(n)]??[])].map(key=>clubsByName.get(key)).find(Boolean)?.id).filter((id):id is string=>!!id);
      // Keep all pack-confirmed clubs. The old Brazilian override replaced
      // entire international competitions with 6 or 8 clubs.
      if(resolved.length===entrants.length&&teamIds.filter(id=>clubsById.has(id)).length===0) teamIds.push(...resolved);
    }
    const rules: CompetitionRules = { points: [3,1,0], tiebreakers: [], verified: false };
    const label = normalizedName(name);
    const nation = normalizedName(countryById.get(asText(row["country"])) || asText(firstValue(row, ["countryName","country","nation","pais"])));
    if(type==="league" && /^(brazil|brasil)$/.test(nation)){
      const division = asText(row["code"]).toUpperCase();
      const national = /brasileir|campeonato brasileiro/.test(label);
      if(national){
        const tier = /serie d/.test(label)?4:/serie c/.test(label)?3:/serie b/.test(label)?2:/serie a/.test(label)?1:Number(division.match(/^D([1-4])$/)?.[1]??0);
        if(tier>=1&&tier<=4)Object.assign(rules,{
          promotion:[0,0,4,4,6][tier],relegation:[0,4,4,2,0][tier],
          referenceSeason:"2027",verified:false,
          source:"https://www.cbf.com.br/futebol-brasileiro/noticias/campeonato-brasileiro/a/cbf-oficializa-calendario-do-futebol-profissional-masculino-de-2027",
          ...(tier===2?{promotionPlayoffs:{direct:2,pairs:[[3,6],[4,5]],legs:2}}:{}),
          ...(tier===4?{groupFormat:{groups:16,teamsPerGroup:6,legs:2,advance:4}}:{})
        });
      }
    }
    if(type==="league" && /^(england|inglaterra)$/.test(nation) && /premier league/.test(label)){
      Object.assign(rules,{relegation:3,tiebreakers:["goalDifference","goalsFor","headToHeadPoints","headToHeadAwayGoals","neutralPlayoff"],verified:true,referenceSeason:"2025/26",source:"https://www.premierleague.com/en/news/4657245/202526-premier-league-relegation-faq"});
    }
    if(type==="league" && /^(germany|alemanha)$/.test(nation) && /bundesliga/.test(label)){
      Object.assign(rules,{promotion: /2|segunda/.test(label)?2:undefined,relegation:2,playoff:{upperPosition:16,lowerPosition:3,legs:2},referenceSeason:"2025/26",source:"https://www.bundesliga.com/en/bundesliga/news/how-does-promotion-and-relegation-work-in-the-bundesliga-10645"});
    }
    if(type==="league" && /^(france|franca)$/.test(nation) && /ligue [12]/.test(label)){
      Object.assign(rules,{tiebreakers:["goalDifference","headToHeadPoints","headToHeadGoalDifference","goalsFor","wins","awayWins","disciplinaryPoints","drawingLots"],referenceSeason:"2025/26",source:"https://www.lfp.fr/assets/25_26_Reglement_Competitions_29_07_2024_5055b664e4.pdf"});
    }
    if(type==="international" && /champions league|europa league|conference league/.test(label) && !/afc|caf|concacaf|ofc|asia|africa/.test(label)){
      Object.assign(rules,{leaguePhase:{teams:36,matchesPerClub:label.includes("conference")?6:8,directRoundOf16:8,playoffThrough:24,knockoutLegs:2,finalLegs:1},referenceSeason:"2026/27",source:"https://documents.uefa.com/r/Regulations-of-the-UEFA-Champions-League-2026/27-Online",accessList:"https://www.uefa.com/nationalassociations/uefarankings/accesslist/allcompetitions/"});
    }
    const country=countryById.get(asText(row["country"])) || (asText(row["country"]) === "0" ? "Internacionais" : asText(firstValue(row, ["countryName","country","nation","pais"])));
    const season=asText(firstValue(row, ["season","year","temporada"]));
    return { id, name, type, rules, stages:stagesByCompetition.get(asText(rawId))??[],
      ...(country?{country}:{}),...(season?{season}:{}),teamIds:[...new Set(teamIds)],raw:row };
  }).filter((x): x is DataPackCompetition => !!x);
  competitionCatalogCachePack = pack;
  competitionCatalogCache = repairSouthAmericanCatalog(result,clubs);
  return competitionCatalogCache;
}


export type DataPackClubDirectoryEntry = { id: string; name: string; country: string; countryCode?: string; division: string; club: import("./clubs").Club };
type DataPackDirectoryEntry = DataPackClubDirectoryEntry;
export function dataPackClubDirectory(): DataPackClubDirectoryEntry[] {
  const pack = loadDataPack();
  if (!pack) return CLUBS.map(club=>({id:club.id,name:club.name,country:"Brasil",countryCode:"BR",division:"Brasileirão Série A · demonstração",club}));
  if (clubDirectoryCachePack === pack && clubDirectoryCache) return clubDirectoryCache;
  const catalog = dataPackClubCatalog();
  const rawClubs = (pack?.clubs ?? []).map(asRecord).filter((x): x is Record<string, unknown> => !!x);
  const countries = (pack?.countries ?? []).map(asRecord).filter((x): x is Record<string, unknown> => !!x);
  const competitions: Record<string, unknown>[] = dataPackCompetitionCatalog().filter(comp => comp.type === "league").sort((a,b) => Number(String(a.raw["code"] ?? "").match(/^D(\d+)/)?.[1] ?? 999) - Number(String(b.raw["code"] ?? "").match(/^D(\d+)/)?.[1] ?? 999)).map(comp => ({ ...comp.raw, name: comp.name, teamIds: comp.teamIds }));
  const countryNames = new Map<string, { name: string; code?: string }>();
  for (const row of countries) {
    const name = asText(firstValue(row, ["name","countryName","nome","country","nationality","pais","label"]));
    const code = asText(firstValue(row, ["code","iso2","isoCode","alpha2","countryCode"])).toUpperCase();
    if (name) { const meta = { name, ...(/^[A-Z]{2}$/.test(code)?{code}:{}) }; countryNames.set(normalizedName(name), meta); if (row["id"] != null) countryNames.set(asText(row["id"]), meta); }
  }
  // Indexa clubes e participantes uma única vez. Evita procurar em todos os
  // clubes/competições para cada clube durante a abertura da tela.
  const rawById = new Map<string, Record<string, unknown>>();
  const rawByName = new Map<string, Record<string, unknown>>();
  for (const row of rawClubs) {
    const id = asText(firstValue(row, ["clubId","club_id","teamId","team_id","id","slug","name","nome"]));
    const name = asText(firstValue(row, ["name","clubName","teamName","nome","clube","team"]));
    if (id) rawById.set(canonicalClubId(id), row);
    if (name) rawByName.set(normalizedName(name), row);
  }
  const competitionByClub = new Map<string, Record<string, unknown>>();
  const participantKeys = ["teamIds","team_ids","clubIds","club_ids","teams","clubs","participants","entries","times","clubes"];
  for (const row of competitions) {
    const raw = firstValue(row, participantKeys, []);
    const entries = Array.isArray(raw) ? raw : raw && typeof raw === "object"
      ? Object.entries(raw as Record<string, unknown>).map(([id, value]) => value && typeof value === "object" ? { id, ...(value as Record<string, unknown>) } : id)
      : [];
    for (const entry of entries) {
      const value = asRecord(entry);
      const id = asText(value ? firstValue(value, ["id","clubId","club_id","teamId","team_id","slug","name","nome"]) : entry);
      if (!id) continue;
      const key = canonicalClubId(id);
      if (key && !competitionByClub.has(key)) competitionByClub.set(key, row);
      const nameKey = normalizedName(id);
      if (nameKey && !competitionByClub.has(nameKey)) competitionByClub.set(nameKey, row);
    }
  }
  const result: DataPackClubDirectoryEntry[] = [];
  for (const club of catalog) {
    const raw = rawById.get(club.id) ?? rawByName.get(normalizedName(club.name));
    const rawCountry = raw ? firstValue(raw, ["countryName","country","nationName","nation","pais","país","countryId","country_id","nationality"]) : undefined;
    let country = nestedKey(rawCountry);
    let countryCode = "";
    if (rawCountry && typeof rawCountry === "object") {
      const obj = asRecord(rawCountry);
      if (obj) countryCode = asText(firstValue(obj, ["code","iso2","isoCode","alpha2"])).toUpperCase();
    }
    const comp = competitionByClub.get(club.id) ?? competitionByClub.get(normalizedName(club.name));
    if (!country && comp) country = nestedKey(firstValue(comp, ["countryName","country","nation","pais","countryId"]));
    if (!country && CLUBS.some(base => base.id === club.id)) country = "Brasil";
    const countryMeta = countryNames.get(normalizedName(country));
    if (countryMeta) { country = countryMeta.name; countryCode ||= countryMeta.code ?? ""; }
    if (!country) country = "Outros países";
    let division = raw ? nestedKey(firstValue(raw, ["divisionName","division","leagueName","league","competitionName","competition","tierName","levelName","divisao","liga","campeonato"])) : "";
    if (!division && comp) division = asText(firstValue(comp, ["name","title","competitionName","leagueName","cupName","nome"]));
    if (!division) division = "Outros clubes";
    result.push({ id: club.id, name: club.name, country, ...(/^[A-Z]{2}$/.test(countryCode)?{countryCode}:{}), division, club });
  }
  clubDirectoryCachePack = pack;
  clubDirectoryCache = result;
  return result;
}

export function dataPackCountryCatalog(directory?: DataPackClubDirectoryEntry[]): Array<{ name: string; code?: string }> {
  const pack = loadDataPack();
  const values: Array<{ name: string; code?: string }> = [];
  for (const item of pack?.countries ?? []) {
    const row = asRecord(item);
    const name = row ? asText(firstValue(row, ["name","countryName","nome","country","nationality","pais","label"])) : asText(item);
    const code = row ? asText(firstValue(row, ["code","iso2","isoCode","alpha2","countryCode"])).toUpperCase() : "";
    if (name) values.push({ name, ...(/^[A-Z]{2}$/.test(code)?{code}:{}) });
  }
  for (const entry of directory ?? dataPackClubDirectory()) values.push({ name: entry.country, ...(entry.countryCode?{code:entry.countryCode}:{}) });
  const unique = new Map<string, { name: string; code?: string }>();
  for (const value of values) if (value.name && !unique.has(normalizedName(value.name))) unique.set(normalizedName(value.name), value);
  const counts = new Map<string, number>();
  for (const entry of directory ?? dataPackClubDirectory()) { const key = normalizedName(entry.country); counts.set(key, (counts.get(key) ?? 0) + 1); }
  return [...unique.values()].filter(value => (counts.get(normalizedName(value.name)) ?? 0) > 0).sort((a,b) => a.name.localeCompare(b.name, "pt-BR"));
}

function openAssetDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(ASSET_DB, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(ASSET_STORE)) request.result.createObjectStore(ASSET_STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível abrir o armazenamento de escudos."));
  });
}
export async function saveDataPackAssets(logos: Record<string, Blob>) {
  const db = await openAssetDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(ASSET_STORE, "readwrite");
    const store = tx.objectStore(ASSET_STORE);
    store.clear();
    for (const [clubId, blob] of Object.entries(logos)) store.put(blob, clubId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("Falha ao salvar os escudos."));
    tx.onabort = () => reject(tx.error ?? new Error("Importação dos escudos cancelada."));
  });
  db.close();
}
export async function clearDataPackAssets() { await saveDataPackAssets({}); }
let officialLogoPack: DataPackImport | null = null;
let officialLogoPaths = new Map<string,string>();
export async function getDataPackLogo(clubId: string): Promise<Blob | null> {
  const pack = loadDataPack();
  if (pack?.name === "Club Champions — base oficial") {
    if (officialLogoPack !== pack) {
      officialLogoPaths = new Map((pack.clubs ?? []).flatMap(item=>{
        const row=asRecord(item);return row && typeof row["logoPath"]==="string" ? [[canonicalClubId(row["id"]),row["logoPath"]] as const] : [];
      }));
      officialLogoPack=pack;
    }
    const url=officialLogoPaths.get(clubId);
    if(!url) return null;
    try {const response=await fetch(url);return response.ok?await response.blob():null;} catch {return null;}
  }
  try {
    const db = await openAssetDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const request = db.transaction(ASSET_STORE, "readonly").objectStore(ASSET_STORE).get(clubId);
      request.onsuccess = () => resolve((request.result as Blob | undefined) ?? null);
      request.onerror = () => reject(request.error);
    });
    db.close(); return blob;
  } catch { return null; }
}

function findClubForLogo(path: string): string | null {
  const parts = path.split("/").map(part => normalizedName(part.replace(/\.[^.]+$/, ""))).filter(Boolean);
  if (!parts.length) return null;
  const club = dataPackClubCatalog().find(item => [item.id, item.name, item.short].some(name => parts.includes(normalizedName(name))));
  return club?.id ?? null;
}
async function readZip(file: File): Promise<Array<{ name: string; blob: Blob }>> {
  // Read only the end record, central directory and local headers. Large stored
  // assets remain Blob slices instead of copies of the entire archive.
  const invalid=()=>new Error("Estrutura interna do ZIP inválida ou truncada.");
  const tailStart=Math.max(0,file.size-65557);
  const tail=new DataView(await file.slice(tailStart).arrayBuffer());
  let eocd=-1;
  for(let i=tail.byteLength-22;i>=0;i--){
    if(tail.getUint32(i,true)===0x06054b50&&i+22+tail.getUint16(i+20,true)===tail.byteLength){eocd=i;break;}
  }
  if(eocd<0)throw new Error("Esse ZIP está inválido ou usa um formato não reconhecido.");
  const entries=tail.getUint16(eocd+10,true),directorySize=tail.getUint32(eocd+12,true),directoryOffset=tail.getUint32(eocd+16,true);
  if(entries===0xffff||directorySize===0xffffffff||directoryOffset===0xffffffff)throw new Error("ZIP64 ainda não é suportado. Divida o pacote em arquivos ZIP menores.");
  if(tail.getUint16(eocd+4,true)!==0||tail.getUint16(eocd+6,true)!==0||tail.getUint16(eocd+8,true)!==entries||directoryOffset+directorySize>tailStart+eocd)throw invalid();
  const directory=await file.slice(directoryOffset,directoryOffset+directorySize).arrayBuffer();
  const view=new DataView(directory),u16=(n:number)=>view.getUint16(n,true),u32=(n:number)=>view.getUint32(n,true);
  const output:Array<{name:string;blob:Blob}>=[],decoder=new TextDecoder();
  let cursor=0;
  for(let index=0;index<entries;index++){
    if(cursor+46>directory.byteLength||u32(cursor)!==0x02014b50)throw invalid();
    const flags=u16(cursor+8),method=u16(cursor+10),compressedSize=u32(cursor+20),uncompressedSize=u32(cursor+24);
    const nameLength=u16(cursor+28),extraLength=u16(cursor+30),commentLength=u16(cursor+32),localOffset=u32(cursor+42);
    const end=cursor+46+nameLength+extraLength+commentLength;
    if(end>directory.byteLength)throw invalid();
    const name=decoder.decode(new Uint8Array(directory,cursor+46,nameLength));cursor=end;
    if(name.endsWith("/")||name.includes("../")||name.startsWith("/"))continue;
    if(!/\.(json|csv|png|jpe?g|webp|svg)$/i.test(name))continue;
    if(flags&1)throw new Error("O ZIP contém arquivos protegidos por senha.");
    if(compressedSize===0xffffffff||uncompressedSize===0xffffffff||localOffset===0xffffffff)throw new Error("ZIP64 ainda não é suportado.");
    if(localOffset+30>directoryOffset)throw invalid();
    const header=new DataView(await file.slice(localOffset,localOffset+30).arrayBuffer());
    if(header.getUint32(0,true)!==0x04034b50)throw invalid();
    const dataOffset=localOffset+30+header.getUint16(26,true)+header.getUint16(28,true);
    if(dataOffset+compressedSize>directoryOffset)throw invalid();
    const compressed=file.slice(dataOffset,dataOffset+compressedSize);
    let blob:Blob;
    if(method===0)blob=compressed;
    else if(method===8){
      if(typeof DecompressionStream==="undefined")throw new Error("Não foi possível descompactar o ZIP neste aparelho. Tente importar um ZIP sem compressão ou um arquivo JSON.");
      blob=await new Response(compressed.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob();
    }else throw new Error("O ZIP usa compressão não suportada. Gere o arquivo com ZIP padrão.");
    if(blob.size!==uncompressedSize)throw invalid();
    output.push({name,blob});
  }
  return output;
}

export async function parseDataPackFile(file: File): Promise<ParsedDataPackFile> {
  if(file.size>DATAPACK_MAX_BYTES)throw new Error("O arquivo deve ter no máximo 1 GB.");
  const ext = file.name.toLowerCase().split(".").pop();
  if (ext !== "zip") return { pack: packFromText(await file.text(), file.name), logos: {} };
  const entries = await readZip(file);
  const jsonEntries = entries.filter(entry => /\.json$/i.test(entry.name));
  const csvEntries = entries.filter(entry => /\.csv$/i.test(entry.name));
  const preferred = jsonEntries.sort((a, b) => {
    const rank = (name: string) => /(^|\/)(datapack|data|clubs|teams|elencos|clubes)\.json$/i.test(name) ? 0 : 1;
    return rank(a.name) - rank(b.name);
  });
  let pack: DataPackImport | null = null;
  let sourceRoot: Record<string, unknown> | null = null;
  const mergeSquads = (target: Record<string, Player[]>, incoming: Record<string, Player[]>) => {
    for (const [clubId, players] of Object.entries(incoming)) {
      const current = target[clubId] ?? [];
      const seen=new Map(current.map(player=>[player.id,player]));
      for(const player of players){const old=seen.get(player.id);if(!old||(!old.role&&player.role)||(old.positionUnknown&&!player.positionUnknown))seen.set(player.id,old?{...old,pos:player.pos,...(player.role?{role:player.role}:{}),
        secondaryRoles:player.secondaryRoles??[],...(player.positionSource?{positionSource:player.positionSource}:{}),
        positionUnknown:!!player.positionUnknown}:player);}
      target[clubId]=[...seen.values()];
    }
  };
  const mergeList = (target: unknown[] | undefined, incoming: unknown[]) => {
    const values = [...(target ?? [])];
    const seen = new Set(values.map(value => JSON.stringify(value)));
    for (const value of incoming) { const key = JSON.stringify(value); if (!seen.has(key)) { values.push(value); seen.add(key); } }
    return values;
  };
  const roots: Record<string, unknown>[] = [];
  for (const entry of preferred) {
    try {
      const text = await entry.blob.text();
      const raw = JSON.parse(text) as Record<string, unknown>;
      const nested = raw["data"] ?? raw["database"] ?? raw["world"] ?? raw["gameData"] ?? raw["game"];
      const normalizedRoot = nested && typeof nested === "object" && !Array.isArray(nested) ? { ...raw, ...(nested as Record<string, unknown>) } : raw;
      roots.push(normalizedRoot);
      try {
        const candidate = packFromText(text, entry.name);
        if (!pack) pack = candidate;
        else mergeSquads(pack.squads, candidate.squads);
        if (candidate.countries?.length) pack.countries = mergeList(pack.countries, candidate.countries);
        if (candidate.competitions?.length) pack.competitions = mergeList(pack.competitions, candidate.competitions);
        if (candidate.clubs?.length) pack.clubs = mergeList(pack.clubs, candidate.clubs);
      } catch { /* Metadata-only JSON files are still merged below. */ }
    } catch { /* Ignore non-JSON or malformed entries and continue through the archive. */ }
  }
  if (roots.length) sourceRoot = roots.reduce((combined, root) => { for (const [key, value] of Object.entries(root)) { if (Array.isArray(value) && Array.isArray(combined[key])) combined[key] = [...(combined[key] as unknown[]), ...value]; else combined[key] = value; } return combined; }, {} as Record<string, unknown>);
  if (pack && csvEntries.length) {
    for (const entry of csvEntries) {
      try { const csvPack = packFromText(await entry.blob.text(), entry.name); mergeSquads(pack.squads, csvPack.squads); }
      catch { /* Ignore unrelated CSV files. */ }
    }
  }
  if (!pack && csvEntries.length) {
    const csv = csvEntries.find(entry => /(^|\/)(players|jogadores|elenco|squad)\.csv$/i.test(entry.name)) ?? csvEntries[0]!;
    pack = packFromText(await csv.blob.text(), csv.name);
  }
  if (!pack) throw new Error("Não achei um datapack.json, outro JSON de elencos ou um CSV válido dentro do ZIP.");
  const logos: Record<string, Blob> = {};
  const manifest: Record<string, unknown> = sourceRoot?.["logos"] && typeof sourceRoot["logos"] === "object" ? { ...(sourceRoot["logos"] as Record<string, unknown>) } : {};
  const clubEntries = sourceRoot?.["clubs"] ?? sourceRoot?.["clubes"] ?? sourceRoot?.["teams"] ?? sourceRoot?.["elencos"];
  if (Array.isArray(clubEntries)) for (const item of clubEntries) {
    if (!item || typeof item !== "object") continue;
    const club = item as Record<string, unknown>;
    const id = club["clubId"] ?? club["club_id"] ?? club["id"] ?? club["slug"] ?? club["name"] ?? club["nome"];
    const logo = club["logo"] ?? club["crest"] ?? club["escudo"] ?? club["badge"];
    if (id && typeof logo === "string") manifest[String(id)] = logo;
  }
  for (const [club, path] of Object.entries(manifest)) {
    if (typeof path !== "string") continue;
    const entry = entries.find(item => item.name === path || item.name.endsWith("/" + path));
    if (entry && /^image\//.test(entry.blob.type) || entry && /\.(png|jpe?g|webp|svg)$/i.test(entry.name)) {
      const id = canonicalClubId(club);
      if (id) logos[id] = entry.blob;
    }
  }
  for (const entry of entries) {
    if (!/\.(png|jpe?g|webp|svg)$/i.test(entry.name)) continue;
    const id = findClubForLogo(entry.name);
    if (id && !logos[id]) logos[id] = entry.blob;
  }
  pack.logoCount = Object.keys(logos).length;
  if (sourceRoot) {
    const pick = (...keys: string[]) => { const values: unknown[] = []; for (const key of keys) { const value = sourceRoot![key]; if (Array.isArray(value)) values.push(...value); else if (value && typeof value === "object") values.push(...Object.entries(value as Record<string, unknown>).map(([id, entry]) => entry && typeof entry === "object" ? { id, ...(entry as Record<string, unknown>) } : { id, name: String(entry ?? id) })); } return [...new Map(values.map(value => [JSON.stringify(value), value])).values()]; };
    pack.countries = pick("countries","countriesList","countryList","paises","nations","nationalities");
    pack.competitions = pick("competitions","competitionList","tournaments","tournamentList","leagues","leagueList","cups","competicoes","campeonatos","ligas","copas");
    pack.clubs = pick("clubs","clubList","allClubs","clubes","teams","teamsList","times","nationalTeams","national_teams");
    pack.metadata = Object.fromEntries(Object.entries(sourceRoot).filter(([key]) => !["squads","rosters","players","jogadores"].includes(key)));
  }
  return { pack, logos };
}

// The release catalog is authoritative. Never merge legacy/editor snapshots or
// locally imported catalogs into new careers.
function officialPosition(primary: Role, secondary: Role | undefined) {
  return { ...parsePosition(primary), secondaryRoles: secondary && secondary !== primary ? [secondary] : [] };
}

export function parseOfficialWorldCatalog(
  root: Record<string, unknown>,
  onBatch?: (rows: DataPackImport["squads"], read: number, total: number) => void,
): DataPackImport {
  if (!Array.isArray(root["clubs"]) || !Array.isArray(root["players"]) || !Array.isArray(root["countries"]) || !Array.isArray(root["competitions"])) throw new Error("Base oficial inválida.");
  const roles: Record<string, Role> = {"1":"GOL","2":"LD","3":"LE","4":"ZAG","5":"VOL","6":"PE","7":"PD","8":"MC","9":"CA"};
  const countries = root["countries"] as Record<string, unknown>[];
  const clubs = root["clubs"] as Record<string, unknown>[];
  const countryNames = new Map(countries.map(c=>[String(c["id"]),String(c["name"])]));
  const clubIds = new Set(clubs.map(c=>String(c["id"])));
  const rows = root["players"] as Record<string, unknown>[];
  const squads: DataPackImport["squads"] = {};
  const batchSize = 1500;
  for (let offset = 0; offset < rows.length; offset += batchSize) {
    const end = Math.min(offset + batchSize, rows.length);
    const players = rows.slice(offset, end).filter(p => clubIds.has(String(p["club"])) && p["name"]).map(p => {
      const dob = Number(p["dob"]);
      const year = Math.floor(dob / 10000);
      const age = year >= 1960 && year <= 2012 ? 2027 - year - (dob % 10000 > 101 ? 1 : 0) : undefined;
      const role = roles[String(p["role"])];
      return { ...p, clubId: p["club"], age, primaryPosition: role, role,
        secondaryPositions: roles[String(p["secondary"])], nationality: countryNames.get(String(p["nationality"])) };
    });
    const part = normalizeRows(players, undefined, true);
    appendSquads(squads,part);
    onBatch?.(part, end, rows.length);
  }
  if (!Object.keys(squads).length) throw new Error("A base oficial não contém elencos válidos.");
  return {version:1,importedAt:"2026-12-14T00:00:00.000Z",name:"Club Champions — base oficial",squads,countries,clubs,competitions:root["competitions"],logoCount:clubs.filter(c=>typeof c["logoPath"]==="string").length,metadata:Object.fromEntries(Object.entries(root).filter(([key])=>!["players","clubs","countries","competitions"].includes(key)))};
}

export function parseDataPack(text: string, fileName: string): DataPackImport {
  return packFromText(text, fileName);
}
type CompactPlayer = [string, string, Pos, number, number, number, number, string, boolean?, string?, Role?, string?, Role[]?, boolean?, string?, "transfermarkt"?];
type StoredDataPack = Omit<DataPackImport, "squads"> & { squads: Record<string, CompactPlayer[]> };

function openPackDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(PACK_DB, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(PACK_STORE)) request.result.createObjectStore(PACK_STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("Não foi possível abrir o armazenamento do DataPack."));
  });
}
function compactPack(pack: DataPackImport): StoredDataPack {
  return {
    ...pack,
    squads: Object.fromEntries(Object.entries(pack.squads).map(([clubId, players]) => [
      clubId, players.map(player => [player.id, player.name, player.pos, player.age, player.rating, player.value, player.wage, player.clubId, player.real, player.nationality,player.role,player.positionSource,player.secondaryRoles,player.positionUnknown,player.transfermarktId,player.positionVerified] as CompactPlayer),
    ])),
  };
}
function expandPack(value: StoredDataPack): DataPackImport {
  const dictionary=positionDictionary(value.metadata??{});
  const restore=(player:Player)=>{const raw=player.positionSource;const known=raw!=null?dictionary.get(raw):undefined;return restorePosition(known!==undefined?{...player,...parsePosition(known)}:player);};
  const squads = Object.fromEntries(Object.entries(value.squads ?? {}).map(([clubId, rows]) => [
    clubId, rows.map(row => repairPlayerValue(restore({ id: row[0], name: row[1], pos: row[2], age: row[3], rating: row[4], value: row[5], wage: row[6], clubId: row[7], ...(row[8]!=null?{real:row[8]}:{}),...(row[9]?{nationality:row[9]}:{}),
      ...(row[10]?{role:row[10]}:{}),...(row[11]?{positionSource:row[11]}:{}),
      ...(row[12]?{secondaryRoles:row[12]}:{}),...(row[13]!=null?{positionUnknown:row[13]}:{}),
      ...(row[14]?{transfermarktId:row[14]}:{}),...(row[15]?{positionVerified:row[15]}:{}) }))),
  ]));
  return { ...value, squads } as DataPackImport;
}
let initializingPack: Promise<void> | undefined;
export function initializeDataPackStorage(): Promise<void> {
  if (dataPackReady) return Promise.resolve();
  return initializingPack ??= initializeDataPackOnce().finally(()=>{initializingPack=undefined;});
}
async function initializeDataPackOnce(): Promise<void> {
  if (dataPackReady || typeof window === "undefined") return;
  const response = await fetch("/world/catalog.json", {signal:AbortSignal.timeout(30000)});
  if (!response.ok || response.headers.get("content-type")?.includes("text/html")) throw new Error("Base oficial indisponível.");
  cachedDataPack = await readWorld(await response.blob(), parseOfficialWorldCatalog);
  dataPackReady = true;
}
export async function saveDataPack(pack: DataPackImport): Promise<void> {
  if (typeof indexedDB === "undefined") throw new Error("O armazenamento de dados do aplicativo não está disponível.");
  const compact = compactPack(pack);
  try {
    // Ask the browser to preserve this game's IndexedDB data where supported.
    if (import.meta.env.MODE!=='android' && navigator.storage?.persist) await navigator.storage.persist();
  } catch {
    // Persistence permission is browser-controlled; continue and let IndexedDB report quota errors.
  }
  const db = await openPackDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PACK_STORE, "readwrite");
      tx.objectStore(PACK_STORE).put(compact, PACK_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Não foi possível gravar o DataPack."));
      tx.onabort = () => reject(tx.error ?? new Error("Armazenamento cheio ou gravação cancelada."));
    });
    cachedDataPack = pack;
    dataPackReady = true;
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (/quota|storage|space|full/i.test(message)) throw new Error("Não há espaço disponível no armazenamento do aplicativo para este DataPack.");
    throw error;
  } finally { db.close(); }
}
export function loadDataPack(): DataPackImport | null {
  return cachedDataPack;
}
export async function clearDataPack(): Promise<void> {
  const db = await openPackDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(PACK_STORE, "readwrite");
      tx.objectStore(PACK_STORE).delete(PACK_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error("Não foi possível remover o DataPack."));
    });
    cachedDataPack = null;
    try { localStorage.removeItem(DATAPACK_STORAGE_KEY); } catch { /* Ignore legacy storage errors. */ }
  } finally { db.close(); }
}
// Source: https://www.transfermarkt.com.br/asa-de-arapiraca/kader/verein/20092 (2026 snapshot). Game ratings and finances are estimates.
const asaRoster2026 = "Dida|GOL|38|60;Cris|GOL|35|58;Rafael Mariano|GOL|35|57;João Paulo|GOL|21|54;Cristian Lucca|DEF|35|61;Fábio Aguiar|DEF|37|62;Alysson Dutra|DEF|26|61;Roni Lobo|DEF|27|60;Danilo Santos|DEF|25|60;Jackson|DEF|24|59;Aílton|DEF|31|60;Wesley Costa|DEF|22|58;Mattheus Silva|DEF|28|60;Arthurzinho|DEF|25|59;Léo Príncipe|DEF|29|62;Paulinho|DEF|34|59;Pedro Colina|MEI|28|61;Allef|MEI|31|60;Jeferson Lopes|MEI|30|60;Ferreira|MEI|30|61;Léo Bahia|MEI|22|57;Vitor Lima|MEI|24|60;Natan Nunes|MEI|18|53;Richard Franco|MEI|33|62;Sammuel|MEI|24|59;Higor Leite|MEI|33|63;Jailson|MEI|33|62;Yohan Miranda|MEI|26|60;Motta|MEI|24|59;Gustavo Ramos|ATA|30|63;Wandson|ATA|28|61;Marquinhos Brazion|ATA|26|60;Léo Porfírio|ATA|21|57;Alex Bruno|ATA|27|65;Júnior Viçosa|ATA|36|61;Michel Douglas|ATA|34|60;Jonata|ATA|28|62;Vinícius Alves|ATA|26|60;Iarley|ATA|23|58;Iago|ATA|19|54";
export function dataPackSquad(clubId: string): Player[] {
  const imported = loadDataPack()?.squads?.[clubId];
  if (imported?.length) {const name=dataPackClubCatalog().find(c=>c.id===clubId)?.name??clubId;return imported.map(p=>repairPlayerValue(verifiedPosition(restorePosition(p),name)));}
  // Historical Transfermarkt snapshots: 28621, 36478, 18236, 11900. Sousa snapshot lacks goalkeepers; use normal fallback for missing positions elsewhere.
  const extraClub = dataPackClubCatalog().find(item => item.id === clubId);
  const extraRows: [string,string[],string][] = [["cascavel",["fccascavel","cascavelfc","futebolclubecascavel","fccascavelpr"],"Sidnei:23,André Luiz:30|Flávio Ramos:32,Geovane:29,Borech:24,Renan Cosenza:21,Zé Rodrigues:21,Ian Barreto:29,Paim:25,Libano:37,Cleiton:22|Pedro Peçanha:24,Vanderlei:21,Antony:21,Pedrinho:21,Vitor Amaral:21,Vitor Braga:31,Kevin Malthus:23,Choco:21,Robinho:32,Luiz Henrique:27,Willian Santos:26,Kauhe Galdino:20,Gustavo Andrade:20,Gustavo Amaro:20|Gabryel Freitas:23,Luizinho:21,Vitor Saci:28,João Victor:22,Haruna Hassan:21,Jonathan Palacios:21,Zé Carlos:22,Samuel Guedes:25,Cirilo:24"],["realnoroeste",["realnoroeste","realnoroestecfc","realnoroestees"],"Alexandre Castro:22,Giovani:29,Bruno Vale:20|Antonio Junior:23,Rômulo:29,Ismael:26,Thurran:26,Sorriso:27,Felipe Affonso:21,Gabriel Lisboa:24,Lucas Salvador:24,Ryan:22|Balbino:28,Darlan:37,Iranildo:29,Di Stefano:22,Mateus:22,Jaquison:26,Guila:25,Yuri:25,Erlon:29,GB:21,Edgar Neto:25,Matheus Recife:25,Lucas Farias:22|Léo Pará:31,Magno Costa:32,David Lima:26,Italo:23,Gilbert:20,Mauricio:22,Renato:22,Jorge Eduardo:23,Caça Rato Júnior:16"],["sousa",["sousa","sousaec","sousapb","sousaesporteclube"],"|Guizão:23,Neto Lisboa:21,Yan:27,Pedro Costa:23,Marcelo:27,Fernando Ceará:30,Julio César:18,Gilmar:32,Crystian:33,Iranilson:32,Gustavinho:21,João Pedro:18|Everton Heleno:35,Tássio:33,Hebert:28,Felipe Jacaré:29,Nathan:23,Ciro:22,Pereira:19,Guimarães:30,Diego Viana:31,Gianlucas:31,Natalício:25|Veraldo:26,Luis Henrique:27,Kiko:29,Mateuzinho:32,Lucas Zanatelli:27,Bambam:32,Matheus Bambu:23,Estevan:21,Marcos Papa:26"],["mixto",["mixto","mixtoec","mixtomt","mixtoesporteclube"],"Gustavo:37,Glaycon:37,Lucas Gomes:24|Jackson:36,Romércio:29,Lucas Straub:31,Guilherme Cerqueira:24,Rael:27,Joazi:29,Índio:23|Henrique Lordelo:25,Vinicius Yuji:22,Robson Lopes:34,Esquerdinha:23,Filipe Fraga:26,Gustavo Xuxa:33,Flávio Mendonça:23,Maurício Oliveira:24|Luidy:29,Dionathã:28,Gabriel Justino:27,Jenison:35,Di María:27,Wanderson:23"]];
  const extraRoster = extraRows.find(([key,aliases])=>extraClub && ([extraClub.name,extraClub.short].some(name=>aliases.includes(normalizedName(name))) || (key==="cascavel" && normalizedName(extraClub.name)==="cascavel" && normalizedName(extraClub.city??"")==="cascavel")));
  if(extraRoster) return extraRoster[2].split("|").flatMap((group,p)=>group.split(",").filter(Boolean).map((entry,i):Player=>{const [name="Atleta da base", ageText]=entry.split(":");const age=Number(ageText), special=name==="Caça Rato Júnior", fictional=extraRoster[0]==="realnoroeste"&&["Bruno Vale","Lucas Farias","Caça Rato Júnior"].includes(name);const rating=special?58:age<21?56:61;return {id:clubId+"-extra2026-"+p+"-"+i,clubId,name,age,rating,pos:(["GOL","DEF","MEI","ATA"] as Pos[])[p]!,value:rating*10000,wage:rating*100,real:!fictional,nationality:name==="Haruna Hassan"?"Nigéria":name==="Jonathan Palacios"?"Colômbia":"Brasil",...(special?{potential:99}:fictional?{potential:65}:{})};}));
  // Transfermarkt 2026: CRAC 12602; Ferroviário CE 11931.
  const batchClub = dataPackClubCatalog().find(item => item.id === clubId);
  const batchRows: [string,string[],string][] = [["crac",["crac","cracgo","cluberecreativoeatleticocatalano"],"Vinícius Almeida:26,Cleriston:34,Hudson Gabriel:21|Gustavo Henrique:34,Da Silva:25,Joanderson:27,Vitor Mota:21,Arthur:17,Marcílio:30,Romário:32,Gabriel Fontes:26,Raí:18,Luan Sales:25,Raphinha:32,Lucas Lima:25|Eduardo Vinícius:21,Jefferson:33,Eduardo Menezes:28,Robson Alemão:31,João Felipe:24,Jair:25,Caio Cunha:24,Talison:28,Misael Xavier:24|Luiz Fernando:28,Valter Bala:28,Iago Martins:32,Ruan Freitas:24,Vitor Hugo:22,Robinho:22,Vanderson:25,Rafhael Lucas:33,Lorran:31,Alex Choco:24,Reidiner Cairú:22,Lucão:26"],["ferroviarioce",["ferroviarioce","ferroviarioac","ferroviarioatleticoclubece"],"Sivaldo Júnior:25,Victor Brasil:33|Pablo Maldini:26,Tiago Santana:28,Iago Reis:26,Bruno Miranda:27,Reginaldo:24,Pedro Gomes:24,Thomas Luciano:24,Geo:22|Fernando Portel:26,Raphael Freitas:24,Luan:21,Victor Diotti:21,Paulo Rodrigo:23,Lucas Black:26,Caio Bahia:24,Thálisson:23,Brayan:21|Pablinho:22,Thiago Pulga:21,Carlinhos:28,Yair Mena:26,Felipe Hulk:30,Kiuan:22,Ciel:44,Jefinho:32,Camilo:28,Iago Honorato:21"]];
  const batchRoster = batchRows.find(([key,aliases]) => batchClub && ([batchClub.name,batchClub.short].some(name=>aliases.includes(normalizedName(name))) || (key==="ferroviarioce" && normalizedName(batchClub.name)==="ferroviario" && normalizedName(batchClub.city??"")==="fortaleza")));
  if(batchRoster) return batchRoster[2].split("|").flatMap((group,p)=>group.split(",").map((entry,i):Player=>{const [name="Atleta da base", ageText]=entry.split(":");const age=Number(ageText),rating=age<21?56:61;return {id:clubId+"-tm2026-"+p+"-"+i,clubId,name,age,rating,pos:(["GOL","DEF","MEI","ATA"] as Pos[])[p]!,value:rating*10000,wage:rating*100,real:true,nationality:name==="Yair Mena"?"Colômbia":"Brasil"};}));
  // Central SC historical 2026 roster: https://www.transfermarkt.com.br/central-sport-club-pe-/kader/verein/21409
  const centralClub = dataPackClubCatalog().find(item => item.id === clubId);
  if (centralClub && ([centralClub.name, centralClub.short].some(name => ["centralpe","centralsc","centralsportclub","centralcaruaru","centralsportclubpe"].includes(normalizedName(name))) || (normalizedName(centralClub.name)==="central" && normalizedName(centralClub.city ?? "").includes("caruaru")))) {
    return "Milton Raphael:35,Lucas Ferreira:28,Luiz Ricardo:24|Luizão:35,Tiago Bettim:26,Hitalo Rogério:37,Lazarini:31,Janelson:29,Filipe Ramon:33,Jackson:32,Guilherme Lucena:32,Augusto Potiguar:30|Pedro Bambu:38,Diego Aragão:39,Tauan:34,Wanderson:27,Henrique Lucena:19,Natan:26,Kauê:29,Gabriel Pires:27,Ewerton:32,Tomás Dias:26,Marcelinho:27,Thiaguinho:25|Pingo:35,Erick Cunha:25,Bruninho:30,Leozynho:24,Ruan:24,Yuri Mamute:31,Luiz Paulo:35,Caio Vinicius:27,Flavio:20".split("|").flatMap((group,p) => group.split(",").map((entry,i): Player => {
      const [name="Atleta da base", ageText] = entry.split(":"); const age=Number(ageText), rating=age<21?56:61;
      return {id:clubId+"-central2026-"+p+"-"+i,clubId,name,age,rating,pos:(["GOL","DEF","MEI","ATA"] as Pos[])[p]!,value:rating*10000,wage:rating*100,real:true,nationality:"Brasil"};
    }));
  }
  // Transfermarkt snapshots: club IDs 32991, 33050, 16837, 3973. Visible rows only; some snapshots are incomplete.
  const dClub = dataPackClubCatalog().find(item => item.id === clubId);
  const dRows: [string,string[],string][] = [["juazeirense",["juazeirense","sdjuazeirense","sdjuazeirenseba"],"Pedro Campanelli:30,Thiago Santos:35|Victor Ramos:37,Fernando Dias:26,Eduardo Rosado:27,Zé Romário:32,Murilo Rian:20,Daniel Nazaré:37,Felipe Vasconcelos:25,Leandro:26,Rafael Mandacaru:27,Breno:24|Elivélton:34,Bruno Sena:33,Waguinho:42,Thierry:21,Douglas Nathan:23,Bino:26,Wanderson:20,Breno Rayck:21,Juninho Tardelli:42,Romarinho:26,Arthur Caculé:34|Luan Davidson:21,Marlon:21,Diki:25,Alex Oliveira:26,Adriano Pardal:38,Bravo:31,Ceará:29,Edson Pernambucano:30"],["jacuipense",["jacuipense","ecjacuipense"],"Italo Vinicius:24,Eric Santos:22,Marcelo:30|Talisca:23,Matheus Cabral:27,Jhones Germano:21,Daniel Costa:20,Railon:31,Weverton:26,Geferson:31,Vicente:31,Vicente:26,Hugo Moura:26|Guilherme Rend:27,Vinícius Amaral:24,Romário Mota:19,Gabriel Pereira:29,Thiago:24,Mizael Junior:21,David:25|Thiaguinho:32,Ruan Nascimento:25,Alison Daniel:26,Thiaguinho:28,William:23,Flavinho:27,João Pedro:18,Pedro Henrique:28"],["cianorte",["cianorte","cianortefc"],"Felipe Garcia:38,Igor:37,Alesson Brotto:22,Luiz Fabiano:20,Guilherme Lopes:22|Jackson:25,Iago:23,Ramom Soares:23,Allan Passos:22,Diogo Marezi:21,Evilazaro:19,Sony:22,Didi:20,David Cabeça:20,Paulo Roberto:20,Cristovam:35,Nicolas Rizzardi:20|Dener:31,Luciano:23,Caíke:21,Wagner Manaus:27,Ibson:22,Ygor Ortega:20,Arthur Rafael:19,André:18,Netto:19,David Kauã:21,Hiago Monteiro:23,Luan:18|Bruno Dentinho:25,Guilherme Beléa:24,Lucas Aruba:22,Alessandro Vinícius:27,Reifit:24,Felipe Laurindo:21,Pedoca:23,Robinho:22,Carlito Thiago:21,Crysthyan Lucas:21,Daniel Adisa:21"],["brasiliense",["brasiliense","brasiliensefc","brasiliensedf"],"Matheus Kayser:31,Agenor:29,Guilherme:21,Jeferson Hermes:30,Murilo:24|David Braz:39,Genílson:35,Fábio Sanches:35,Victor Sallinas:34,Igor Carmino:21,Vitor Lucena:22,Daniel Vançan:29,Jhonathan Moc:35,Hugo Mendes:22,Netinho:32,Vitor Marinho:24,Dharllyson:22,Caetano:23|Hippólito:26,Tartá:34,Regino Sousa:27,Matheus Tavares:21,Vítor Lucas:18,Marcos Júnior:31,Gustavo Lila:24,Serginho:35,Júnior Timbó:35,Marlone:34,Jean Pyerre:28,Matheus Nolasco:31,Geovani:34,Pedro Talisca:28,Gabriel Kersul:22|Matheuzinho:31,Marcelo Cirino:34,Caio Hones:24,Gabryel Martins:24,Renê:26"]];
  const dRoster = dRows.find(([,aliases]) => dClub && [dClub.name,dClub.short].some(name => aliases.includes(normalizedName(name))));
  if (dRoster) return dRoster[2].split("|").flatMap((group,p) => group.split(",").map((entry,i): Player => {
    const [name="Atleta da base", ageText] = entry.split(":");
    const age = Number(ageText), rating = age < 21 ? 56 : 61;
    return {id: clubId+"-tm-"+p+"-"+i,clubId,name,age,rating,pos:(["GOL","DEF","MEI","ATA"] as Pos[])[p]!,value:rating*10000,wage:rating*100,real:true,nationality:name==="Daniel Adisa"?"Nigéria":"Brasil"};
  }));
  // Nacional-AM 2026 historical roster: https://resultadodefutebol.com.br/time/nacional-am-7781
  const nacionalClub = dataPackClubCatalog().find(item => item.id === clubId);
  if (nacionalClub && ([nacionalClub.name, nacionalClub.short].some(name => ["nacionalam","nacionalfcam","nacionalmanaus","nacionalfcmanaus"].includes(normalizedName(name))) || (["nacional","nacionalfc","nacionalfutebolclube"].includes(normalizedName(nacionalClub.name)) && normalizedName(nacionalClub.city).includes("manaus")))) {
    return "Caio Alan|GOL|28|62;Igor Rayan|GOL|32|61;Lucas Rhuan|GOL|19|55;Anderson Alagoano|DEF|34|62;Anderson Salles|DEF|38|64;Caio Callyman|DEF|27|61;Michel|DEF|24|60;Fredson|DEF|34|63;João Barbieri|DEF|24|60;Luan|DEF|21|57;Mateus Müller|DEF|30|63;Miliano|DEF|30|62;Thiago Oliveira|DEF|23|59;Wendel|DEF|27|61;Adenilson|MEI|31|62;Erick Varão|MEI|29|64;Ícaro Alves|MEI|29|61;Kaio Wilker|MEI|33|63;Mardley|MEI|31|61;Philippe Guimarães|MEI|34|62;Rafa Marcos|MEI|26|60;Rodrigo|MEI|23|59;Caio Mancha|ATA|33|63;Cocote|ATA|21|59;Giva|ATA|32|63;Hernane|ATA|39|64;Kevin Mercado|ATA|30|63;Renanzinho|ATA|24|61;Ryan Luka|ATA|22|60;Sassá|ATA|31|65;Vitinho|ATA|23|60".split(";").map((row, index): Player => {
      const [name="Atleta da base", pos, ageText, ratingText] = row.split("|");
      const age = Number(ageText), rating = Number(ratingText);
      return { id: clubId + "-nacionalam2026-" + index, clubId, name, pos: pos as Pos, age, rating, value: rating * 10000, wage: rating * 100, real: true, nationality: name === "Kevin Mercado" ? "Equador" : "Brasil" };
    });
  }
  // Goiatuba 2026 snapshot: https://www.transfermarkt.com.br/goiatuba-ec/kader/verein/8567/saison_id/2025/plus/1
  const goiatubaClub = dataPackClubCatalog().find(item => item.id === clubId);
  if (goiatubaClub && [goiatubaClub.name, goiatubaClub.short].some(name => ["goiatuba","goiatubaec","goiatubago","goiatubaesporteclube","goiatubaesporteclubego"].includes(normalizedName(name)))) {
    return "Omar|GOL|36|62;Marcos Daniel|GOL|28|61;José Catula|GOL|22|56;Victor Hugo|DEF|17|53;Euller|DEF|31|63;Renato Vischi|DEF|28|62;Lucas Balardin|DEF|31|62;Erik Henrique|DEF|28|61;Davi Cristovão|DEF|23|60;Roger Henrique|DEF|26|61;Frank|DEF|25|61;Rafael Castro|DEF|21|57;Felipe Alves|DEF|25|60;Fabio Sá|DEF|31|62;Renan Silva|DEF|22|59;Vinícius Tsumita|MEI|28|63;Fagner|MEI|37|60;Matheus Obina|MEI|23|60;Davi Alves|MEI|18|54;Jaqueta|MEI|18|53;Daniel de Pauli|MEI|26|65;Daniel Costa|MEI|38|62;Thalles|MEI|28|63;Alef Leite|MEI|32|61;Julio Vitor|ATA|25|62;Marcos Nunes|ATA|36|60;Higor|ATA|21|58;Vini Hora|ATA|20|59;Jean Silva|ATA|37|61;Gabriel Silva|ATA|22|60;Alex Henrique|ATA|41|59;Bruno Nunes|ATA|35|62;Gui Sales|ATA|25|63;Erick Monteiro|ATA|22|58;Enzo Gabriel|ATA|18|54".split(";").map((row, index): Player => {
      const [name="Atleta da base", pos, ageText, ratingText] = row.split("|");
      const age = Number(ageText), rating = Number(ratingText);
      return { id: clubId + "-goiatuba2026-" + index, clubId, name, pos: pos as Pos, age, rating, value: rating * 10000, wage: rating * 100, real: true, nationality: "Brasil" };
    });
  }
  // Gama 2026 snapshot: https://www.transfermarkt.com.br/sociedade-esportiva-do-gama-df/startseite/verein/7014
  const gamaClub = dataPackClubCatalog().find(item => item.id === clubId);
  if (gamaClub && [gamaClub.name, gamaClub.short].some(name => ["gama","gamadf","segama","sociedadeesportivadogama","sociedadeesportivadogamadf"].includes(normalizedName(name)))) {
    return "Renan Rinaldi|GOL|33|63;Leandro|GOL|37|59;Leonardo|GOL|22|56;Wellington|DEF|34|61;Zulu|DEF|28|63;PV|DEF|28|60;Darlan|DEF|23|62;Lucas Piauí|DEF|31|62;Gabriel Lima|DEF|23|60;Jonathan|DEF|22|58;Lucão|DEF|24|59;Toninho|DEF|34|60;Michel|DEF|31|63;Iranilson|DEF|33|60;Moisés Ribeiro|MEI|35|63;Lúcio|MEI|30|62;David Lucas|MEI|27|63;Gabriel Galhardo|MEI|32|61;Russo|MEI|30|60;Renato Soares|MEI|27|64;Lucas Lourenço|MEI|25|64;Danilinho|MEI|27|61;Willian Júnior|MEI|27|63;Luan|ATA|37|60;Kennedy|ATA|29|62;De Paula|ATA|27|62;Klenisson|ATA|31|61;Henrique Almeida|ATA|35|65;Felipe Clemente|ATA|27|66;Ramon|ATA|25|64;Daniel Guerreiro|ATA|32|60".split(";").map((row, index): Player => {
      const [name="Atleta da base", pos, ageText, ratingText] = row.split("|");
      const age = Number(ageText), rating = Number(ratingText);
      return { id: clubId + "-gama2026-" + index, clubId, name, pos: pos as Pos, age, rating, value: rating * 10000, wage: rating * 100, real: true, nationality: "Brasil" };
    });
  }
  const club = dataPackClubCatalog().find(item => item.id === clubId);
  if (!club || ![club.name, club.short].some(name => ["asa","asaal","asaarapiraca","asade arapiraca".replace(/ /g,""),"agremiacaosportivaarapiraquense"].includes(normalizedName(name)))) return [];
  return asaRoster2026.split(";").map((row, index): Player => {
    const [name="Atleta da base", pos, ageText, ratingText] = row.split("|");
    const age = Number(ageText), rating = Number(ratingText);
    return { id: clubId + "-asa2026-" + index, clubId, name, pos: pos as Pos, age, rating, value: rating * 10000, wage: rating * 100, real: true, nationality: name === "Richard Franco" ? "Paraguai" : "Brasil" };
  });
}
