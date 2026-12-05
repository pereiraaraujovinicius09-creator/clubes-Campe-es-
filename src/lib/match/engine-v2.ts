import type { Formation, MatchEvent, MatchPlayer, MatchState, Side, TeamState } from "@/lib/match/engine";
import { performanceFactor } from "@/lib/game/player-traits";

/**
 * Match Engine 2.0
 * A deterministic, possession-led simulation. The ball belongs to a carrier,
 * passes travel through space, and every outfield role has its own movement target.
 */
type Point = { x: number; y: number };
type PositionedPlayer = { p: MatchPlayer; x: number; y: number };

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const other = (side: Side): Side => side === "home" ? "away" : "home";

const FORMATION_SLOTS: Record<Formation, [number, number][]> = {
  "4-3-3": [[5,50],[22,15],[20,38],[20,62],[22,85],[40,30],[37,50],[40,70],[60,18],[64,50],[60,82]],
  "4-4-2": [[5,50],[22,15],[20,38],[20,62],[22,85],[42,15],[40,40],[40,60],[42,85],[62,40],[62,60]],
  "3-5-2": [[5,50],[20,28],[19,50],[20,72],[40,10],[38,34],[36,50],[38,66],[40,90],[62,40],[62,60]],
  "5-3-2": [[5,50],[24,8],[19,30],[18,50],[19,70],[24,92],[40,30],[38,50],[40,70],[60,40],[60,60]],
};

function random(st: MatchState) {
  st.seed = (st.seed * 1664525 + 1013904223) >>> 0;
  return st.seed / 4294967296;
}
function emit(st: MatchState, type: MatchEvent["type"], text: string, side?: Side) {
  st.events = [{ minute: st.minute, type, text, ...(side ? { side } : {}) }, ...st.events].slice(0, 60);
}
function findCarrier(st: MatchState) {
  const team = st[st.ball.side];
  return team.lineup.find(p => p.id === st.ball.carrierId && !p.sentOff)
    ?? team.lineup.find(p => p.pos === "ATA" && !p.sentOff)
    ?? team.lineup.find(p => p.pos !== "GOL" && !p.sentOff);
}
function localX(x: number, side: Side) { return side === "home" ? x : 100 - x; }
function worldX(x: number, side: Side) { return side === "home" ? x : 100 - x; }

function roleTarget(st: MatchState, side: Side, p: MatchPlayer, index: number): Point {
  const team = st[side];
  const [sx, sy] = FORMATION_SLOTS[team.formation][index] ?? [50, 50];
  const attackX = localX(st.ball.x, side);
  const lane = st.ball.y;
  const hasBall = st.ball.side === side;
  const pressure = team.pressing;
  let x = sx;
  let y = sy;

  if (p.pos === "GOL" || index === 0) {
    x = 5 + clamp(attackX - 65, 0, 25) * 0.18;
    y = 50 + (lane - 50) * 0.28;
  } else if (p.pos === "DEF") {
    const isWide = sy < 25 || sy > 75;
    x = sx + (attackX - 45) * (hasBall ? 0.17 : 0.10) + (hasBall ? 3 : -3);
    y = sy + (lane - sy) * (isWide ? 0.22 : 0.13);
  } else if (p.pos === "MEI") {
    x = sx + (attackX - 48) * 0.25 + (hasBall ? 5 : -2);
    y = sy + (lane - sy) * 0.3;
  } else {
    const forwardRun = hasBall ? 10 : -7;
    const tactical = 0.85 + ((p.traits?.tacticalIQ ?? 50) / 250);
    x = sx + (attackX - 50) * 0.16 * tactical + forwardRun;
    y = sy + (lane - sy) * 0.18;
  }
  if (!hasBall && p.pos !== "GOL") {
    x -= pressure * 1.2;
  }
  return { x: clamp(x, p.pos === "GOL" ? 2 : 7, p.pos === "GOL" ? 18 : 94), y: clamp(y, 5, 95) };
}

