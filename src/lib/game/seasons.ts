import {recordAiDevelopment} from "./player-development";
import {recordSeasonReputation} from "./league-reputation";
import {recordOperations} from "./sport-operations";
import {recordWorldCommerce} from "./world-commercial";
import {recordWorldCondition} from "./world-condition";
import {recordFacilityMatch,inspectVenue,pitchEffects} from "./facility-management";
import {drawRandom as cupDrawRandom,shuffled as cupShuffled} from "./competition-draw";
import {initialFormat,nextFormat,formatFinished,promotedByPlayoff,isLibertadores,isSudamericana,linkedSouthAmerica,matchdayFormat} from "./matchday-formats";
import {fixtureGroups} from "./competition-draw";
import {phaseCalendar,stageOffset,annualPhaseSlots,brazilA2027} from "./annual-calendar";
import {trackAnnualMatch,calculateAwards,type Participant} from "./annual-awards";
import {brazilCupName,libName,sulName} from "./south-american-catalog";
import {championOf,countryLeagueTier,rankedLeague,renewContinentalPlaces,directExchangeCount,accessPairs,accessPlayoffFixtures,accessExchange} from "./competition-qualification";
import { CLUBS, clubById, registerClubIdentities, type Club } from './clubs';
import { dataPackClubCatalog, dataPackCompetitionCatalog, dataPackClubDirectory } from './datapack';
import { agePlayer, addDays, advanceDay, advanceDaySteps, aiSquad, bestEleven, matchEleven, matchLineStrength, computeTable, generateSquad, playerValue, playerWage, refreshMarket, seeded, teamRating, type CareerV2, type Fixture, type Player, type Row } from './career';
import { ensureTraits } from './player-traits';
import { simulateMatch } from '@/lib/career/simulation';
import {coachFormation,coachTactics,recordAiResult} from './world-coaches';
import {retireRoster} from './world-retirement';
import {tacticalStrength} from './tactics';
import { brDay, trackSeason } from './bux';
import {clubLife} from "./club-life";
import {dressingRoom} from "./dressing-room";

export type Goal = { clubId: string; playerId: string; player: string; assistId?: string; assist?: string; minute: number };
export type SeasonArchive = { year: string; divisions: Record<string, string[]>; fixtures: Fixture[]; cup: Fixture[]; tables: Record<string, Row[]>; relegated: string[]; promoted: string[]; cupWinner?: string; leaders: Leader[] };
export type SeasonState = { schema: 1; calendarRevision?: number; divisions: Record<string, string[]>; clubs: Club[]; cup: Fixture[]; history: SeasonArchive[]; competitionMeta?: import('./datapack').DataPackCompetition[]; competitionFixtures?: Record<string, Fixture[]>; reference?: SeasonReference };
export type SeasonReference = { year: string; source: 'API-Football'; verifiedAt: string | null; fixtures: { id: number; date: string; home: number; away: number; hg: number | null; ag: number | null; round: string }[]; standings: { rank: number; team: { name: string }; points: number; all: { played: number } }[]; scorers: { name: string; club: string; goals: number | null; assists: number | null }[]; assists: { name: string; club: string; goals: number | null; assists: number | null }[]; unavailable: string[] };
export type Leader = { playerId: string; player: string; clubId: string; goals: number; assists: number };
const clubIndexes=new WeakMap<Club[],{length:number;byId:Map<string,Club>}>();
function indexedClub(rows:Club[]|undefined,id:string){
 if(!rows)return undefined;
 let index=clubIndexes.get(rows);
 if(!index||index.length!==rows.length){index={length:rows.length,byId:new Map(rows.map(c=>[c.id,c]))};clubIndexes.set(rows,index);}
 return index.byId.get(id)??rows.find(c=>c.id===id);
}
export const careerClub = (c: CareerV2, id: string) => {
 const imported=indexedClub(dataPackClubCatalog(),id),saved=indexedClub(c.seasonState?.clubs,id);
 const known=[imported,saved].find(x=>x&&x.name&&!/^\d+$/.test(x.name));
 const legacy=known?undefined:c.worldClubs?.find(x=>x.id===id&&x.name&&!/^\d+$/.test(x.name));
 const club=known??(legacy?{...clubById(id),id,name:legacy.name,short:legacy.name.slice(0,3).toUpperCase()}:clubById(id));
 const stadium=id===c.clubId?c.stadium:c.profession?.archives[id]?.stadium;return stadium?.name?{...club,stadium:stadium.name,capacity:stadium.capacity}:club;
};
export const divisionOf = (c: CareerV2, id = c.clubId) => Object.entries(c.seasonState?.divisions ?? { A: CLUBS.map(x => x.id) }).find(([, ids]) => ids.includes(id))?.[0] ?? 'A';
export const leagueFixtures = (c: CareerV2, division = divisionOf(c)) => [...c.fixtures, ...Object.values(c.seasonState?.competitionFixtures ?? {}).flat()].filter(f => f.competition !== 'cup' && (f.division ?? f.competitionId ?? 'A') === division);
export const competitionRules = (c:CareerV2,id:string) => c.seasonState?.competitionMeta?.find(comp=>comp.id===id)?.rules;
export const seasonTable = (c: CareerV2, division = divisionOf(c)) => computeTable(leagueFixtures(c, division), c.seasonState?.divisions[division],competitionRules(c,division));
export const allFixtures = (c: CareerV2) => [...c.fixtures, ...c.seasonState?.cup ?? [], ...Object.values(c.seasonState?.competitionFixtures ?? {}).flat()].sort((a, b) => a.date.localeCompare(b.date) || (a.competition === 'cup' ? 1 : -1));
export const seasonFinished = (c: CareerV2) => { if(accessPairs(c.seasonState?.competitionMeta??[],c.seasonState?.competitionFixtures??{}).some(x=>x.ready&&!c.seasonState?.competitionFixtures?.[x.id]?.length))return false; if(!Object.entries(c.seasonState?.competitionFixtures??{}).every(([id,rows])=>{const comp=c.seasonState?.competitionMeta?.find(x=>x.id===id);return !comp||formatFinished(comp,rows);}))return false; const cups = [c.seasonState?.cup ?? [], ...Object.values(c.seasonState?.competitionFixtures ?? {}).filter(rows => !rows.some(f=>f.formatPhase)&&rows.some(f => f.competition === 'cup'))]; return allFixtures(c).every(f => f.hg != null && f.ag != null) && cups.every(rows => { const last = Math.max(0, ...rows.map(f => f.round)); const final = rows.filter(f => f.round === last); return !rows.length || (final.length === 1 && !!final[0]?.winner) || (/recopa/i.test(final[0]?.competitionName??"") && final.length===2 && final.every(f=>f.hg!=null) && !!final.find(f=>f.id?.endsWith("-volta"))?.winner); }); };

export function clubCompetitions(clubId: string) {
  const valid = new Set(dataPackClubCatalog().map(club => club.id));
  return dataPackCompetitionCatalog().filter(comp => comp.type !== 'national' && comp.teamIds.includes(clubId)).map(comp => ({ ...comp, teamIds: [...new Set(comp.teamIds.filter(id => valid.has(id)))] }));
}

