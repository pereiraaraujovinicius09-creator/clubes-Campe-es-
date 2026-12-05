// Live match engine: minute-by-minute simulation driven by tactics, ratings and stamina.
import { performanceFactor } from "@/lib/game/player-traits";
export type Side = "home" | "away";
export type Mentality = "defensiva" | "equilibrada" | "ofensiva";
export type Formation = "4-3-3" | "4-4-2" | "3-5-2" | "5-3-2";

export type MatchPlayer = {
  id: string;
  name: string;
  pos: "GOL" | "DEF" | "MEI" | "ATA";
  number: number;
  rating: number;
  energy: number; // 0-100
  yellow: boolean;
  sentOff: boolean;
  goals: number;
  form: number; // match rating 0-10
  /** Traços individuais (personalidade, consistência, moral, condicionamento, tática…) */
  traits?: import("@/lib/game/player-traits").PlayerTraits;
  /** Lesionado em campo: rende menos até ser substituído. Opcional para não quebrar saves/dados antigos. */
  injured?: boolean;
};

export type TeamState = {
  /** Bux: multiplicador de desgaste e bônus de energia no intervalo (somente o time do técnico). */
  energyDrainMult?: number; halftimeEnergyBonus?: number;
  name: string;
  short: string;
  color: string;
  baseRating: number;
  formation: Formation;
  mentality: Mentality;
  pressing: number; // 0-2
  lineup: MatchPlayer[]; // 11 on pitch
  bench: MatchPlayer[];
  subsLeft: number;
};

export type MatchEventType = "kickoff" | "chance" | "goal" | "save" | "miss" | "yellow" | "red" | "corner" | "foul" | "sub" | "halftime" | "fulltime" | "injury" | "tactic" | "penalty";
export type MatchEvent = { minute: number; side?: Side; type: MatchEventType; text: string };

export type MatchStats = { shots: number; onTarget: number; possession: number; corners: number; fouls: number; xg: number };

export type MatchGoal = { side: Side; playerId: string; player: string; assistId?: string; assist?: string; minute: number };
export type MatchState = {
  goals: MatchGoal[];
  managedSide: Side;
  minute: number;
  second: number; // sub-steps within minute (0-2)
  half: 1 | 2;
  finished: boolean;
  paused: boolean;
  score: { home: number; away: number };
  ball: { x: number; y: number; side: Side; carrierId?: string };
  home: TeamState;
  away: TeamState;
  events: MatchEvent[];
  stats: { home: MatchStats; away: MatchStats };
  momentum: number; // -100 (away) .. 100 (home)
  flash: { type: "goal" | "card"; side: Side; text: string; at: number } | null;
  seed: number;
  addedTime: number;
};

function rng(state: MatchState) {
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  return state.seed / 4294967296;
}

const FIRST = ["Lucas", "Gabriel", "Mateus", "Rafael", "Thiago", "Bruno", "Diego", "Caio", "Igor", "Vitor", "Pedro", "André", "Renan", "Danilo", "Felipe", "Hugo", "Júnior", "Marcos"];
const LAST = ["Silva", "Santos", "Souza", "Oliveira", "Pereira", "Lima", "Costa", "Ribeiro", "Almeida", "Rocha", "Martins", "Barbosa", "Araújo", "Teixeira", "Moura", "Cardoso"];

export function makeSquad(seedStr: string, base: number, names: { name: string; pos?: string }[] = []): MatchPlayer[] {
  let s = 0;
  for (const c of seedStr) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  const r = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const layout: MatchPlayer["pos"][] = ["GOL", "DEF", "DEF", "DEF", "DEF", "MEI", "MEI", "MEI", "ATA", "ATA", "ATA", "GOL", "DEF", "DEF", "MEI", "MEI", "ATA", "ATA"];
  const mapPos = (p?: string): MatchPlayer["pos"] | null => {
    if (!p) return null; const u = p.toLowerCase();
    if (u.startsWith("goal") || u.startsWith("gol")) return "GOL";
    if (u.startsWith("def") || ["zag", "ld", "le"].includes(u)) return "DEF";
    if (u.startsWith("mid") || ["mc", "mei", "vol"].includes(u)) return "MEI";
    if (u.startsWith("att") || u.startsWith("for") || ["ata", "pe", "pd"].includes(u)) return "ATA";
    return null;
  };
  const pool = names.map((n) => ({ name: n.name, pos: mapPos(n.pos) }));
  const used = new Set<number>();
  return layout.map((pos, i) => {
    let idx = pool.findIndex((p, k) => !used.has(k) && p.pos === pos);
    if (idx >= 0) used.add(idx);
    const name = idx >= 0 ? pool[idx]!.name : `${FIRST[Math.floor(r() * FIRST.length)]} ${LAST[Math.floor(r() * LAST.length)]}`;
    const rating = Math.round(base - 4 + r() * 8 - (i >= 11 ? 3 : 0));
    return { id: `${seedStr}-${i}`, name, pos, number: i === 0 ? 1 : i === 11 ? 12 : i + 1, rating, energy: 100, yellow: false, sentOff: false, goals: 0, form: 6.5 };
  });
}