export function playerPositionsV2(st: MatchState, side: Side): PositionedPlayer[] {
  const team = st[side];
  const defending = st.ball.side !== side;
  const base = team.lineup.map((p, index) => ({ p, target: roleTarget(st, side, p, index), index }));
  const pressers = defending
    ? base.filter(v => v.p.pos !== "GOL" && !v.p.sentOff)
        .map(v => ({ ...v, distance: Math.hypot(worldX(v.target.x, side) - st.ball.x, (v.target.y - st.ball.y) * 0.8) }))
        .sort((a, b) => a.distance - b.distance).slice(0, 2).map(v => v.p.id)
    : [];
  return base.map(({ p, target: baseTarget }) => {
    const target = { ...baseTarget };
    if (pressers.includes(p.id)) {
      const ballLocalX = localX(st.ball.x, side);
      target.x += (ballLocalX - target.x) * (p.pos === "MEI" ? 0.42 : 0.3);
      target.y += (st.ball.y - target.y) * 0.38;
    }
    let x = target.x;
    let y = target.y;
    if (st.ball.side === side && st.ball.carrierId === p.id) {
      x = localX(st.ball.x, side);
      y = st.ball.y;
    }
    return { p, x: worldX(x, side), y };
  });
}

function chooseReceiver(st: MatchState, side: Side, carrier: MatchPlayer): MatchPlayer | undefined {
  const positions = playerPositionsV2(st, side);
  const candidates = positions.filter(v => v.p.id !== carrier.id && !v.p.sentOff && v.p.pos !== "GOL");
  const attackX = localX(st.ball.x, side);
  const scored = candidates.map(v => {
    const lx = localX(v.x, side);
    const forward = lx - attackX;
    const distance = Math.hypot((lx - attackX) * 0.9, (v.y - st.ball.y) * 0.65);
    const forwardBonus = forward > 0 && forward < 28 ? 12 : forward < -18 ? -7 : 0;
    const roleBonus = v.p.pos === "MEI" ? 5 : v.p.pos === "ATA" ? 3 : 0;
    return { player: v.p, score: 35 - distance + forwardBonus + roleBonus + (random(st) - 0.5) * 5 };
  }).sort((a,b) => b.score - a.score);
  return scored[0]?.player;
}

function possessionChange(st: MatchState, side: Side, player?: MatchPlayer) {
  delete (st.ball as MatchState["ball"] & { receiverId?: string; lastPasserId?: string }).lastPasserId;
  st.ball.side = side;
  const nextCarrierId = player?.id ?? findCarrier(st)?.id;
  if (nextCarrierId) st.ball.carrierId = nextCarrierId;
  else delete st.ball.carrierId;
  delete (st.ball as MatchState["ball"] & { receiverId?: string }).receiverId;
}

function resolvePass(st: MatchState, side: Side, carrier: MatchPlayer) {
  const receiver = chooseReceiver(st, side, carrier);
  if (!receiver) return false;
  const positions = playerPositionsV2(st, side);
  const target = positions.find(v => v.p.id === receiver.id);
  if (!target) return false;
  const flight = st.ball as MatchState["ball"] & { receiverId?: string; lastPasserId?: string };
  delete flight.carrierId;
  flight.receiverId = receiver.id;
  flight.lastPasserId = carrier.id;
  emit(st, "chance", `${carrier.name} toca para ${receiver.name}.`, side);
  return true;
}