/** Additive and idempotent: existing fixtures, players and results are never replaced. */
function isPaulista(name:string) { return /paulist/i.test(name) && !/copa paulista|sub.?20|sub.?17/i.test(name); }
function paulistaFixtures(ids:string[], year:string, id:string, name:string, start:string):Fixture[] {
  return roundRobin(ids,year,id,start).filter(f=>f.round<=Math.min(8,ids.length-1+(ids.length%2))).map(f=>({...f,competitionId:id,competitionName:name}));
}
function domesticCompetitionScope(clubId:string){
  const catalog=dataPackCompetitionCatalog();
  const own=catalog.filter(comp=>comp.teamIds.includes(clubId));
  const countries=new Set(own.filter(comp=>comp.type==="league"&&comp.country).map(comp=>comp.country));
  const nationalIds=new Set(catalog.filter(x=>x.type==="league"&&countries.has(x.country)).flatMap(x=>x.teamIds));
  const continental=catalog.filter(x=>x.type==="international"&&x.teamIds.some(id=>nationalIds.has(id)));
  const south=continental.some(x=>isLibertadores(x)||isSudamericana(x));
  const european=continental.some(x=>/champions league|europa league|conference league/i.test(x.name)&&!/afc|caf|concacaf|ofc/i.test(x.name));
  return catalog.filter(comp=>comp.teamIds.includes(clubId)||((comp.type==="league"||comp.type==="cup")&&!!comp.country&&countries.has(comp.country))||continental.includes(comp)||(south&&(isLibertadores(comp)||isSudamericana(comp)))||(european&&comp.type==="international"&&/europa league|conference league/i.test(comp.name)));
}
export function initializeSeason(c: CareerV2): CareerV2 {
  // Legacy demo matches omitted competition; retain scores and normalize only missing fields.
  if(c.fixtures.some(f=>!f.competition)) c={...c,fixtures:c.fixtures.map(f=>f.competition?f:{...f,competition:'league',division:f.division??'A'})};
  if (c.seasonState) {
    let activeState: SeasonState = c.seasonState;
    registerClubIdentities(activeState.clubs??[]);
    const catalogue=dataPackClubCatalog();
    const current=new Map(catalogue.map(x=>[x.id,x]));
    const repaired=(activeState.clubs??[]).map(x=>{const known=current.get(x.id);return known&&known.name&&!/^\d+$/.test(known.name)?{...x,name:known.name,short:known.short}:x;});
    if(repaired.some((x,i)=>x.name!==activeState.clubs[i]?.name||x.short!==activeState.clubs[i]?.short)){
      activeState={...activeState,clubs:repaired};
      c={...c,seasonState:activeState};
    }
    // Update only untouched group calendars. Played matches, confirmed groups
    // in active competitions and phase qualification results remain immutable.
    if(activeState.calendarRevision===8){
      const next=structuredClone(c),state=next.seasonState!;let changed=false;
      for(const comp of state.competitionMeta??[]){
        const rows=state.competitionFixtures?.[comp.id],p=matchdayFormat(comp);
        if(!rows?.length||!p?.groups||p.groups<2||p.mls||p.regionalSwiss||rows.some(f=>f.competition==="cup"))continue;
        if(new Set(rows.map(f=>f.formatPhase??"Fase regular")).size!==1)continue;
        if(rows.some(f=>f.hg!=null||f.ag!=null)){
          if(rows.every(f=>!f.formatGroup)&&!p.seasonal){
            const recovered=fixtureGroups(rows);
            if(recovered.length===p.groups&&recovered.every(g=>g.ids.length===comp.teamIds.length/p.groups!)){
              for(const g of recovered)for(const f of g.fixtures){f.formatGroup=g.name;f.formatPhase="Fase regular";}
            }
          }
          continue;
        }
        const generated=initialFormat(comp,comp.teamIds,c.season,addDays(c.date,1),linkedSouthAmerica(state.competitionMeta??[]));
        if(generated?.length&&generated.every(f=>f.competition!=="cup")&&generated.length===rows.length){state.competitionFixtures![comp.id]=generated;changed=true;}
      }
      state.calendarRevision=9;if(changed)interleaveCalendar(allFixtures(next),addDays(c.date,1),c.season);c=next;activeState=next.seasonState!;
    }
    if((activeState.calendarRevision??0)>=6&&(activeState.calendarRevision??0)<8){
      const next=structuredClone(c),state=next.seasonState!;let changed=false;
      const valid=new Set(dataPackClubCatalog().map(x=>x.id));
      const scope=domesticCompetitionScope(c.clubId).filter(x=>x.type==="international"&&!/recopa|super cup|supercopa/i.test(x.name)).map(x=>({...x,teamIds:x.teamIds.filter(id=>valid.has(id))}));
      state.competitionMeta??=[];state.competitionFixtures??={};
      for(const comp of scope)if(!state.competitionMeta.some(x=>x.id===comp.id)&&comp.teamIds.length>=2)state.competitionMeta.push(comp);
      const lib=state.competitionMeta.find(x=>isLibertadores(x)&&x.teamIds.length===47);
      const oldLib=lib?state.competitionFixtures[lib.id]:undefined;
      const linked=linkedSouthAmerica(state.competitionMeta)&&!!lib&&(!oldLib?.some(f=>f.hg!=null&&f.away!=="BYE")||oldLib.some(f=>f.formatPhase==="Pré-Libertadores 1"));
      for(const comp of state.competitionMeta){
        const rows=state.competitionFixtures[comp.id];if(rows?.some(f=>f.hg!=null&&f.away!=="BYE"))continue;
        const updated=initialFormat(comp,state.divisions[comp.id]??comp.teamIds,c.season,addDays(c.date,1),linked);
        if(updated?.length){state.competitionFixtures[comp.id]=updated;changed=true;}
        else if(updated===undefined&&!rows?.length&&comp.type==="international"&&comp.teamIds.length>=2&&!/recopa|super cup|supercopa/i.test(comp.name)){
          state.competitionFixtures[comp.id]=cupRound(comp.teamIds,1,addDays(c.date,4),c.season).map(f=>({...f,id:comp.id+"-"+f.id,competitionId:comp.id,competitionName:comp.name}));changed=true;
        }
      }
      const members=new Set(state.competitionMeta.flatMap(comp=>comp.teamIds)),existing=new Set(state.clubs.map(x=>x.id));
      state.clubs.push(...dataPackClubCatalog().filter(x=>members.has(x.id)&&!existing.has(x.id)));
      state.calendarRevision=8;if(changed)interleaveCalendar(allFixtures(next),addDays(c.date,1),c.season);c=next;activeState=next.seasonState!;
    }
    for(const [id,rows] of Object.entries(activeState.competitionFixtures??{}))if(/recopa/i.test(rows[0]?.competitionName??"")&&!rows.some(f=>f.id?.endsWith("-volta"))&&rows.every(f=>f.hg==null))delete activeState.competitionFixtures![id];
    if((activeState.calendarRevision??0)<5 && allFixtures(c).some(f=>f.hg==null && f.competition==="league" && (f.competitionId==="1410" || /brasileir.*serie a|serie a.*brasileir/.test((f.competitionName??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase())))){
      const migrated=structuredClone(c);
      interleaveCalendar(allFixtures(migrated),addDays(migrated.date,1),migrated.season);
      migrated.seasonState!.calendarRevision=5;
      c=migrated;activeState=migrated.seasonState!;
    }
    const memberships = domesticCompetitionScope(c.clubId);
    // V38 repair: recreate only untouched broken South American competitions.
    // Completed matches and old season archives are never overwritten.
    if((activeState.calendarRevision??0)>=8&&(activeState.calendarRevision??0)<10&&memberships.length){
      const next=structuredClone(c),state=next.seasonState!;
      state.competitionMeta??=[];state.competitionFixtures??={};
      const known=new Map(dataPackClubCatalog().map(x=>[x.id,x])),added:Fixture[]=[];
      const candidates=memberships.filter(x=>brazilCupName(x.name)||libName(x.name)||sulName(x.name));
      const needs=(comp:typeof candidates[number])=>{
        const existing=state.competitionMeta!.find(x=>x.id===comp.id||brazilCupName(comp.name)&&brazilCupName(x.name));
        const rows=existing?state.competitionFixtures![existing.id]??[]:[];
        if(rows.some(f=>f.away!=="BYE"&&f.home!=="BYE"&&(f.hg!=null||f.ag!=null)))return false;
        return !existing||!rows.length||existing.teamIds.length<comp.teamIds.length||brazilCupName(comp.name)&&!rows.some(f=>f.formatPhase);
      };
      const replacements=candidates.filter(needs).map(comp=>({...comp,teamIds:comp.teamIds.filter(id=>known.has(id))})).filter(x=>x.teamIds.length>=2);
      const planned=[...state.competitionMeta.filter(x=>!replacements.some(r=>x.id===r.id||brazilCupName(r.name)&&brazilCupName(x.name))),...replacements];
      const lib=planned.find(isLibertadores);
      const oldLib=lib?state.competitionFixtures[lib.id]:undefined;
      const libIsReplacing=!!lib&&replacements.some(x=>x.id===lib.id);
      const linked=linkedSouthAmerica(planned)&&!!lib&&(libIsReplacing||!oldLib?.some(f=>f.hg!=null)||oldLib.some(f=>f.formatPhase==="Pré-Libertadores 1"));
      for(const comp of replacements){
        const formatted=initialFormat(comp,comp.teamIds,c.season,addDays(c.date,2),linked);
        // A linked cup may need a completed, compatible Libertadores phase.
        // Keep the old metadata/calendar if the replacement cannot be played.
        if(!formatted?.length)continue;
        const prior:import("./datapack").DataPackCompetition|undefined=state.competitionMeta.find(x=>x.id===comp.id||brazilCupName(comp.name)&&brazilCupName(x.name));
        if(prior)delete state.competitionFixtures[prior.id];
        state.competitionMeta=state.competitionMeta.filter(x=>x.id!==comp.id&&x.id!==prior?.id);state.competitionMeta.push(comp);
        state.competitionFixtures[comp.id]=formatted;added.push(...formatted);
      }
      const members=new Set(state.competitionMeta.flatMap(x=>x.teamIds)),existing=new Set(state.clubs.map(x=>x.id));
      state.clubs.push(...[...known.values()].filter(x=>members.has(x.id)&&!existing.has(x.id)));
      state.calendarRevision=10;
      if(added.length)interleaveCalendar(allFixtures(next),addDays(c.date,1),c.season);
      c=next;activeState=next.seasonState!;
    }
    if((activeState.calendarRevision??0)<6){
      const expanded=structuredClone(c), state=expanded.seasonState!;
      const known=new Set(dataPackClubCatalog().map(club=>club.id));
      state.competitionFixtures??={};
      const added:Fixture[]=[];
      for(const comp of memberships){
        if(state.competitionFixtures[comp.id]?.length||/recopa/i.test(comp.name)||comp.type==="national")continue;
        const ids=[...new Set(comp.teamIds)].filter(id=>known.has(id));
        if(ids.length<2)continue;
        let rows:Fixture[];
        const formatted=initialFormat(comp,ids,c.season,addDays(c.date,1),linkedSouthAmerica(memberships));
        if(formatted!==undefined){rows=formatted;if(comp.type==="league")state.divisions[comp.id]=ids;}
        else if(isPaulista(comp.name))rows=paulistaFixtures(ids,c.season,comp.id,comp.name,addDays(c.date,1));
        else if(comp.type==="league"){
          const format=comp.id==="13200"?{groups:16,teamsPerGroup:6}:comp.rules?.groupFormat;
          const groups=format&&ids.length===format.groups*format.teamsPerGroup?Array.from({length:format.groups},(_,i)=>ids.filter((_,j)=>j%format.groups===i)):[ids];
          rows=groups.flatMap(group=>roundRobin(group,c.season,comp.id,addDays(c.date,1))).map(f=>({...f,competitionId:comp.id,competitionName:comp.name}));
          state.divisions[comp.id]=ids;
        }else if(/copa do brasil/i.test(comp.name))rows=brazilCupRound(brazilCupEntrants(ids,1),1,c.season,comp.id,comp.name);
        else rows=cupRound(ids,1,addDays(c.date,1),c.season).map(f=>({...f,id:comp.id+"-"+f.id,competitionId:comp.id,competitionName:comp.name}));
        state.competitionFixtures[comp.id]=rows;added.push(...rows);
      }
      state.competitionMeta=[...new Map([...(state.competitionMeta??[]),...memberships].map(comp=>[comp.id,comp])).values()];
      const clubIds=new Set(state.competitionMeta.flatMap(comp=>comp.teamIds));
      const existing=new Set(state.clubs.map(club=>club.id));
      state.clubs.push(...dataPackClubCatalog().filter(club=>clubIds.has(club.id)&&!existing.has(club.id)));
      if(added.length)interleaveCalendar(allFixtures(expanded),addDays(c.date,1),c.season);
      state.calendarRevision=6;
      c=expanded;activeState=expanded.seasonState!;
    }
    for(const rows of Object.values(activeState.competitionFixtures??{})){
      if(!isPaulista(rows[0]?.competitionName??'')||rows.some(f=>f.competition==='cup')||!rows.some(f=>f.round>8&&f.hg==null))continue;
      for(let i=rows.length-1;i>=0;i--)if(rows[i]!.round>8&&rows[i]!.hg==null)rows.splice(i,1);
    }
    const brazilCup = memberships.find(comp=>/copa do brasil/i.test(comp.name)&&comp.teamIds.length>=2);
    if(brazilCup && !activeState.competitionFixtures?.[brazilCup.id]?.length){
      const next=structuredClone(c);
      const state=next.seasonState!;
      state.competitionMeta=[...(state.competitionMeta??[]).filter(comp=>comp.id!==brazilCup.id),brazilCup];
      state.competitionFixtures??={};
      state.competitionFixtures[brazilCup.id]=initialFormat(brazilCup,brazilCup.teamIds,c.season,addDays(c.date,2))??brazilCupRound(brazilCupEntrants(brazilCup.teamIds,1),1,c.season,brazilCup.id,brazilCup.name);
      const occupied=allFixtures(next).filter(f=>f.competitionId!==brazilCup.id);
      for(const f of state.competitionFixtures[brazilCup.id]??[]){
        if(f.away==='BYE')continue;
        let date=f.date>c.date?f.date:addDays(c.date,3);
        while(occupied.some(other=>[other.home,other.away].some(id=>id===f.home||id===f.away)&&Math.abs(Date.parse(other.date)-Date.parse(date))<259200000))date=addDays(date,1);
        f.date=date;occupied.push(f);
      }
      return next;
    }
    if((activeState.calendarRevision??0)>=10&&(activeState.calendarRevision??0)<12&&memberships.length){
      const next=structuredClone(c);next.seasonState!.calendarRevision=12;
      // Preserve all scores/qualification; rebuild pending dates only.
      interleaveCalendar(allFixtures(next),c.date,c.season);
      return next;
    }
    if (!memberships.length || activeState.competitionMeta?.length) return c;
    return { ...c, seasonState: { ...activeState, competitionMeta: memberships } };
  }
  const next = structuredClone(c);
  const worldClubs = dataPackClubCatalog();
  const importedCompetitions = domesticCompetitionScope(c.clubId);
  const reserves = Array.from({ length: 20 }, (_, i) => clubById(`sim-b-${i + 1}`));
  const b = reserves.map(x => x.id);
  const first = c.fixtures.map(f => f.date).sort()[0] ?? `${c.season}-03-29`;
  const validIds = new Set(worldClubs.map(x => x.id));
  // Só precisamos gerar calendário para as competições das quais o clube escolhido participa.
  // Gerar todas as ligas e copas do DataPack aqui pode criar milhões de partidas e travar celulares.
  // Um DataPack pode trazer participantes duplicados ou competições gigantes.
  // Preserva todos os participantes válidos das competições do clube escolhido.
  const validParticipants = (ids: string[]) => [...new Set(ids.filter(id => validIds.has(id)))];
  const importedLeagues = importedCompetitions
    .filter(comp => comp.type === 'league')
    .map(comp => ({ ...comp, teamIds: validParticipants(comp.teamIds) }))
    .filter(comp => comp.teamIds.length >= 2);
  const careerHasImportedLeague = importedLeagues.length > 0;
  const importedCups = importedCompetitions
    .filter(comp => (comp.type === 'cup' || comp.type === 'international'))
    .map(comp => ({ ...comp, teamIds: validParticipants(comp.teamIds) }))
    .filter(comp => comp.teamIds.length >= 2);
  const divisions: Record<string, string[]> = importedLeagues.length
    ? Object.fromEntries(importedLeagues.map(comp => [comp.id, comp.teamIds]))
    : { A: worldClubs.map(x => x.id), B: b };
  if (importedLeagues.length && !Object.values(divisions).some(ids => ids.includes(c.clubId))) divisions["A"] = worldClubs.map(x => x.id);
  const competitionFixtures: Record<string, Fixture[]> = {};
  const scheduleStart = c.date > first ? addDays(c.date, 2) : first;
  for (const comp of importedLeagues) {
    const format = comp.id === "13200" ? {groups:16,teamsPerGroup:6,legs:2,advance:4} : comp.rules?.groupFormat;
    const groups = format && comp.teamIds.length === format.groups * format.teamsPerGroup
      ? (() => {
          const lookup = new Map(worldClubs.map(club => [club.id, club]));
          const ranked = [...comp.teamIds].sort((a,b) => (lookup.get(b)?.rating ?? 0) - (lookup.get(a)?.rating ?? 0) || a.localeCompare(b));
          const drawn: string[][] = Array.from({length:format.groups}, () => []);
          // One club from each strength pot; avoid same-city clubs where possible.
          for(let pot=0;pot<format.teamsPerGroup;pot++){
            const entrants=ranked.slice(pot*format.groups,(pot+1)*format.groups);
            const available=drawn.map((_,i)=>i);
            for(const id of entrants){
              const city=lookup.get(id)?.city?.trim().toLowerCase();
              const penalty=(i:number)=>city ? (drawn[i]??[]).filter(other=>lookup.get(other)?.city?.trim().toLowerCase()===city).length : 0;
              available.sort((a,b)=>penalty(a)-penalty(b)||((a-pot*5+format.groups)%format.groups)-((b-pot*5+format.groups)%format.groups));
              const target=available.shift();
              if(target===undefined||!drawn[target])throw new Error("Não há grupo com vaga para este clube.");
              drawn[target].push(id);
            }
          }
          return drawn;
        })()
      : [comp.teamIds];
    competitionFixtures[comp.id] = initialFormat(comp,comp.teamIds,c.season,scheduleStart) ?? (isPaulista(comp.name) ? paulistaFixtures(comp.teamIds,c.season,comp.id,comp.name,scheduleStart) : groups.flatMap(ids => roundRobin(ids,c.season,comp.id,scheduleStart)).map(fixture=>({...fixture,competitionId:comp.id,competitionName:comp.name})));
  }
  for (const comp of importedCups) {
    if(/recopa/i.test(comp.name))continue;
    const formatted=initialFormat(comp,comp.teamIds,c.season,scheduleStart,linkedSouthAmerica(importedCups));if(formatted!==undefined){competitionFixtures[comp.id]=formatted;continue;}
    if(isPaulista(comp.name)){competitionFixtures[comp.id]=paulistaFixtures(comp.teamIds,c.season,comp.id,comp.name,scheduleStart);continue;}
    if(/copa do brasil/i.test(comp.name)){competitionFixtures[comp.id]=brazilCupRound(brazilCupEntrants(comp.teamIds,1),1,c.season,comp.id,comp.name);continue;}
    const entrants = comp.teamIds.slice(0, 2 ** Math.ceil(Math.log2(comp.teamIds.length)));
    const fixtures = cupRound(entrants, 1, addDays(c.date, 4), c.season).map(f => ({ ...f, id: `${comp.id}-${f.id}`, competitionId: comp.id, competitionName: comp.name }));
    competitionFixtures[comp.id] = fixtures;
  }
  const careerClubIds = new Set([c.clubId, ...reserves.map(club => club.id), ...importedLeagues.flatMap(comp => comp.teamIds), ...importedCups.flatMap(comp => comp.teamIds)]);
  const careerClubs = worldClubs.filter(club => careerClubIds.has(club.id));
  next.seasonState = { schema: 1, calendarRevision: 12, clubs: [...careerClubs, ...reserves], divisions, cup: [], history: [], competitionMeta: [...importedLeagues,...importedCups], competitionFixtures };
  // Elencos dos demais clubes são carregados sob demanda por aiSquad().
  // Pré-carregar o mundo inteiro aqui travava celulares com DataPacks grandes.
  next.otherSquads ??= {};
  // Imported leagues become real playable calendars; the built-in calendar remains the fallback.
  next.fixtures = careerHasImportedLeague ? c.fixtures.filter(f=>f.hg!=null||f.ag!=null) : [...c.fixtures, ...roundRobin(b, c.season, 'B', scheduleStart)];
  if (!importedCups.length && !careerHasImportedLeague) {
    const entrants = [...worldClubs].sort((a, b) => b.rating - a.rating).slice(0, 16).map(x => x.id);
    if (!entrants.includes(c.clubId)) entrants[15] = c.clubId;
    next.seasonState.cup = cupRound(entrants, 1, addDays(c.date, 4), c.season);
  }
  interleaveCalendar(allFixtures(next), c.date,c.season);
  return next;
}


/** Flexible simulated calendar with competition-specific preferred days. */
function brazilCupDate(year:string,round:number):string {
  const dates=['01-06','01-27','02-03','02-10','02-24','05-12','08-22','10-31','12-05'];
  return year+'-'+(dates[Math.min(8,Math.max(0,round-1))]??'12-05');
}
function continentalMatchDay(name: string, final: boolean): number | undefined {
  const normalized = name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  if (normalized.includes('recopa')) return 4;
  if (normalized.includes('libertadores')) return final ? 0 : 4;
  if (/sul.americana|sudamericana/.test(normalized)) return final ? 6 : 2;
  return undefined;
}
function* interleaveCalendarSteps(fixtures: Fixture[], start: string,season=start.slice(0,4),locked:ReadonlySet<Fixture>=new Set()):Generator<void,void> {
  const last = new Map<string,string>();
  const groups = new Map<string,Fixture[]>();
  for(const f of fixtures) {
    if(f.home==='BYE'||f.away==='BYE')continue;
    if(f.hg!=null || f.ag!=null || locked.has(f)) { for(const id of [f.home,f.away]) if(id!=='BYE' && (!last.has(id)||last.get(id)!<f.date)) last.set(id,f.date); continue; }
    const key=f.competitionId ?? f.division ?? f.competition ?? 'league';
    const rows=groups.get(key)??[]; rows.push(f); groups.set(key,rows);
  }
  for(const rows of groups.values()) rows.sort((a,b)=>a.round-b.round);
  const queues=[...groups.values()];
  const isBrazilA=(f:Fixture)=>f.competition==="league"&&(f.competitionId==="1410"||/brasileir.*serie a|serie a.*brasileir/.test((f.competitionName??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase()));
  const brazilRoundDates=new Map<number,string>();
  const year=season;
  const phaseSlots=annualPhaseSlots(fixtures,year);
  const cupRoundCounts=new Map<string,number>();for(const f of fixtures)if(f.competition==="cup"){const k=JSON.stringify([f.competitionId,f.round]);cupRoundCounts.set(k,(cupRoundCounts.get(k)??0)+1);}
  const slots:string[]=[];
  for(let d=year+(year==="2026"?"-01-28":"-01-27");d<=year+(year==="2026"?"-12-02":"-12-01");d=addDays(d,1)){
    if(d>=year+(year==="2026"?"-06-01":"-06-24")&&d<=year+(year==="2026"?"-07-20":"-07-25"))continue;
    const day=new Date(d+"T12:00:00Z").getUTCDay();
    const monday=Date.parse(d)-((day+6)%7)*86400000;
    const anchorDay=new Date(year+"-03-01T12:00:00Z").getUTCDay();
    const anchor=Date.parse(year+"-03-01")-((anchorDay+6)%7)*86400000;
    const week=Math.floor((monday-anchor)/604800000);
    if(day===3||day===(week%2===0?6:0))slots.push(d);
  }
  const maxBrazilRound=Math.max(0,...fixtures.filter(isBrazilA).map(f=>f.round));
  for(let round=1;round<=maxBrazilRound&&slots.length;round++){
    const half=Math.ceil(maxBrazilRound/2);
    const first=round<=half;
    const turnSlots=slots.filter(d=>first?d<year+(year==="2026"?"-06-01":"-06-24"):d>=year+(year==="2026"?"-07-21":"-07-26"));
    const count=first?half:maxBrazilRound-half;
    const index=Math.round((first?round-1:round-half-1)*(turnSlots.length-1)/Math.max(1,count-1));
    if(turnSlots.length)brazilRoundDates.set(round,turnSlots[index]!);
  }
  if(year==="2027"&&maxBrazilRound===38)brazilA2027.forEach((d,i)=>brazilRoundDates.set(i+1,year+"-"+d));
  const names=new Map<string,string>();
  const normalized=(f:Fixture)=>{const raw=f.competitionName??"";let name=names.get(raw);if(name===undefined){name=raw.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();names.set(raw,name);}return name;};
  const preferred=(f:Fixture,day:number,date:string)=>{
    const name=normalized(f);
    const phase=phaseSlots.get(f);if(phase)return phase.days.includes(day);
    if(/estadual|paulist|carioca|mineiro|gaucho|baiano|pernambucano|paranaense|cearense|goiano|catarinense|capixaba|potiguar|paraense|alagoano|sergipano|maranhense|piauiense|amazonense|acreano|rondoniense|roraimense|amapaense|tocantinense|mato.grossense|sul.mato.grossense|paraibano|brasiliense|candango/.test(name)) return [1,2,4,6,0].includes(day);
    if(isBrazilA(f))return [3,4,6,0].includes(day);
    const final = f.competition==="cup" && cupRoundCounts.get(JSON.stringify([f.competitionId,f.round]))===1;
    const continentalDay = continentalMatchDay(name, final);
    if(continentalDay!==undefined) return day===continentalDay;
    if(/brasileir.*serie b|serie b.*brasileir/.test(name)) return [2,5,6,0].includes(day);
    if(/brasileir.*serie [cd]|serie [cd].*brasileir/.test(name)) return [1,6,0].includes(day);
    if(/champions league|liga dos campeoes/.test(name)) return day===2||day===3;
    if(/europa league|conference league/.test(name)) return day===4;
    return day===3||day===6||day===0;
  };
  const computeWindow=(f:Fixture)=>{
    const name=normalized(f);
    const year=season;
    const range=(from:string,to:string,pause?:[string,string])=>({from:year+'-'+from,to:year+'-'+to,pause:pause?[year+'-'+pause[0],year+'-'+pause[1]] as const:undefined});
    const european=(from:string,to:string,pause?:[string,string])=>{
      const y=Number(year);
      return {from:year+'-'+from,to:String(y+1)+'-'+to,pause:pause?[year+'-'+pause[0],String(y+1)+'-'+pause[1]] as const:undefined};
    };
    if(/uefa.*super|super.*uefa/.test(name))return range('08-01','08-31');
    if(/champions league|liga dos campeoes|europa league|conference league/.test(name)&&!/afc|caf|concacaf|ofc|asia|africa/.test(name))return european('07-01','06-05');
    if(/bundesliga|dfb.pokal/.test(name))return european('08-01','05-31',['12-21','01-07']);
    if(/premier league|championship|fa cup|efl cup|carabao|la liga|laliga|copa del rey|serie a italiana|coppa italia|ligue [12]|coupe de france|eredivisie|primeira liga|taca de portugal|scottish premiership|super lig|ekstraklasa|belgian pro league/.test(name)&&!/brasil|russia|ukraine|egypt|india|south africa|canada|australia/.test(name))return european('08-01','05-31');
    if(/allsvenskan|eliteserien|veikkausliiga/.test(name))return range('04-01','11-30');
    if(/recopa/.test(name))return range('02-01','02-28');
    if(/libertadores/.test(name))return range('02-03','11-27');
    if(/sul.americana|sudamericana/.test(name))return range('03-03','11-20');
    if(/copa do brasil/.test(name))return year==='2026'?range('02-18','12-06',['06-01','07-20']):range('01-06','12-05',['06-24','07-25']);
    if(/supercopa rei|supercopa do brasil/.test(name))return range('01-24','01-24');
    if(/copa verde|copa do nordeste|copa sul.sudeste/.test(name))return range('03-24','06-13');
    if(/brasileir|campeonato brasileiro/.test(name)){
      if(/serie d/.test(name))return range('04-04','09-12',['06-19','07-10']);
      if(/serie c/.test(name))return range('04-04','10-31',['06-19','07-10']);
      if(/serie b/.test(name))return range('03-20','11-27',['06-24','07-25']);
      return year==='2026'?range('01-28','12-02',['06-01','07-20']):range('01-27','12-01',['06-24','07-25']);
    }
    if(/estadual|paulist|carioca|mineiro|gaucho|baiano|pernambucano|paranaense|cearense|goiano|catarinense|capixaba|potiguar|paraense|alagoano|sergipano|maranhense|piauiense|amazonense|acreano|rondoniense|roraimense|amapaense|tocantinense|mato.grossense|paraibano|brasiliense|candango/.test(name))return year==='2026'?range('01-11','03-08'):range('01-10','03-07');
    return undefined;
  };
  const windows=new Map<string,ReturnType<typeof computeWindow>>();
  const windowFor=(f:Fixture)=>{const key=f.competitionName??"";if(!windows.has(key))windows.set(key,computeWindow(f));return windows.get(key);};
  const priority=(f:Fixture|undefined)=>{
    const name=f?.competitionName??"";
    return !f?0:continentalMatchDay(name,false)!==undefined?5:/copa do brasil|supercopa/i.test(name)?4:phaseSlots.get(f)?3:/estadual|paulist|carioca/i.test(name)?2:1;
  };
  let date=start;
  for(let elapsed=0; queues.some(q=>q.length); elapsed++){
    if(elapsed>1095 || !Number.isFinite(Date.parse(date))) throw new Error('Não foi possível encaixar o calendário da temporada.');
    const day=new Date(date+'T12:00:00Z').getUTCDay();
    const ordered=[...queues].sort((a,b)=>priority(b[0])-priority(a[0]));
    // Index only the active round of each queue. Avoid scanning thousands
    // of unrelated matches for every reservation check.
    const active=new Map<Fixture[],Map<string,Fixture[]>>();
    const index=(q:Fixture[])=>{const map=new Map<string,Fixture[]>(),round=q[0]?.round;for(const f of q){if(f.round!==round)break;for(const id of [f.home,f.away]){const rows=map.get(id)??[];rows.push(f);map.set(id,rows);}}active.set(q,map);};
    for(const q of ordered)index(q);
    for(const q of ordered){
      const head=q[0];if(!head)continue;
      const window=windowFor(head);
      if(/recopa/i.test(head.competitionName??"")&&date<head.date)continue;
      if(isBrazilA(head) && date<(brazilRoundDates.get(head.round)??start))continue;
      if(!head.formatPhase&&/copa do brasil/i.test(head.competitionName??'') && date<brazilCupDate(season,head.round))continue;
      if(phaseSlots.get(head)&&date<phaseSlots.get(head)!.date)continue;
      if(window && (date<window.from || (window.pause && date>=window.pause[0] && date<=window.pause[1])))continue;
      if(!preferred(head,day,date) && !(window && date>=window.to))continue;
      const batch=q.filter(f=>f.round===head.round);
      // Schedule individual matches within the round so a busy club cannot block the entire league.
      for(const f of batch){
        const slot=phaseSlots.get(f);if(slot&&(date<slot.date||(!slot.days.includes(day)&&!(window&&date>=window.to))))continue;
        if(/recopa/i.test(f.competitionName??"")&&date<f.date)continue;
        if([f.home,f.away].some(id=>id!=='BYE'&&last.has(id)&&addDays(last.get(id)!,3)>date))continue;
        // Reserve upcoming cup/continental dates only when that phase is actually due.
        if(ordered.some(other=>{
          const next=other[0];if(!next||priority(next)<=priority(f))return false;
          const w=windowFor(next);
          return [...(active.get(other)?.get(f.home)??[]),...(active.get(other)?.get(f.away)??[])].some(g=>g.round===next.round&&[1,2].some(offset=>{
            const future=addDays(date,offset),phase=phaseSlots.get(g);
            if(phase&&future<phase.date)return false;
            if(w&&(future<w.from||(w.pause&&future>=w.pause[0]&&future<=w.pause[1])))return false;
            return preferred(g,new Date(future+"T12:00:00Z").getUTCDay(),future)&&[g.home,g.away].every(id=>!last.has(id)||addDays(last.get(id)!,3)<=future);
          }));
        }))continue;
        f.date=date;
        for(const id of [f.home,f.away])if(id!=='BYE')last.set(id,date);
        q.splice(q.indexOf(f),1);
      }
      index(q);
    }
    if(queues.length)queues.push(queues.shift()!);
    date=addDays(date,1);
    yield;
  }
}
export function interleaveCalendar(fixtures:Fixture[],start:string,season=start.slice(0,4),locked:ReadonlySet<Fixture>=new Set()){for(const _ of interleaveCalendarSteps(fixtures,start,season,locked)){/* synchronous compatibility */}}

export function roundRobin(ids: string[], year: string, division: string, start = `${year}-03-29`): Fixture[] {
  const rotation = [...ids];
  if (rotation.length % 2) rotation.push('bye');
  const half: [string, string][][] = [];
  for (let rd = 0; rd < rotation.length - 1; rd++) {
    const pairs: [string, string][] = [];
    for (let i = 0; i < rotation.length / 2; i++) {
      const a = rotation[i], b = rotation[rotation.length - 1 - i];
      if (!a || !b || a === 'bye' || b === 'bye') continue;
      pairs.push(rd % 2 ? [b, a] : [a, b]);
    }
    half.push(pairs);
    const last = rotation.pop(); if (last) rotation.splice(1, 0, last);
  }
  return [...half, ...half.map(pairs => pairs.map(([a, b]): [string, string] => [b, a]))].flatMap((pairs, rd) => pairs.map(([home, away]) => ({ round: rd + 1, home, away, date: addDays(start, rd * 7), division, competition: 'league', scheduleSource: 'simulated' })));
}
function cupRound(ids: string[], round: number, date: string, year: string): Fixture[] {
  const size = Math.max(2, 2 ** Math.ceil(Math.log2(Math.max(2, ids.length))));
  const slots = [...ids, ...Array.from({ length: Math.max(0, size - ids.length) }, () => 'BYE')];
  const fixtures: Fixture[] = [];
  for (let i = 0; i < size; i += 2) {
    const home = slots[i], away = slots[i + 1];
    if (!home || !away || (home === 'BYE' && away === 'BYE')) continue;
    const bye = home === 'BYE' || away === 'BYE';
    const winner = bye ? (home === 'BYE' ? away : home) : undefined;
    fixtures.push({ round, home: home === 'BYE' ? away! : home, away: bye ? 'BYE' : away!, date, competition: 'cup', scheduleSource: 'simulated', id: `${year}-cup-${round}-${i / 2}`, ...(bye && winner ? { hg: 1, ag: 0, winner } : {}) });
  }
  return fixtures;
}
function brazilCupRound(ids:string[],round:number,year:string,id:string,name:string,full128=false):Fixture[]{
 const first=cupRound(ids.length>2?cupShuffled(ids,cupDrawRandom(year+"|"+id+"|"+round)):ids,round,brazilCupDate(year,round),year).map(f=>({...f,id:id+'-'+f.id,competitionId:id,competitionName:name}));
 if(round<5||round>=9||(full128&&ids.length===2))return first;
 return first.flatMap(f=>f.away==='BYE'?[f]:[{...f,id:f.id+'-ida'},{...f,id:f.id+'-volta',home:f.away,away:f.home,date:addDays(f.date,7)}]);
}
function brazilCupEntrants(ids:string[],round:number,legacy=false):string[]{
 // MATCHDAY specifies 128 participants and knockout, not the precise entrance tiers.
 // A new full 128-club bracket keeps every participant in the competition.
 if(ids.length===128&&!legacy)return round===1?ids:[];
 const top=new Set(dataPackCompetitionCatalog().find(x=>x.id==='1410')?.teamIds??[]);
 const lower=ids.filter(id=>!top.has(id));
 return round===1?lower.slice(0,28):round===2?lower.slice(28,102):round===3?lower.slice(102):round===5?ids.filter(id=>top.has(id)):[];
}
export function progressCup(c: CareerV2) {
  const state = c.seasonState;
  if (!state) return;
  state.competitionFixtures??={};
  for(const [id,rows] of Object.entries(accessPlayoffFixtures(state.competitionMeta??[],state.competitionFixtures,c.date))){
    const occupied=allFixtures(c);
    for(const f of rows){
      let date=f.date;
      if(f.id?.endsWith("-volta"))date=[date,addDays(rows[0]!.date,3)].sort().at(-1)!;
      while(occupied.some(x=>[x.home,x.away].some(k=>k===f.home||k===f.away)&&Math.abs(Date.parse(x.date)-Date.parse(date))<259200000))date=addDays(date,1);
      f.date=date;occupied.push(f);
    }
    state.competitionFixtures[id]=rows;
  }
  // Schedule the annual Intercontinental only after all six actual continental
  // champions in this career have been decided. Missing competitions stay pending.
  const meta=state.competitionMeta??[];
  const key=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
  const championFor=(pattern:RegExp,exclude?:RegExp)=>{
    const comps=meta.filter(x=>x.type==="international"&&pattern.test(key(x.name))&&(!exclude||!exclude.test(key(x.name))));
    if(comps.length!==1)return undefined;
    const comp=comps[0]!,rows=state.competitionFixtures?.[comp.id]??[];
    return formatFinished(comp,rows)?championOf(rows):undefined;
  };
  for(const comp of meta.filter(x=>x.type==="international"&&/intercontinental/.test(key(x.name)))){
    if(state.competitionFixtures[comp.id]?.length)continue;
    const afc=championFor(/afc.*champions league elite|afc.*champions league$/,/two/),caf=championFor(/caf.*champions league/),ofc=championFor(/ofc.*champions league/),conmebol=championFor(/libertadores/,/recopa|sub.?20|feminin/),concacaf=championFor(/concacaf.*champions (cup|league)|copa de campeones.*concacaf/),uefa=championFor(/uefa.*champions league|^champions league$/);
    const ids=[afc,caf,ofc,conmebol,concacaf,uefa];
    if(ids.some(id=>!id||!state.clubs.some(x=>x.id===id))||new Set(ids).size!==6)continue;
    comp.teamIds=ids as string[];comp.raw={...comp.raw,intercontinentalSlots:{afc,caf,ofc,conmebol,concacaf,uefa}};
    const rows=initialFormat(comp,comp.teamIds,c.season,addDays(c.date,3));
    if(rows?.length){const due=new Set(allFixtures(c).filter(f=>f.hg==null&&f.date<=c.date));state.competitionFixtures[comp.id]=rows;interleaveCalendar(allFixtures(c),addDays(c.date,1),c.season,due);}
  }
  for(const [id,rows] of Object.entries(state.competitionFixtures??{})){
    if(!rows.some(f=>f.formatPhase))continue;
    const comp=state.competitionMeta?.find(x=>x.id===id);if(!comp)continue;
    const lib=state.competitionMeta?.find(isLibertadores);
    const added=nextFormat(comp,rows,c.season,c.date,lib?state.competitionFixtures?.[lib.id]??[]:[]);if(!added.length)continue;
    // Newly drawn annual knockout stages get priority over future unplayed league fixtures.
    if(added.some(f=>phaseCalendar(f,c.season,0))){
      const due=new Set(allFixtures(c).filter(f=>f.hg==null&&f.date<=c.date));
      rows.push(...added);
      interleaveCalendar(allFixtures(c),addDays(c.date,1),c.season,due);
      continue;
    }
    const occupied=allFixtures(c);
    for(const f of added){
      const slot=phaseCalendar(f,c.season,stageOffset(f,added));
      let date=slot?[addDays(c.date,1),slot.date].sort().at(-1)!:f.date;
      if(f.id?.endsWith("-volta")){const first=added.find(x=>x.id===f.id?.replace(/-volta$/,"-ida"));if(first)date=[date,addDays(first.date,3)].sort().at(-1)!;}
      const preferred=continentalMatchDay(comp.name,f.formatPhase==="Final");
      while((slot?!slot.days.includes(new Date(date+"T12:00:00Z").getUTCDay()):preferred!==undefined&&new Date(date+"T12:00:00Z").getUTCDay()!==preferred)||occupied.some(x=>[x.home,x.away].some(k=>k===f.home||k===f.away)&&Math.abs(Date.parse(x.date)-Date.parse(date))<259200000))date=addDays(date,1);
      f.date=date;occupied.push(f);
    }
    rows.push(...added);
  }
  for(const [id,rows] of Object.entries(state.competitionFixtures??{})){
    if(!rows.length||!isPaulista(rows[0]?.competitionName??'')||rows.some(f=>f.competition==='cup')||rows.some(f=>f.hg==null||f.ag==null))continue;
    const ids=[...new Set(rows.flatMap(f=>[f.home,f.away]))];
    const qualified=computeTable(rows,ids).slice(0,8).map(p=>p.clubId);
    if(qualified.length<2)continue;
    const round=Math.max(...rows.map(f=>f.round))+1;
    const entrants=qualified.flatMap((id,i)=>i<qualified.length/2?[id,qualified[qualified.length-1-i]!]:[]).slice(0,qualified.length);
    const due=new Set(allFixtures(c).filter(f=>f.hg==null&&f.date<=c.date));
    rows.push(...cupRound(entrants,round,addDays(c.date,3),c.season).map(f=>({...f,id:id+'-'+f.id,competitionId:id,...(rows[0]?.competitionName?{competitionName:rows[0].competitionName}:{})})));
    interleaveCalendar(allFixtures(c),addDays(c.date,1),c.season,due);
  }
  const cups = [state.cup, ...Object.values(state.competitionFixtures ?? {}).filter(rows => !rows.some(f=>f.formatPhase)&&rows.some(f => f.competition === 'cup'))];
  for (const cup of cups) {
    if (!cup.length) continue;
    const latest = Math.max(...cup.map(f => f.round));
    const games = cup.filter(f => f.round === latest);
    if (games.length <= 1 || games.some(f => !f.winner)) continue;
    if(/recopa/i.test(games[0]?.competitionName??""))continue;
    const brazil=/copa do brasil/i.test(games[0]?.competitionName??'');
    let winners = games.flatMap(f => f.winner ? [f.winner] : []);
    if(brazil&&latest>=5&&latest<9&&games.some(f=>f.id?.endsWith('-volta'))){
      winners=games.filter(f=>f.away==='BYE'||f.id?.endsWith('-volta')).map(f=>{
        const ida=games.find(g=>g.id===f.id?.replace(/-volta$/,'-ida'));
        if(!ida)return f.winner!;
        const home=(f.hg??0)+(ida.ag??0),away=(f.ag??0)+(ida.hg??0);
        return home===away?f.winner!:home>away?f.home:f.away;
      });
    }
    if(brazil){
      const meta=state.competitionMeta?.find(x=>x.id===games[0]?.competitionId);
      const legacy=cup.filter(f=>f.round===1).length!==64;
      winners=[...new Set([...winners,...brazilCupEntrants(meta?.teamIds??[],latest+1,legacy)])];
    }
    const nextRound = cupRound(winners, latest + 1, addDays(games[0]?.date ?? c.date, isPaulista(games[0]?.competitionName??'') ? 3 : 28), c.season);
    const competitionId = games[0]?.competitionId;
    const competitionName = games[0]?.competitionName;
    const added:Fixture[] = nextRound.map(f => ({ ...f, ...(/copa do brasil/i.test(competitionName??'') ? {date:brazilCupDate(c.season,latest+1)} : {}), ...(competitionId?{competitionId,id:`${competitionId}-${f.id}`}:{}), ...(competitionName?{competitionName}:{}) }));
    if(brazil&&competitionId&&competitionName)added.splice(0,added.length,...brazilCupRound(winners,latest+1,c.season,competitionId,competitionName,cup.filter(f=>f.round===1).length===64));
    cup.push(...added);
    const occupied = allFixtures(c).filter(f => !added.includes(f));
    for (const f of added) {
      if (f.home === 'BYE' || f.away === 'BYE') continue;
      let date = f.date > c.date ? f.date : addDays(c.date, 3);
      const weekday = continentalMatchDay(competitionName ?? '', added.length===1);
      for (let i=0; i<1095; i++, date=addDays(date,1)) {
        if (weekday!==undefined && new Date(date+'T12:00:00Z').getUTCDay()!==weekday) continue;
        if (!occupied.some(other => [other.home,other.away].some(id=>id===f.home||id===f.away) && Math.abs(Date.parse(other.date)-Date.parse(date))<3*86400000)) break;
      }
      f.date=date; occupied.push(f);
    }
  }
}

export function recordFixture(c: CareerV2, f: Fixture, hg: number, ag: number, goals?: Goal[],playedMinutes?:Record<string,number>,aiParticipants?:(id:string)=>Participant[]) {
  if (f.hg != null || !Number.isInteger(hg) || !Number.isInteger(ag) || hg < 0 || ag < 0) return;
  const participants=(id:string)=>id===c.clubId?(playedMinutes?c.squad.filter(p=>(playedMinutes[p.id]??0)>0).map(player=>({player,minutes:playedMinutes[player.id]!})):matchEleven(c).map(player=>({player,minutes:90}))):(aiParticipants?.(id)??bestEleven(aiSquad(c,id,f.date),coachFormation(c,id)).map(player=>({player,minutes:90})));
  const homeParticipants=f.home==="BYE"?[]:participants(f.home),awayParticipants=f.away==="BYE"?[]:participants(f.away);
  f.hg = hg; f.ag = ag; f.resultSource = 'simulated';
  const r = seeded(`${c.season}:${f.competition}:${f.round}:${f.home}:${f.away}:goals`);
  f.goals = goals ?? [];
  if (!goals) for (const [id, count] of [[f.home, hg], [f.away, ag]] as [string, number][]) {
    const xi = (id===f.home?homeParticipants:awayParticipants).map(x=>x.player).filter(p=>p.pos!=="GOL");
    const weighted = xi.flatMap(p => Array(p.pos === 'ATA' ? 5 : p.pos === 'MEI' ? 3 : 1).fill(p) as Player[]);
    for (let i = 0; i < count; i++) {
      const scorer = weighted[Math.floor(r() * weighted.length)]; if (!scorer) continue;
      const options = xi.filter(p => p.id !== scorer.id);
      const assist = r() < 0.75 ? options[Math.floor(r() * options.length)] : undefined;
      f.goals.push({ clubId: id, playerId: scorer.id, player: scorer.name, minute: 1 + Math.floor(r() * 90), ...(assist ? { assistId: assist.id, assist: assist.name } : {}) });
    }
  }
  if(f.home!=="BYE"&&f.away!=="BYE"){
    recordAiDevelopment(c,f,f.home,homeParticipants);recordAiDevelopment(c,f,f.away,awayParticipants);
    recordWorldCondition(c,f,f.home,homeParticipants);recordWorldCondition(c,f,f.away,awayParticipants);
    recordFacilityMatch(c,f);
    recordOperations(c,f,f.home);recordOperations(c,f,f.away);
    recordWorldCommerce(c,f,careerClub(c,f.home),careerClub(c,f.away));
    trackAnnualMatch(c,f,homeParticipants,awayParticipants);
    recordAiResult(c,f.home,hg,ag,f.date);recordAiResult(c,f.away,ag,hg,f.date);
  }
  if (f.competition === 'cup') {
    if(f.id?.endsWith('-ida')){f.winner=hg>=ag?f.home:f.away;return;}
    if(f.id?.endsWith('-volta')){
      const ida=allFixtures(c).find(g=>g.id===f.id?.replace(/-volta$/,'-ida'));
      if(ida?.hg!=null&&ida.ag!=null){
        const home=hg+ida.ag,away=ag+ida.hg;
        if(home===away){const win=r()<0.5;f.penalties=win?[5,4]:[4,5];f.winner=win?f.home:f.away;}
        else f.winner=home>away?f.home:f.away;
        return;
      }
    }
    if (hg === ag) { const homeWins = r() < 0.5; f.penalties = homeWins ? [5, 4] : [4, 5]; f.winner = homeWins ? f.home : f.away; }
    else f.winner = hg > ag ? f.home : f.away;
  }
}
export function* simulateDueSteps(c: CareerV2, through: string):Generator<void,void> {
  // Squads and starting XIs do not change during this simulation pass.
  const teams=new Map<string,{rating:number;players:Participant[];formation:CareerV2["formation"];date:string}>();
  const team=(id:string,date:string)=>{const formation=coachFormation(c,id);let t=teams.get(id);if(!t||t.formation!==formation||t.date!==date){const squad=aiSquad(c,id,date),xi=bestEleven(squad,formation);t={rating:xi.length?Math.round(xi.reduce((a,p)=>a+p.rating,0)/xi.length):60,formation,date,players:xi.map(player=>({player,minutes:90}))};teams.set(id,t);}return t;};
  const scheduled=allFixtures(c);
  for (const f of scheduled) {
    if (f.hg != null || f.date > through || f.home === c.clubId || f.away === c.clubId) continue;
    if(inspectVenue(c,f,undefined,scheduled)==="postponed")continue;
    const h=team(f.home,f.date),a=team(f.away,f.date),ht=coachTactics(c,f.home),at=coachTactics(c,f.away);
    const hs=tacticalStrength(matchLineStrength(h.players.map(p=>p.player),h.formation),ht,at,100),as=tacticalStrength(matchLineStrength(a.players.map(p=>p.player),a.formation),at,ht,100);
    const res = simulateMatch(h.rating,a.rating,`${c.season}:${f.competitionId??f.competition}:${f.round}:${f.home}:${f.away}`,{home:hs,away:as,neutral:!!f.venueOverride,pitchFactor:pitchEffects(c,f).passing});
    recordFixture(c, f, res.homeGoals, res.awayGoals,undefined,undefined,id=>id===f.home?h.players:a.players);teams.delete(f.home);teams.delete(f.away);

    yield;
  }
  progressCup(c);
}
export function simulateDue(c:CareerV2,through:string){for(const _ of simulateDueSteps(c,through)){/* exhaust */}}
export function leaders(fixtures: Fixture[]): Leader[] {
  const map = new Map<string, Leader>();
  const get = (id: string, name: string, clubId: string) => { const row = map.get(id) ?? { playerId: id, player: name, clubId, goals: 0, assists: 0 }; map.set(id, row); return row; };
  for (const f of fixtures) for (const g of f.goals ?? []) {
    get(g.playerId, g.player, g.clubId).goals++;
    if (g.assistId && g.assist) get(g.assistId, g.assist, g.clubId).assists++;
  }
  return [...map.values()].sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.player.localeCompare(b.player));
}

type SeasonTransition={career:CareerV2;error?:string};
function* startNextSeasonSteps(c: CareerV2, today: string = brDay(),stage:(text:string)=>void=()=>{}):Generator<void,SeasonTransition> {
  if (!seasonFinished(c)) return { career: c, error: 'Conclua todas as partidas da liga e da copa antes de iniciar outra temporada.' };
  const latest = allFixtures(c).map(f => f.date).sort().at(-1) ?? c.date;
  const nextYear = String(Number(c.season) + 1);
  const targetDate = `${nextYear}-01-01` > latest ? `${nextYear}-01-01` : addDays(latest, 7);
  // Offseason uses the same daily finance/loans/contracts path, never silently skipping charges.
  stage("Processando o intervalo entre temporadas");yield;
  let offseason = structuredClone(c);
  for (let days = 0; days < 730 && offseason.date < targetDate; days++){const r=yield* advanceDaySteps(offseason,true);if(r.blocked)return {career:c,error:r.blocked};offseason=r.career;yield;}
  stage("Arquivando resultados e definindo acessos");yield;
  const next = structuredClone(offseason), state = next.seasonState;
  if (!state) return { career: c, error: 'Temporada indisponível.' };
  recordSeasonReputation(next);
  const continentalWinner=(pattern:RegExp)=>Object.values(c.seasonState?.competitionFixtures??{}).flatMap(rows=>{if(!rows.length||/recopa/i.test(rows[0]?.competitionName??"")||!pattern.test(rows[0]?.competitionName??""))return [];const last=Math.max(...rows.map(f=>f.round));const finals=rows.filter(f=>f.round===last);return finals.length===1&&finals[0]?.winner?[finals[0].winner]:[];})[0];
  const libWinner=continentalWinner(/libertadores/i),sulWinner=continentalWinner(/sul.americana|sudamericana/i);
  const importedLeagues = (state.competitionMeta ?? []).filter(comp => comp.type === 'league' && comp.teamIds.length >= 2);
  const a = seasonTable(next, 'A'), b = seasonTable(next, 'B');
  const relegated = a.slice(-4).map(x => x.clubId), promoted = b.slice(0, 4).map(x => x.clubId);
  const cupWinner = state.cup.find(f => f.round === 4)?.winner;
  state.history.push({ year: c.season, divisions: structuredClone(state.divisions), fixtures: structuredClone(allFixtures(c).filter(f=>f.competition!=='cup')), cup: structuredClone(allFixtures(c).filter(f=>f.competition==='cup')), tables: Object.fromEntries(Object.keys(state.divisions).map(id=>[id,seasonTable(c,id)])), relegated, promoted, ...(cupWinner ? { cupWinner } : {}), leaders: leaders(allFixtures(c)) });
  if (!importedLeagues.length) {
  state.divisions['A'] = [...a.map(x => x.clubId).filter(id => !relegated.includes(id)), ...promoted];
  state.divisions['B'] = [...b.map(x => x.clubId).filter(id => !promoted.includes(id)), ...relegated];
  }
  if(importedLeagues.length){
    const normal=(v:string)=>v.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
    const upper=importedLeagues.find(x=>/brasileir.*serie a|serie a.*brasileir/.test(normal(x.name)));
    const lower=importedLeagues.find(x=>/brasileir.*serie b|serie b.*brasileir/.test(normal(x.name)));
    const third=importedLeagues.find(x=>/brasileir.*serie c|serie c.*brasileir/.test(normal(x.name)));
    const fourth=importedLeagues.find(x=>/brasileir.*serie d|serie d.*brasileir/.test(normal(x.name)));
    const swaps:{upper:typeof importedLeagues[number];lower:typeof importedLeagues[number];up:string[];down:string[]}[]=[];
    const queueSwap=(a:typeof importedLeagues[number]|undefined,b:typeof importedLeagues[number]|undefined,count:number,regularOnly=false)=>{
      if(!a||!b)return;
      const up=promotedByPlayoff(b,state.competitionFixtures?.[b.id]??[]);
      const rows=regularOnly?(c.seasonState?.competitionFixtures?.[a.id]??[]).filter(f=>f.formatPhase==="Fase regular"):leagueFixtures(c,a.id);
      const down=computeTable(rows,a.teamIds,a.rules).slice(-count).map(x=>x.clubId);
      if(up.length===count&&new Set(up).size===count&&down.length===count&&up.every(id=>b.teamIds.includes(id))&&down.every(id=>a.teamIds.includes(id)))swaps.push({upper:a,lower:b,up,down});
    };
    if(upper?.teamIds.length===20&&lower?.teamIds.length===20)queueSwap(upper,lower,4);
    if(lower?.teamIds.length===20&&third?.teamIds.length===24)queueSwap(lower,third,4);
    // Six D promotions require six C relegations to preserve the 24-club C.
    // The supplied guide does not specify the relegation count; use this explicit simulation rule.
    if(third?.teamIds.length===24&&fourth?.teamIds.length===96)queueSwap(third,fourth,6,true);
    for(const a of importedLeagues){
      const tier=countryLeagueTier(a);if(!tier||!a.country||/brasileir/.test(normal(a.name)))continue;
      const b=importedLeagues.find(x=>x.country===a.country&&countryLeagueTier(x)===tier+1);
      if(!b)continue;
      const count=directExchangeCount(a,b);if(!count)continue;
      const ar=c.seasonState?.competitionFixtures?.[a.id]??[],br=c.seasonState?.competitionFixtures?.[b.id]??[];
      if(!ar.length||!br.length||ar.some(f=>f.hg==null)||br.some(f=>f.hg==null))continue;
      const p=matchdayFormat(b);
      const up=p?.promotionPairs?promotedByPlayoff(b,br):rankedLeague(b,br).slice(0,count);
      const down=rankedLeague(a,ar).slice(-count);
      if(up.length===count&&new Set(up).size===count&&down.length===count&&up.every(id=>b.teamIds.includes(id))&&down.every(id=>a.teamIds.includes(id)))swaps.push({upper:a,lower:b,up,down});
    }
    for(const p of accessPairs(importedLeagues,c.seasonState?.competitionFixtures??{})){
      const result=accessExchange(p,c.seasonState?.competitionFixtures?.[p.id]??[]);
      if(result&&!swaps.some(x=>x.upper.id===p.upper.id&&x.lower.id===p.lower.id))swaps.push({upper:p.upper,lower:p.lower,...result});
    }
    const history=state.history.at(-1)!;
    if(swaps.length){history.promoted=[];history.relegated=[];}
    for(const {upper,lower,up,down} of swaps){
      upper.teamIds=[...upper.teamIds.filter(id=>!down.includes(id)),...up];lower.teamIds=[...lower.teamIds.filter(id=>!up.includes(id)),...down];
      state.divisions[upper.id]=upper.teamIds;state.divisions[lower.id]=lower.teamIds;
      history.promoted.push(...up);history.relegated.push(...down);
    }
  }
  if(state.competitionMeta?.length){
    const countries=new Map(dataPackClubDirectory().map(x=>[x.id,x.country]));
    for(const league of c.seasonState?.competitionMeta??[])if(league.type==="league"&&league.country)for(const id of league.teamIds)if(!countries.has(id))countries.set(id,league.country);
    renewContinentalPlaces(state.competitionMeta,c.seasonState?.competitionMeta??[],c.seasonState?.competitionFixtures??{},countries);
  }
  // Repair incomplete legacy membership at the next season boundary, without rewriting the old archive.
  const valid=new Map(dataPackClubCatalog().map(x=>[x.id,x]));
  for(const comp of domesticCompetitionScope(c.clubId).filter(x=>brazilCupName(x.name)||libName(x.name)||sulName(x.name))){
    const existing=state.competitionMeta?.find(x=>x.id===comp.id||brazilCupName(comp.name)&&brazilCupName(x.name));
    if(existing&&existing.teamIds.length>=comp.teamIds.length)continue;
    const ids=comp.teamIds.filter(id=>valid.has(id));if(ids.length<2)continue;
    state.competitionMeta??=[];state.competitionMeta=state.competitionMeta.filter(x=>x.id!==comp.id&&x.id!==existing?.id);
    state.competitionMeta.push({...comp,teamIds:ids});
    const present=new Set(state.clubs.map(x=>x.id));state.clubs.push(...ids.filter(id=>!present.has(id)).map(id=>valid.get(id)!));
  }
  state.calendarRevision=12;
  next.annualAwards={...next.annualAwards,[c.season]:c.annualAwards?.[c.season]??calculateAwards(c,allFixtures(c))};
  next.annualStats={year:nextYear,matches:0,players:{}};
  next.season = nextYear;
  next.clubLife=clubLife(next,careerClub(next,next.clubId).rating);
  next.dressingRoom=dressingRoom(next);
  // Never move the clock backwards when an old career has an unusually late calendar.
  next.date = offseason.date;
  delete state.reference;
  const nextStart = addDays(next.date, 5);
  stage("Gerando competições e rodadas");yield;
  if (importedLeagues.length) {
    next.fixtures = [];
    state.competitionFixtures = {};
    for (const comp of importedLeagues) {
      yield;
      const ids = comp.teamIds.filter(id => state.clubs.some(club => club.id === id));
      if (ids.length >= 2) state.competitionFixtures[comp.id] = initialFormat(comp,ids,next.season,nextStart) ?? (isPaulista(comp.name) ? paulistaFixtures(ids,next.season,comp.id,comp.name,nextStart) : roundRobin(ids, next.season, comp.id, nextStart).map(f=>({...f,competitionId:comp.id,competitionName:comp.name})));
    }
  } else {
    next.fixtures = Object.entries(state.divisions).flatMap(([division, ids]) => roundRobin(ids, next.season, division, nextStart));
    state.competitionFixtures = {};
  }
  const importedCups = (state.competitionMeta ?? []).filter(comp => (comp.type === 'cup' || comp.type === 'international') && comp.teamIds.length >= 2);
  if (importedCups.length) {
    state.cup = [];
    for (const comp of importedCups) {
      yield;
      if(/recopa/i.test(comp.name))continue;
      const n=comp.name.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
      const supercup=/supercopa|super cup|supercup|superta[cç]a|supercoppa|supercoupe|community shield|trophee des champions|johan cruyff shield/.test(n);
      if(supercup){
        const old=c.seasonState?.competitionMeta??[],oldRows=c.seasonState?.competitionFixtures??{};
        let entrants:string[]=[];
        if(/uefa/.test(n)){
          const champions=old.find(x=>x.type==="international"&&/champions league/i.test(x.name)&&!/afc|caf|concacaf|ofc/i.test(x.name));
          const europa=old.find(x=>x.type==="international"&&/europa league/i.test(x.name));
          entrants=[champions?championOf(oldRows[champions.id]??[]):undefined,europa?championOf(oldRows[europa.id]??[]):undefined].filter((v):v is string=>!!v);
        }else if(/caf/.test(n)){
          const first=old.find(x=>/caf.*champions league/i.test(x.name)),second=old.find(x=>/caf.*confederation cup/i.test(x.name));
          entrants=[first?championOf(oldRows[first.id]??[]):undefined,second?championOf(oldRows[second.id]??[]):undefined].filter((v):v is string=>!!v);
        }else{
          const league=old.find(x=>countryLeagueTier(x)===1&&x.country===comp.country);
          const main=old.find(x=>x.type==="cup"&&x.country===comp.country&&/copa do brasil|fa cup|dfb.pokal|copa del rey|coppa italia|coupe de france|ta[cç]a de portugal|knvb beker|king.s cup|emperor.s cup|copa chile|copa ecuador|copa paraguay|copa argentina/i.test(x.name)&&!/super/i.test(x.name));
          if(league&&(oldRows[league.id]??[]).length&&main){
            const top=rankedLeague(league,oldRows[league.id]??[]);
            const winner=championOf(oldRows[main.id]??[]);
            if(winner){
              const four=/espana|españa|italian|italiana|saudi|turkcell|egyptian|egito/.test(n);
              const finals=(oldRows[main.id]??[]).filter(x=>x.formatPhase==="Final"||x.round===Math.max(...(oldRows[main.id]??[]).map(y=>y.round)));
              const last=finals.find(x=>x.id?.endsWith("-volta"))??finals[0];
              const runner=last?.winner===last?.home?last?.away:last?.home;
              entrants=[...new Set([top[0],winner,...(four?[top[1],runner,top[2],top[3]]:[top[1]])].filter((id):id is string=>!!id&&id!=="BYE"))].slice(0,four?4:2);
            }
          }
        }
        if(entrants.length>=2&&entrants.every(id=>state.clubs.some(x=>x.id===id)))comp.teamIds=entrants;
      }
      const ids = comp.teamIds.filter(id => state.clubs.some(club => club.id === id));
      if (ids.length >= 2) state.competitionFixtures![comp.id] = initialFormat(comp,ids,next.season,nextStart,linkedSouthAmerica(importedCups)) ?? (isPaulista(comp.name) ? paulistaFixtures(ids,next.season,comp.id,comp.name,nextStart) : /copa do brasil/i.test(comp.name)?brazilCupRound(brazilCupEntrants(ids,1),1,next.season,comp.id,comp.name):cupRound(ids, 1, addDays(next.date, 9), next.season).map(f => ({ ...f, id: `${comp.id}-${f.id}`, competitionId: comp.id, competitionName: comp.name })));
    }
  } else if (importedLeagues.length) {
    state.cup = [];
  } else {
    const careerLeague = importedLeagues.find(comp => comp.teamIds.includes(c.clubId)) ?? importedLeagues[0];
    const importedEntrants = careerLeague?.teamIds ?? [];
    const defaultEntrants = a.slice(0, 12).map(x => x.clubId).concat(b.slice(0, 4).map(x => x.clubId));
    const entrants = [...new Set(importedLeagues.length ? importedEntrants : defaultEntrants)];
    if (!entrants.includes(c.clubId)) entrants.push(c.clubId);
    state.cup = cupRound(entrants.slice(0, 32), 1, addDays(next.date, 9), next.season);
  }
  if(libWinner&&sulWinner&&libWinner!==sulWinner){
    const comp=dataPackCompetitionCatalog().find(x=>/recopa/i.test(x.name)&&/sul.americana|sudamericana/i.test(x.name));
    const id=comp?.id??"recopa-sul-americana",name=comp?.name??"Recopa Sul-Americana";
    const base={round:1,competition:"cup" as const,competitionId:id,competitionName:name,scheduleSource:"simulated" as const};
    state.competitionFixtures??={};
    state.competitionFixtures[id]=[{...base,id:id+"-"+nextYear+"-ida",home:sulWinner,away:libWinner,date:nextYear+"-02-11"},{...base,id:id+"-"+nextYear+"-volta",home:libWinner,away:sulWinner,date:nextYear+"-02-18"}];
  }
  stage("Atualizando elencos e evolução dos jogadores");yield;
  const evolve = (players: Player[], id: string) => players.map(p => {
    const aged = agePlayer(p);
    const traits = p.traits ? { ...p.traits, experience: Math.min(95, (p.traits.experience ?? 50) + 5) } : undefined;
    return { ...aged, ...(traits ? { traits } : {}), ...(id !== c.clubId ? { wage: playerWage(aged.rating) } : {}) };
  });
  next.squad = retireRoster(next,c.clubId,evolve(next.squad,c.clubId));
  for (const [id, players] of Object.entries(next.otherSquads ?? {})) {
    yield;
    const developed = retireRoster(next,id,evolve(players,id));
    next.otherSquads ??= {}; next.otherSquads[id] = developed;
    // Simulated academy recruitment replenishes depleted AI squads, never replaces owned players.
    if (developed.length < 22) next.otherSquads[id].push(...generateSquad(id, teamRating(developed), `academy-${next.season}`).slice(0, 22 - developed.length).map(p => ({ ...p, age: 18, contractUntil: addDays(next.date, 730) })));
    next.aiBalances ??= {}; next.aiBalances[id] = (next.aiBalances[id] ?? careerClub(next, id).budget) + (state.divisions['A']?.includes(id) ? 20_000_000 : 8_000_000);
  }
  stage("Montando o calendário da nova temporada");yield;
  yield* interleaveCalendarSteps(allFixtures(next),next.date,next.season);
  stage("Preparando mercado e salvamento");yield;
  next.market = refreshMarket(next, next.date);
  next.buxDaily = trackSeason(next.buxDaily, today);
  next.news.unshift({ id: `season-${next.season}`, date: next.date, kind: 'info', title: `Temporada ${next.season} · Série ${divisionOf(next)}`, body: 'Nova temporada simulada: jogadores evoluídos e histórico preservado.' });
  return { career: next };
}

export function startNextSeason(c:CareerV2,today:string=brDay()):SeasonTransition{const steps=startNextSeasonSteps(c,today);let step=steps.next();while(!step.done)step=steps.next();return step.value;}
export async function startNextSeasonAsync(c:CareerV2,onStage:(stage:string)=>void=()=>{},today:string=brDay()):Promise<SeasonTransition>{const steps=startNextSeasonSteps(c,today,onStage);let last=performance.now(),step=steps.next();while(!step.done){if(performance.now()-last>=12){await new Promise<void>(r=>setTimeout(r,0));last=performance.now();}step=steps.next();}return step.value;}

/** Real schedule only before play begins and only if a complete compatible league was returned. */
export function applySeasonReference(c: CareerV2, reference: SeasonReference): CareerV2 {
  if (reference.year !== c.season) return c;
  const next = structuredClone(c); if (!next.seasonState) return next;
  next.seasonState.reference = reference;
  const apiIds = new Map(next.seasonState.clubs.map(x => [x.apiId, x.id]));
  const mapped: Fixture[] = reference.fixtures.flatMap(f => {
    const home = apiIds.get(f.home), away = apiIds.get(f.away), round = Number(f.round.match(/(\d+)$/)?.[1]);
    if (!home || !away || !round || !/^\d{4}-\d{2}-\d{2}$/.test(f.date)) return [];
    return [{ id: String(f.id), home, away, round, date: f.date, division: 'A', competition: 'league', scheduleSource: 'API-Football' }];
  });
  const existing = leagueFixtures(next, 'A');
  const pairs = new Set(mapped.map(f => `${f.home}:${f.away}`));
  if (existing.every(f => f.hg == null) && mapped.length === 380 && pairs.size === 380 && mapped.every(f => f.date >= c.date) && mapped.every(f => next.seasonState?.divisions['A']?.includes(f.home) && next.seasonState.divisions['A']?.includes(f.away))) {
    next.fixtures = [...mapped, ...next.fixtures.filter(f => (f.division ?? 'A') !== 'A')];
  }
  // Official scores never overwrite career results; they remain a separate reference view.
  return next;
}