export function createTeam(name: string, short: string, color: string, rating: number, players: MatchPlayer[], formation: Formation = "4-3-3"): TeamState {
  return { name, short, color, baseRating: rating, formation, mentality: "equilibrada", pressing: 1, lineup: players.slice(0, 11), bench: players.slice(11), subsLeft: 5 };
}

const emptyStats = (): MatchStats => ({ shots: 0, onTarget: 0, possession: 0, corners: 0, fouls: 0, xg: 0 });

export function createMatch(home: TeamState, away: TeamState, seed: string, managedSide: Side = "home"): MatchState {
  let s = 7;
  for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return {
    goals: [], managedSide, minute: 0, second: 0, half: 1, finished: false, paused: false,
    score: { home: 0, away: 0 }, ball: { x: 50, y: 50, side: "home", carrierId: home.lineup.find((p) => p.pos === "ATA")?.id ?? home.lineup[1]?.id },
    home, away, events: [{ minute: 0, type: "kickoff", text: `Bola rolando! ${home.name} x ${away.name}` }],
    stats: { home: emptyStats(), away: emptyStats() }, momentum: 0, flash: null, seed: s, addedTime: 0,
  };
}

function strength(t: TeamState) {
  const active = t.lineup.filter((p) => !p.sentOff);
  const avg = active.reduce((a, p) => a + p.rating * (0.75 + p.energy / 400) * (p.injured ? 0.7 : 1), 0) / 11;
  return avg;
}

const mentMod = { defensiva: { atk: 0.8, def: 1.18 }, equilibrada: { atk: 1, def: 1 }, ofensiva: { atk: 1.2, def: 0.85 } };
const formMod: Record<Formation, { atk: number; def: number }> = {
  "4-3-3": { atk: 1.06, def: 0.96 },
  "4-4-2": { atk: 1, def: 1 },
  "3-5-2": { atk: 1.03, def: 0.99 },
  "5-3-2": { atk: 0.92, def: 1.1 },
};

function pick<T>(st: MatchState, arr: T[]) { return arr[Math.floor(rng(st) * arr.length)]!; }

function attacker(st: MatchState, t: TeamState) {
  const opts = t.lineup.filter((p) => !p.sentOff && p.pos !== "GOL");
  // Atacantes e jogadores com boa leitura tática são mais procurados.
  const weighted = opts.flatMap((p) => {
    const tq = p.traits;
    const mult = (p.pos === "ATA" ? 4 : p.pos === "MEI" ? 2 : 1) * (0.7 + ((tq?.tacticalIQ ?? 50) / 200));
    return Array(Math.max(1, Math.round(mult))).fill(p);
  });
  return pick(st, weighted) as MatchPlayer;
}

function push(st: MatchState, e: MatchEvent) { st.events = [e, ...st.events].slice(0, 60); }