function tryShot(st: MatchState, side: Side, carrier: MatchPlayer) {
  const defendingSide = other(side);
  const defending = st[defendingSide];
  const keeper = defending.lineup.find(p => p.pos === "GOL" && !p.sentOff);
  if (!keeper) return false;
  const distanceToGoal = side === "home" ? 100 - st.ball.x : st.ball.x;
  if (distanceToGoal > 23) return false;
  const skill = (carrier.rating + carrier.energy * 0.08) / 100 * performanceFactor(st, carrier, st.minute);
  const keeperSkill = (keeper.rating + keeper.energy * 0.06) / 100 * performanceFactor(st, keeper, st.minute);
  const shotChance = clamp(0.16 + (skill - keeperSkill) * 0.42 + (23 - distanceToGoal) * 0.008, 0.08, 0.38);
  st.stats[side].shots += 1;
  st.stats[side].xg += shotChance * 0.72;
  const roll = random(st);
  if (roll < shotChance * 0.48) {
    st.stats[side].onTarget += 1;
    st.score[side] += 1;
    carrier.goals += 1;
    carrier.form += 1;
    const assistId = (st.ball as MatchState["ball"] & { lastPasserId?: string }).lastPasserId;
    const assister = assistId ? st[side].lineup.find(p => p.id === assistId) : undefined;
    st.goals.push({ side, playerId: carrier.id, player: carrier.name, minute: st.minute, ...(assister && assister.id !== carrier.id ? { assistId: assister.id, assist: assister.name } : {}) });
    emit(st, "goal", `GOOOL! ${carrier.name} finaliza e marca! ${st.home.short} ${st.score.home} x ${st.score.away} ${st.away.short}`, side);
    st.flash = { type: "goal", side, text: carrier.name, at: Date.now() };
    possessionChange(st, defendingSide, defending.lineup.find(p => p.pos === "ATA" && !p.sentOff));
    st.ball.x = 50; st.ball.y = 50;
    st.momentum = side === "home" ? 82 : -82;
  } else if (roll < shotChance * 0.48 + 0.34) {
    st.stats[side].onTarget += 1;
    keeper.form += 0.45;
    emit(st, "save", `${keeper.name} espalma a finalização de ${carrier.name}!`, defendingSide);
    if (random(st) < 0.34) {
      st.stats[side].corners += 1;
      emit(st, "corner", `Escanteio para o ${st[side].short}.`, side);
      st.ball.x = side === "home" ? 94 : 6;
      st.ball.y = st.ball.y < 50 ? 7 : 93;
      possessionChange(st, side, st[side].lineup.find(p => p.pos === "ATA" && !p.sentOff));
    } else {
      st.ball.x = side === "home" ? 88 : 12;
      st.ball.y = clamp(st.ball.y + (random(st) - 0.5) * 18, 12, 88);
      possessionChange(st, defendingSide, keeper);
    }
  } else {
    emit(st, "miss", `${carrier.name} arrisca de longe, mas manda para fora.`, side);
    st.ball.x = side === "home" ? 94 : 6;
    st.ball.y = 50;
    possessionChange(st, defendingSide, defending.lineup.find(p => p.pos === "GOL" && !p.sentOff));
  }
  return true;
}



function takePenaltyV2(st: MatchState, side: Side) {
  const defendingSide = other(side);
  const team = st[side];
  const defending = st[defendingSide];
  const taker = [...team.lineup].filter(p => !p.sentOff && p.pos !== "GOL").sort((a,b) => b.rating - a.rating)[0];
  const keeper = defending.lineup.find(p => p.pos === "GOL" && !p.sentOff);
  if (!taker || !keeper) return;
  st.stats[side].shots += 1;
  st.stats[side].xg += 0.76;
  emit(st, "penalty", `PÊNALTI para ${team.short}! ${taker.name} vai para a cobrança.`, side);
  const chance = clamp(0.78 + (taker.rating - keeper.rating) / 300, 0.55, 0.9);
  const roll = random(st);
  if (roll < chance) {
    st.stats[side].onTarget += 1;
    st.score[side] += 1;
    taker.goals += 1;
    taker.form += 1;
    st.goals.push({ side, playerId: taker.id, player: taker.name, minute: st.minute });
    emit(st, "goal", `GOOOL! ${taker.name} converte a cobrança de pênalti!`, side);
    st.flash = { type: "goal", side, text: taker.name, at: Date.now() };
    st.momentum = side === "home" ? 82 : -82;
    possessionChange(st, defendingSide, defending.lineup.find(p => p.pos === "ATA" && !p.sentOff));
  } else if (roll < chance + 0.12) {
    st.stats[side].onTarget += 1;
    keeper.form += 0.8;
    emit(st, "save", `${keeper.name} defende o pênalti de ${taker.name}!`, defendingSide);
    possessionChange(st, defendingSide, keeper);
  } else {
    emit(st, "miss", `${taker.name} desperdiça a cobrança de pênalti.`, side);
    possessionChange(st, defendingSide, keeper);
  }
  st.ball.x = 50;
  st.ball.y = 50;
}

