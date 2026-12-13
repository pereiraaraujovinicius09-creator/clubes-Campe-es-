// @ts-nocheck -- ported verbatim from the original app
export type ClubProfile = {
  id: string
  name: string
  budget: number
  wageBudget: number
  squad: Array<{ id: string; position: string; rating: number; wage: number }>
  needs: string[]
  strategy: 'ambitious' | 'balanced' | 'economical'
}

export type SimulationEvent = {
  type: 'scouting' | 'proposal' | 'transfer' | 'rejected'
  date: string
  clubId: string
  targetId?: string
  message: string
}

export type MarketTarget = { id: string; name: string; clubId: string; position: string; rating: number; value: number; wage: number }

function seededRandom(seed: string) {
  let value = 2166136261
  for (const character of seed) value = Math.imul(value ^ character.charCodeAt(0), 16777619) >>> 0
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

export function rankTargets(club: ClubProfile, targets: MarketTarget[]) {
  return targets
    .filter((target) => target.clubId !== club.id && club.needs.includes(target.position) && target.value <= club.budget)
    .map((target) => ({ target, score: target.rating * 3 - target.value / Math.max(club.budget, 1) * 20 - target.wage / Math.max(club.wageBudget, 1) * 10 }))
    .sort((a, b) => b.score - a.score)
}

export function processClubMarket(club: ClubProfile, targets: MarketTarget[], date: string, cycle: number): SimulationEvent[] {
  const random = seededRandom(`${club.id}:${date}:${cycle}`)
  const ranked = rankTargets(club, targets)
  if (!ranked.length || random() > (club.strategy === 'ambitious' ? 0.8 : club.strategy === 'economical' ? 0.35 : 0.55)) {
    return [{ type: 'scouting', date, clubId: club.id, message: `${club.name} analisou o mercado sem enviar proposta.` }]
  }
  const target = ranked[0].target
  const offered = Math.round(target.value * (0.92 + random() * 0.2))
  if (offered < target.value * 0.85) return [{ type: 'rejected', date, clubId: club.id, targetId: target.id, message: `${club.name} desistiu de ${target.name}: valor fora do orçamento.` }]
  return [{ type: 'proposal', date, clubId: club.id, targetId: target.id, message: `${club.name} enviou proposta por ${target.name}.` }]
}

export function advanceSimulation(clubs: ClubProfile[], targets: MarketTarget[], date: string, cycle = 0) {
  const events = clubs.flatMap((club) => processClubMarket(club, targets, date, cycle))
  return { date, cycle, events }
}

/** Baseline: Brazilian men's Série A 2024, 380 matches, 929 goals.
 * Calibration population is synthetic, not a fit to individual real teams.
 * https://www.soccerstats.com/blog/leagues/brazil/serie-a/brazil/season/2024
 */
export const CALIBRATION_REFERENCE={matches:380,goals:929,homeWins:180,draws:101,awayWins:99,source:"Brasileirão Série A 2024"};
type Strength={attack:number;defense:number};
type MatchTactics={home:Strength;away:Strength;neutral?:boolean;pitchFactor?:number};
function expectation(homeRating:number,awayRating:number,tactics?:MatchTactics){
 const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
 const diff=clamp(homeRating-awayRating,-18,18);
 const h=tactics?clamp(tactics.home.attack-tactics.away.defense,-18,18):diff;
 const a=tactics?clamp(tactics.away.attack-tactics.home.defense,-18,18):-diff;
 const base=tactics?.neutral?1.2225:1.44,awayBase=tactics?.neutral?1.2225:1.005,quality=clamp(tactics?.pitchFactor??1,.75,1);return {homeXg:clamp((base+h*.043)*quality,.30,2.65),awayXg:clamp((awayBase+a*.043)*quality,.25,2.50)};
}
function sampleChances(mean:number,seed:string){
 const random=seededRandom(seed);
 const shots:{minute:number;xg:number;outcome:"goal"|"saved"|"miss"}[]=[];
 const probability=Math.min(.95,mean/(24*.12));
 for(let i=0;i<24;i++){
  const opportunity=random(),quality=.035+random()*.17,finish=random(),target=random(),minute=1+Math.floor(random()*90);
  if(opportunity>=probability)continue;
  shots.push({minute,xg:quality,outcome:finish<quality?"goal":target<.29?"saved":"miss"});
 }
 shots.sort((a,b)=>a.minute-b.minute);
 return {shots,goals:shots.filter(s=>s.outcome==="goal").length,target:shots.filter(s=>s.outcome!=="miss").length,xg:shots.reduce((sum,s)=>sum+s.xg,0)};
}
/** AI and quick user matches share the same chance model, including home advantage. */
export function simulateMatch(homeRating:number,awayRating:number,seed:string,tactics?:MatchTactics){
 const x=expectation(homeRating,awayRating,tactics);
 const home=sampleChances(x.homeXg,seed+":home"),away=sampleChances(x.awayXg,seed+":away");
 return {homeGoals:home.goals,awayGoals:away.goals,...x};
}
export function simulateDetailedMatch(homeRating:number,awayRating:number,seed:string,tactics?:MatchTactics){
 const x=expectation(homeRating,awayRating,tactics);
 const home=sampleChances(x.homeXg,seed+":home"),away=sampleChances(x.awayXg,seed+":away");
 return {home,away,homeGoals:home.goals,awayGoals:away.goals,homeXg:home.xg,awayXg:away.xg,homeExpected:x.homeXg,awayExpected:x.awayXg,homeRating,awayRating};
}
export function calibrationSample(count=10000){
 const summary={matches:count,goals:0,homeWins:0,draws:0,awayWins:0,shots:0,homeGoals:0,awayGoals:0};
 for(let i=0;i<count;i++){
   const seed="league-calibration:"+i,r=seededRandom(seed+":strength");
   const difference=(r()+r()-1)*18;
   const m=simulateDetailedMatch(75+difference/2,75-difference/2,seed);
   summary.goals+=m.homeGoals+m.awayGoals;summary.homeGoals+=m.homeGoals;summary.awayGoals+=m.awayGoals;summary.shots+=m.home.shots.length+m.away.shots.length;
   if(m.homeGoals>m.awayGoals)summary.homeWins++;else if(m.homeGoals<m.awayGoals)summary.awayWins++;else summary.draws++;
 }
 return summary;
}

export type StandingRow = { played: number; wins: number; draws: number; losses: number; points: number; scored: number; conceded: number }

export function compareStandings(a: StandingRow, b: StandingRow) {
  return b.points - a.points || b.wins - a.wins || (b.scored - b.conceded) - (a.scored - a.conceded) || b.scored - a.scored
}

export function applyStandingsResult(standings: Record<string, Partial<StandingRow>>, homeId: string, awayId: string, homeGoals: number, awayGoals: number) {
  const next = structuredClone(standings) as Record<string, StandingRow>
  for (const id of [homeId, awayId]) next[id] = { played: 0, wins: 0, draws: 0, losses: 0, points: 0, scored: 0, conceded: 0, ...next[id] }
  next[homeId].played += 1; next[awayId].played += 1
  next[homeId].scored += homeGoals; next[homeId].conceded += awayGoals
  next[awayId].scored += awayGoals; next[awayId].conceded += homeGoals
  if (homeGoals > awayGoals) { next[homeId].points += 3; next[homeId].wins += 1; next[awayId].losses += 1 }
  else if (awayGoals > homeGoals) { next[awayId].points += 3; next[awayId].wins += 1; next[homeId].losses += 1 }
  else { next[homeId].points += 1; next[awayId].points += 1; next[homeId].draws += 1; next[awayId].draws += 1 }
  return next
}