function registerGoal(st: MatchState, atkSide: Side, shooter: MatchPlayer, how: string, assist?: MatchPlayer) {
  const defSide: Side = atkSide === "home" ? "away" : "home";
  st.goals.push({ side: atkSide, playerId: shooter.id, player: shooter.name, minute: st.minute, ...(assist ? { assistId: assist.id, assist: assist.name } : {}) });
  st.score[atkSide] += 1; shooter.goals += 1; shooter.form += 1.2;
  st.stats[atkSide].onTarget += 1;
  push(st, { minute: st.minute, side: atkSide, type: "goal", text: `GOOOL! ${shooter.name} marca ${how}! ${st.home.short} ${st.score.home} x ${st.score.away} ${st.away.short}` });
  st.flash = { type: "goal", side: atkSide, text: shooter.name, at: Date.now() };
  st.ball = { x: 50, y: 50, side: defSide, carrierId: st[defSide].lineup.find((p) => p.pos === "ATA" && !p.sentOff)?.id ?? st[defSide].lineup.find((p) => !p.sentOff)?.id };
  st.momentum = atkSide === "home" ? 80 : -80;
}

/** Pênalti: o melhor atacante em campo cobra; o goleiro pode defender. */
function takePenalty(st: MatchState, atkSide: Side) {
  const defSide: Side = atkSide === "home" ? "away" : "home";
  const atk = st[atkSide]; const def = st[defSide];
  const taker = [...atk.lineup].filter((p) => !p.sentOff && p.pos !== "GOL").sort((a, b) => b.rating - a.rating)[0];
  const gk = def.lineup.find((p) => p.pos === "GOL" && !p.sentOff);
  if (!taker || !gk) return;
  push(st, { minute: st.minute, side: atkSide, type: "penalty", text: `PÊNALTI para o ${atk.short}! ${taker.name} vai para a cobrança.` });
  st.stats[atkSide].shots += 1; st.stats[atkSide].xg += 0.76;
  const chance = Math.max(0.55, Math.min(0.9, 0.78 + (taker.rating - gk.rating) / 300));
  const roll = rng(st);
  if (roll < chance) registerGoal(st, atkSide, taker, "de pênalti, no canto");
  else if (roll < chance + 0.12) {
    st.stats[atkSide].onTarget += 1; gk.form += 0.8; taker.form -= 0.5;
    push(st, { minute: st.minute, side: defSide, type: "save", text: `${gk.name} defende o pênalti de ${taker.name}!` });
    st.ball = { x: atkSide === "home" ? 88 : 12, y: 50, side: defSide, carrierId: gk.id };
  } else {
    taker.form -= 0.7;
    push(st, { minute: st.minute, side: atkSide, type: "miss", text: `${taker.name} isola a cobrança de pênalti!` });
    st.ball = { x: atkSide === "home" ? 92 : 8, y: 50, side: defSide, carrierId: def.lineup.find((p) => p.pos !== "GOL" && !p.sentOff)?.id };
  }
}

/** Lesão rara em campo: o jogador rende menos e a IA o substitui sozinha. */
function maybeInjury(st: MatchState) {
  if (rng(st) >= 0.0012) return;
  const side: Side = rng(st) < 0.5 ? "home" : "away";
  const t = st[side];
  const pool = t.lineup.filter((p) => !p.sentOff && !p.injured && p.pos !== "GOL");
  if (!pool.length) return;
  const p = pick(st, pool);
  p.injured = true; p.form -= 0.5;
  push(st, { minute: st.minute, side, type: "injury", text: `${p.name} (${t.short}) sente e fica no chão. Precisa de substituição!` });
}

