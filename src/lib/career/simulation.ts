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
  let value = 0
  for (const character of seed) value = (value * 31 + character.charCodeAt(0)) >>> 0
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

export function simulateMatch(homeRating: number, awayRating: number, seed: string, tactics?: {home:{attack:number;defense:number};away:{attack:number;defense:number}}) {
  const random = seededRandom(seed)
  const difference = Math.max(-18, Math.min(18, homeRating - awayRating))
  const homeDifference = tactics ? Math.max(-18, Math.min(18, tactics.home.attack - tactics.away.defense)) : difference
  const awayDifference = tactics ? Math.max(-18, Math.min(18, tactics.away.attack - tactics.home.defense)) : -difference
  const homeXg = Math.max(0.48, Math.min(2.45, 1.28 + homeDifference * 0.047 + 0.13))
  const awayXg = Math.max(0.42, Math.min(2.25, 1.18 + awayDifference * 0.047))
  const poisson = (lambda: number) => {
    const limit = Math.exp(-lambda); let product = 1; let goals = 0
    do { goals++; product *= random() } while (product > limit && goals < 7)
    return Math.min(6, goals - 1)
  }
  return { homeGoals: poisson(homeXg), awayGoals: poisson(awayXg), homeXg, awayXg }
}

/** Quick-match report: scores are produced by the actual simulated shots, not decoration. */
export function simulateDetailedMatch(homeRating:number,awayRating:number,seed:string,tactics:{home:{attack:number;defense:number};away:{attack:number;defense:number}}) {
 const expectation=simulateMatch(homeRating,awayRating,seed,tactics);
 const random=seededRandom(seed+":chances");
 const sample=(mean:number)=>{
   // 24 potential attacks per side; each created chance has a sampled shot quality.
   const shots:{minute:number;xg:number;outcome:"goal"|"saved"|"miss"}[]=[];
   const probability=Math.min(.92,mean/(24*.13));
   for(let i=0;i<24;i++){
     const opportunity=random(),quality=.04+random()*.18,finish=random(),target=random(),minute=1+Math.floor(random()*90);
     if(opportunity>=probability)continue;
     shots.push({minute,xg:quality,outcome:finish<quality?"goal":target<.29?"saved":"miss"});
   }
   shots.sort((a,b)=>a.minute-b.minute);
   return {shots,goals:shots.filter(s=>s.outcome==="goal").length,target:shots.filter(s=>s.outcome!=="miss").length,xg:shots.reduce((sum,s)=>sum+s.xg,0)};
 };
 const home=sample(expectation.homeXg),away=sample(expectation.awayXg);
 return {home,away,homeGoals:home.goals,awayGoals:away.goals,homeXg:home.xg,awayXg:away.xg,homeExpected:expectation.homeXg,awayExpected:expectation.awayXg,homeRating,awayRating};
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