function manageOpponent(st: MatchState) {
  const side: Side = other(st.managedSide);
  const team = st[side];
  const deficit = st.score[side] - st.score[st.managedSide];
  const desired = deficit < 0 ? "ofensiva" : deficit > 0 ? "defensiva" : "equilibrada";
  if (team.mentality !== desired) {
    team.mentality = desired;
    emit(st, "tactic", `${team.short} muda para postura ${desired}.`, side);
  }
  if (team.subsLeft <= 0 || !team.bench.length) return;
  const tired = [...team.lineup]
    .filter(p => p.pos !== "GOL" && !p.sentOff)
    .sort((a, b) => Number(!!b.injured) - Number(!!a.injured) || a.energy - b.energy)[0];
  if (!tired || (!tired.injured && tired.energy > 64)) return;
  const benchIndex = team.bench.findIndex(p => p.pos === tired.pos);
  const incoming = team.bench.splice(benchIndex >= 0 ? benchIndex : 0, 1)[0];
  if (!incoming) return;
  team.lineup = team.lineup.map(p => p.id === tired.id ? incoming : p);
  team.subsLeft -= 1;
  emit(st, "sub", `Substituição ${team.short}: sai ${tired.name}, entra ${incoming.name}.`, side);
}

function maybeInjuryV2(st: MatchState) {
  if (random(st) > 0.00022) return;
  const side: Side = random(st) < 0.5 ? "home" : "away";
  const pool = st[side].lineup.filter(p => !p.sentOff && !p.injured && p.pos !== "GOL");
  if (!pool.length) return;
  const player = pool[Math.floor(random(st) * pool.length)]!;
  player.injured = true;
  player.form -= 0.4;
  emit(st, "injury", `${player.name} sente um problema físico e pode precisar ser substituído.`, side);
}