/** Advance one sub-step (3 per minute). Returns the same (mutated clone) state. */
export function step(prev: MatchState): MatchState {
  if (prev.finished || prev.paused) return prev;
  const st: MatchState = structuredClone(prev);
  const atkSide = st.ball.side;
  const defSide: Side = atkSide === "home" ? "away" : "home";
  const currentCarrier = st[atkSide].lineup.find((p) => p.id === st.ball.carrierId && !p.sentOff);
  if (!currentCarrier) st.ball.carrierId = st[atkSide].lineup.find((p) => p.pos === "ATA" && !p.sentOff)?.id ?? st[atkSide].lineup.find((p) => p.pos !== "GOL" && !p.sentOff)?.id;
  const atk = st[atkSide];
  const def = st[defSide];
  const dir = atkSide === "home" ? 1 : -1;

  const aStr = strength(atk) * mentMod[atk.mentality].atk * formMod[atk.formation].atk * (atkSide === "home" ? 1.04 : 1);
  const dStr = strength(def) * mentMod[def.mentality].def * formMod[def.formation].def * (1 + (def.pressing - 1) * 0.06);
  const edge = (aStr - dStr) / 25; // ~ -0.5..0.5

  st.stats[atkSide].possession += 1;
  st.momentum = Math.max(-100, Math.min(100, st.momentum * 0.94 + (atkSide === "home" ? 6 : -6) * (1 + edge)));

  // Ball progression: controlled, short advances. The ball no longer races
  // across the pitch in a single simulation tick; possession changes create transitions.
  const progress = (2.2 + rng(st) * 2.6) * (1 + edge * 0.12);
  const lose = rng(st) < 0.2 - edge * 0.08 + (def.pressing - 1) * 0.045;
  if (lose) {
    st.ball.side = defSide;
    st.ball.carrierId = def.lineup.find((p) => p.pos === "ATA" && !p.sentOff)?.id ?? def.lineup.find((p) => p.pos !== "GOL" && !p.sentOff)?.id;
    if (rng(st) < 0.12) {
      st.stats[defSide].fouls += 1;
      const offender = pick(st, def.lineup.filter((p) => !p.sentOff && p.pos !== "GOL"));
      if (rng(st) < 0.22 + (def.pressing - 1) * 0.1) {
        if (offender.yellow) {
          offender.sentOff = true;
          push(st, { minute: st.minute, side: defSide, type: "red", text: `Segundo amarelo! ${offender.name} (${def.short}) está expulso!` });
          st.flash = { type: "card", side: defSide, text: "CARTÃO VERMELHO", at: Date.now() };
        } else {
          offender.yellow = true; offender.form -= 0.4;
          push(st, { minute: st.minute, side: defSide, type: "yellow", text: `Amarelo para ${offender.name} (${def.short}) após falta dura.` });
        }
      } else if (rng(st) < 0.3) {
        push(st, { minute: st.minute, side: defSide, type: "foul", text: `Falta de ${offender.name}. Jogo parado.` });
      }
      st.ball.side = atkSide;
      st.ball.carrierId = atk.lineup.find((p) => p.pos === "ATA" && !p.sentOff)?.id ?? atk.lineup.find((p) => p.pos !== "GOL" && !p.sentOff)?.id;
      const boxFoul = atkSide === "home" ? st.ball.x > 84 : st.ball.x < 16;
      if (boxFoul && rng(st) < 0.08) takePenalty(st, atkSide);
    }
  } else {
    st.ball.x = Math.max(4, Math.min(96, st.ball.x + progress * dir));
  }
  st.ball.y = Math.max(8, Math.min(92, st.ball.y + (rng(st) - 0.5) * 12));

  // Chance in the final third
  const inFinal = atkSide === "home" ? st.ball.x > 74 : st.ball.x < 26;
  if (!lose && inFinal && rng(st) < 0.14 + edge * 0.15) {
    const shooter = attacker(st, atk);
    const gk = def.lineup.find((p) => p.pos === "GOL")!;
    // Desempenho individual do atacante e do goleiro (personalidade, consistência, moral, condicionamento, tática).
    const pf = performanceFactor(st, shooter, st.minute);
    const gkPf = performanceFactor(st, gk, st.minute);
    const qualityBase = Math.max(0.04, Math.min(0.55, 0.075 + (shooter.rating - gk.rating) / 160 + edge * 0.12 + (rng(st) - 0.5) * 0.12));
    const quality = Math.max(0.02, Math.min(0.6, qualityBase * pf / gkPf));
    st.stats[atkSide].shots += 1;
    st.stats[atkSide].xg += quality;
    const roll = rng(st);
    if (roll < quality) {
      const options = atk.lineup.filter(p => p.id !== shooter.id && p.pos !== "GOL" && !p.sentOff);
      const assist = rng(st) < 0.75 ? options[Math.floor(rng(st) * options.length)] : undefined;
      const how = pick(st, ["com um chute colocado no ângulo", "de cabeça, firme", "com uma bomba de fora da área", "com uma cavadinha", "com finalização cruzada", "no rebote, empurrando para as redes"]);
      registerGoal(st, atkSide, shooter, how, assist);
    } else if (roll < quality + 0.3) {
      st.stats[atkSide].onTarget += 1; gk.form += 0.3;
      push(st, { minute: st.minute, side: atkSide, type: "save", text: `${shooter.name} finaliza e ${gk.name} faz grande defesa!` });
      if (rng(st) < 0.45) { st.stats[atkSide].corners += 1; push(st, { minute: st.minute, side: atkSide, type: "corner", text: `Escanteio para o ${atk.short}.` }); }
      else st.ball = { x: atkSide === "home" ? 88 : 12, y: 50, side: defSide, carrierId: gk.id };
    } else {
      push(st, { minute: st.minute, side: atkSide, type: "miss", text: `${shooter.name} arrisca... ${pick(st, ["por cima do gol!", "rente à trave!", "pela linha de fundo."])}` });
      st.ball = { x: atkSide === "home" ? 92 : 8, y: 50, side: defSide, carrierId: def.lineup.find((p) => p.pos !== "GOL" && !p.sentOff)?.id };
    }
  }

  // Stamina drain
  for (const side of ["home", "away"] as Side[]) {
    const t = st[side];
    for (const p of t.lineup) {
      if (p.sentOff) continue;
      p.energy = Math.max(15, p.energy - (0.14 + t.pressing * 0.07 + (t.mentality === "ofensiva" ? 0.04 : 0)) * (p.pos === "GOL" ? 0.3 : 1) * (t.energyDrainMult ?? 1));
    }
  }

  maybeInjury(st);

  // AI opponent manages the game
  if (st.second === 0 && (st.minute > 55 && st.minute % 10 === 0 || st[st.managedSide === "home" ? "away" : "home"].lineup.some((p) => p.injured))) aiManage(st);

  // Clock
  st.second += 1;
  if (st.second >= 3) {
    st.second = 0;
    st.minute += 1;
    if (st.half === 1 && st.minute === 45 + st.addedTime) {
      push(st, { minute: 45, type: "halftime", text: `Fim do primeiro tempo: ${st.home.short} ${st.score.home} x ${st.score.away} ${st.away.short}` });
      st.half = 2; st.minute = 45; st.addedTime = 2 + Math.floor(rng(st) * 4);
      st.ball = { x: 50, y: 50, side: "away", carrierId: st.away.lineup.find((p) => p.pos === "ATA")?.id ?? st.away.lineup[1]?.id };
      st.paused = true;
      for (const t of [st.home, st.away]) for (const p of t.lineup) p.energy = Math.min(100, p.energy + 12 + (t.halftimeEnergyBonus ?? 0));
    } else if (st.half === 1 && st.minute === 44) {
      st.addedTime = 1 + Math.floor(rng(st) * 3);
    } else if (st.half === 2 && st.minute >= 90 + st.addedTime) {
      st.finished = true;
      push(st, { minute: st.minute, type: "fulltime", text: `Fim de jogo! ${st.home.short} ${st.score.home} x ${st.score.away} ${st.away.short}` });
    }
  }
  return st;
}

function aiManage(st: MatchState) {
  const side: Side = st.managedSide === "home" ? "away" : "home";
  const t = st[side];
  const diff = st.score[side] - st.score[st.managedSide];
  const want: Mentality = diff < 0 ? "ofensiva" : diff > 0 ? "defensiva" : "equilibrada";
  if (t.mentality !== want) {
    t.mentality = want;
    push(st, { minute: st.minute, side, type: "tactic", text: `${t.short} muda postura: ${want}.` });
  }
  if (t.subsLeft > 0 && t.bench.length) {
    const tired = [...t.lineup].filter((p) => p.pos !== "GOL" && !p.sentOff).sort((a, b) => Number(!!b.injured) - Number(!!a.injured) || a.energy - b.energy)[0];
    if (tired && (tired.injured || tired.energy < 70)) {
      const inIdx = t.bench.findIndex((b) => b.pos === tired.pos);
      const sub = t.bench.splice(inIdx >= 0 ? inIdx : 0, 1)[0]!;
      t.lineup = t.lineup.map((p) => (p.id === tired.id ? sub : p));
      t.subsLeft -= 1;
      push(st, { minute: st.minute, side, type: "sub", text: `Substituição ${t.short}: sai ${tired.name}, entra ${sub.name}.` });
    }
  }
}