/** One simulation tick. Rendering is deliberately separate from football decisions. */
export function stepMatchV2(previous: MatchState): MatchState {
  if (previous.finished || previous.paused) return previous;
  const st = structuredClone(previous) as MatchState;
  const side = st.ball.side;
  const defendingSide = other(side);
  const attack = st[side];
  const defense = st[defendingSide];
  const flight = st.ball as MatchState["ball"] & { receiverId?: string; lastPasserId?: string };
  let carrier = findCarrier(st);
  if (!carrier) return previous;
  if (!flight.receiverId) st.ball.carrierId = carrier.id;
  else delete st.ball.carrierId;

  // A pass in flight is updated toward its receiver in world coordinates.
  if (flight.receiverId) {
    const receiver = attack.lineup.find(p => p.id === flight.receiverId && !p.sentOff);
    const target = receiver ? playerPositionsV2(st, side).find(v => v.p.id === receiver.id) : undefined;
    if (receiver && target) {
      const dx = target.x - st.ball.x;
      const dy = target.y - st.ball.y;
      st.ball.x += dx * 0.42;
      st.ball.y += dy * 0.42;
      if (Math.hypot(dx, dy) < 4) {
        st.ball.x = target.x; st.ball.y = target.y;
        st.ball.carrierId = receiver.id;
        delete flight.receiverId;
        carrier = receiver;
      }
    } else {
      delete flight.receiverId;
      delete flight.lastPasserId;
      st.ball.carrierId = carrier.id;
    }
  } else if (carrier.pos === "GOL") {
    // Goalkeepers distribute instead of carrying the ball upfield.
    resolvePass(st, side, carrier);
  } else {
    // Carrier advances with the ball; movement rate is influenced by stamina and role.
    const attackX = localX(st.ball.x, side);
    const pace = (carrier.pos === "ATA" ? 2.1 : carrier.pos === "MEI" ? 1.65 : 1.15) * (0.72 + carrier.energy / 360);
    const laneTarget = clamp(50 + (random(st) - 0.5) * 16, 12, 88);
    const nextLocalX = clamp(attackX + pace, 5, 96);
    st.ball.x = worldX(nextLocalX, side);
    st.ball.y += (laneTarget - st.ball.y) * 0.12;

    // Opponents close down the carrier; the nearest defender can win the ball.
    const opponents = playerPositionsV2(st, defendingSide).filter(v => !v.p.sentOff && v.p.pos !== "GOL");
    const nearest = opponents.map(v => ({ ...v, d: Math.hypot(v.x - st.ball.x, (v.y - st.ball.y) * 0.8) })).sort((a,b) => a.d - b.d)[0];
    if (nearest && nearest.d < 8.5) {
      const tacklePower = (nearest.p.rating + defense.pressing * 5 + nearest.p.energy * 0.08) / 120 * performanceFactor(st, nearest.p, st.minute);
      const controlPower = (carrier.rating + carrier.energy * 0.08) / 120 * performanceFactor(st, carrier, st.minute);
      if (random(st) < clamp(0.12 + tacklePower - controlPower, 0.06, 0.34)) {
        const foul = random(st) < 0.12 + defense.pressing * 0.035;
        if (foul) {
          st.stats[defendingSide].fouls += 1;
          emit(st, "foul", `${nearest.p.name} faz falta em ${carrier.name}. Jogo parado.`, defendingSide);
          if (random(st) < 0.16 + defense.pressing * 0.045) {
            if (nearest.p.yellow) {
              nearest.p.sentOff = true;
              emit(st, "red", `Segundo amarelo! ${nearest.p.name} está expulso.`, defendingSide);
              st.flash = { type: "card", side: defendingSide, text: "CARTÃO VERMELHO", at: Date.now() };
            } else {
              nearest.p.yellow = true;
              emit(st, "yellow", `Cartão amarelo para ${nearest.p.name}.`, defendingSide);
            }
          }
        } else {
          emit(st, "chance", `${nearest.p.name} desarma ${carrier.name} e recupera a posse.`, defendingSide);
        }
        const inPenaltyArea = localX(st.ball.x, side) > 84;
        if (foul && inPenaltyArea && random(st) < 0.18) takePenaltyV2(st, side);
        else possessionChange(st, defendingSide, nearest.p);
      }
    }

    if (st.ball.side === side && tryShot(st, side, carrier)) {
      // Shot resolved; no further action this tick.
    } else if (st.ball.side === side && attackX > 30 && random(st) < 0.13) {
      resolvePass(st, side, carrier);
    }
  }

  // Possession and momentum are measured per simulation tick.
  st.stats[st.ball.side].possession += 1;
  st.momentum = clamp(st.momentum * 0.96 + (st.ball.side === "home" ? 3 : -3), -100, 100);

  for (const teamSide of ["home", "away"] as Side[]) {
    const team = st[teamSide];
    for (const p of team.lineup) {
      if (!p.sentOff) p.energy = Math.max(15, p.energy - (0.08 + team.pressing * 0.035) * (p.pos === "GOL" ? 0.25 : 1) * (team.energyDrainMult ?? 1));
    }
  }

  // Rare injuries and opponent management remain part of the full match loop.
  maybeInjuryV2(st);
  if (st.second === 0 && ((st.minute > 55 && st.minute % 10 === 0) || st[other(st.managedSide)].lineup.some(p => p.injured))) {
    manageOpponent(st);
  }

  // Clock and match breaks remain compatible with the existing career flow.
  st.second += 1;
  if (st.second >= 3) {
    st.second = 0;
    st.minute += 1;
    if (st.half === 1 && st.minute >= 45 + st.addedTime) {
      emit(st, "halftime", `Fim do primeiro tempo: ${st.home.short} ${st.score.home} x ${st.score.away} ${st.away.short}`);
      st.half = 2; st.minute = 45; st.addedTime = 2 + Math.floor(random(st) * 4);
      const kickoffCarrier = st.away.lineup.find(p => p.pos === "ATA" && !p.sentOff)?.id;
      st.ball = { x: 50, y: 50, side: "away", ...(kickoffCarrier ? { carrierId: kickoffCarrier } : {}) };
      st.paused = true;
      for (const team of [st.home, st.away]) for (const p of team.lineup) p.energy = Math.min(100, p.energy + 12 + (team.halftimeEnergyBonus ?? 0));
    } else if (st.half === 1 && st.minute === 44) {
      st.addedTime = 1 + Math.floor(random(st) * 3);
    } else if (st.half === 2 && st.minute >= 90 + st.addedTime) {
      st.finished = true;
      emit(st, "fulltime", `Fim de jogo! ${st.home.short} ${st.score.home} x ${st.score.away} ${st.away.short}`);
    }
  }
  return st;
}