export function substitute(prev: MatchState, side: Side, outId: string, inId: string): MatchState {
  const st = structuredClone(prev);
  const t = st[side];
  const out = t.lineup.find((p) => p.id === outId);
  const inIdx = t.bench.findIndex((p) => p.id === inId);
  if (!out || out.sentOff || inIdx < 0 || t.subsLeft <= 0) return prev;
  const sub = t.bench.splice(inIdx, 1)[0]!;
  t.lineup = t.lineup.map((p) => (p.id === outId ? sub : p));
  t.subsLeft -= 1;
  push(st, { minute: st.minute, side, type: "sub", text: `Substituição ${t.short}: sai ${out.name}, entra ${sub.name}.` });
  return st;
}

export function setTactics(prev: MatchState, side: Side, patch: Partial<Pick<TeamState, "mentality" | "pressing" | "formation">>): MatchState {
  if (prev.finished) return prev;
  const cur = prev[side];
  if (
    (patch.mentality === undefined || patch.mentality === cur.mentality) &&
    (patch.pressing === undefined || patch.pressing === cur.pressing) &&
    (patch.formation === undefined || patch.formation === cur.formation)
  ) return prev;
  const st = structuredClone(prev);
  Object.assign(st[side], patch);
  const label = patch.mentality ? `postura ${patch.mentality}` : patch.formation ? `formação ${patch.formation}` : `pressão ${["baixa", "média", "alta"][patch.pressing ?? 1]}`;
  push(st, { minute: st.minute, side, type: "tactic", text: `${st[side].short} ajusta: ${label}.` });
  return st;
}

/** Formation slots in "attacking right" coordinates: x 0..100 along the pitch, y 0..100 across. */
const SLOTS: Record<Formation, [number, number][]> = {
  "4-3-3": [[5, 50], [22, 15], [20, 38], [20, 62], [22, 85], [40, 30], [37, 50], [40, 70], [60, 18], [64, 50], [60, 82]],
  "4-4-2": [[5, 50], [22, 15], [20, 38], [20, 62], [22, 85], [42, 15], [40, 40], [40, 60], [42, 85], [62, 40], [62, 60]],
  "3-5-2": [[5, 50], [20, 28], [19, 50], [20, 72], [40, 10], [38, 34], [36, 50], [38, 66], [40, 90], [62, 40], [62, 60]],
  "5-3-2": [[5, 50], [24, 8], [19, 30], [18, 50], [19, 70], [24, 92], [40, 30], [38, 50], [40, 70], [60, 40], [60, 60]],
};

export function playerPositions(st: MatchState, side: Side) {
  const t = st[side];
  const slots = SLOTS[t.formation];
  const hasBall = st.ball.side === side;
  // Work in each team's attacking direction so both sides use the same tactical rules.
  const ballX = side === "home" ? st.ball.x : 100 - st.ball.x;
  const ballY = st.ball.y;

  return t.lineup.map((p, i) => {
    const [sx, sy] = slots[i] ?? [50, 50];
    let x = sx;
    let y = sy;

    // The player in possession stays directly beside the ball; the ball renderer
    // uses this same player position so it can no longer drift independently.
    if (p.id === st.ball.carrierId && hasBall) {
      x = ballX;
      y = ballY;
    } else if (p.pos === "GOL" || i === 0) {
      // Goalkeeper shuffles across the goal mouth and edges forward only when safe.
      x += Math.max(0, ballX - 50) * 0.055;
      y += (ballY - 50) * 0.28;
    } else if (p.pos === "DEF") {
      // Defensive line steps up with possession and drops when the opponent attacks.
      x += (ballX - 50) * 0.13 + (hasBall ? 3 : -2);
      y += (ballY - sy) * 0.12;
    } else if (p.pos === "MEI") {
      // Midfielders slide toward the ball to offer passing options and cover space.
      x += (ballX - 50) * 0.2 + (hasBall ? 5 : -4);
      y += (ballY - sy) * 0.2;
    } else {
      // Forwards stretch the pitch with the ball and press the first pass without it.
      x += (ballX - 50) * 0.16 + (hasBall ? 8 : -5);
      y += (ballY - sy) * 0.13;
    }

    x = Math.max(p.pos === "GOL" ? 2 : 7, Math.min(p.pos === "GOL" ? 17 : 94, x));
    y = Math.max(5, Math.min(95, y));
    if (side === "away") x = 100 - x;
    return { p, x, y };
  });
}
