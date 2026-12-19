// Atributos individuais de jogador — profundidade de simulação.
// Todos os valores são determinísticos (seeded) e preservados em saves existentes.
import { type Player, type Pos } from './career';

/** Gerador de números aleatórios determinístico a partir de uma seed. */
export function seeded(seed: string) {
  let v = 2166136261;
  for (const c of seed) v = Math.imul(v ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => { v = (Math.imul(v, 1664525) + 1013904223) >>> 0; return v / 4294967296; };
}

export type PlayerPersonality = 'LÍDER' | 'VETERANO' | 'PROMESSA' | 'INSTÁVEL' | 'EQUILIBRADO' | 'COMBATIVO';
export type PlayerMentality = 'VENCEDORA' | 'REGULAR' | 'COMBATIVA' | 'CALMA';
export type PlayerRole = 'Goleiro' | 'Zagueiro' | 'Lateral' | 'Volante' | 'Meia' | 'Ponta' | 'Centroavante';

export type PlayerTraits = {
  personality: PlayerPersonality;
  mentality: PlayerMentality;
  consistency: number;   // 0-100: quão estável é o desempenho jogo a jogo
  leadership: number;    // 0-100: influência em campo
  tacticalIQ: number;    // 0-100: leitura tática e posicionamento
  experience: number;    // 0-100: jogos e minutos acumulados
  morale: number;        // 0-100: confiança/moral atual
  fitness: number;       // 0-100: condicionamento físico atual
  adaptation: number;    // 0-100: adaptação ao clube (afeta rendimento recente)
  chemistry: number;     // 0-100: entrosamento com os companheiros
  role?: PlayerRole;
};

export const DEFAULT_TRAITS: PlayerTraits = {
  personality: 'EQUILIBRADO',
  mentality: 'REGULAR',
  consistency: 60,
  leadership: 50,
  tacticalIQ: 50,
  experience: 50,
  morale: 70,
  fitness: 80,
  adaptation: 70,
  chemistry: 60,
};

export const PERSONALITY_LABEL: Record<PlayerPersonality, string> = {
  LÍDER: 'Líder',
  VETERANO: 'Veterano',
  PROMESSA: 'Promessa',
  INSTÁVEL: 'Instável',
  EQUILIBRADO: 'Equilibrado',
  COMBATIVO: 'Combativo',
};

export const MENTALITY_LABEL: Record<PlayerMentality, string> = {
  VENCEDORA: 'Vencedora',
  REGULAR: 'Regular',
  COMBATIVA: 'Combativa',
  CALMA: 'Calma',
};

export const PERSONALITY_COLOR: Record<PlayerPersonality, string> = {
  LÍDER: 'var(--accent)',
  VETERANO: 'var(--blue)',
  PROMESSA: 'var(--gold)',
  INSTÁVEL: 'var(--danger)',
  EQUILIBRADO: 'var(--muted)',
  COMBATIVO: 'var(--away)',
};

/** Gera traços determinísticos baseados no ID do jogador e seed. */
export function generateTraits(seed: string, rating: number, age: number): PlayerTraits {
  const r = seeded(seed);
  const personalityRoll = r();
  let personality: PlayerPersonality;
  if (personalityRoll < 0.08) personality = 'LÍDER';
  else if (personalityRoll < 0.20) personality = 'VETERANO';
  else if (personalityRoll < 0.30) personality = 'PROMESSA';
  else if (personalityRoll < 0.42) personality = 'INSTÁVEL';
  else if (personalityRoll < 0.70) personality = 'EQUILIBRADO';
  else personality = 'COMBATIVO';

  const mentalityRoll = r();
  let mentality: PlayerMentality;
  if (mentalityRoll < 0.25) mentality = 'VENCEDORA';
  else if (mentalityRoll < 0.55) mentality = 'REGULAR';
  else if (mentalityRoll < 0.80) mentality = 'COMBATIVA';
  else mentality = 'CALMA';

  const baseConsistency = 40 + Math.floor(r() * 45);
  const baseLeadership = age >= 28 ? 45 + Math.floor(r() * 35) : 20 + Math.floor(r() * 30);
  const baseTactical = 40 + Math.floor(r() * 40);
  const baseExperience = Math.min(95, 20 + age * 3 + Math.floor(r() * 15));
  const baseMorale = 55 + Math.floor(r() * 30);
  const baseFitness = 65 + Math.floor(r() * 25);
  const baseAdaptation = 50 + Math.floor(r() * 35);
  const baseChemistry = 45 + Math.floor(r() * 35);

  return {
    personality, mentality,
    consistency: baseConsistency,
    leadership: baseLeadership,
    tacticalIQ: baseTactical,
    experience: baseExperience,
    morale: baseMorale,
    fitness: baseFitness,
    adaptation: baseAdaptation,
    chemistry: baseChemistry,
  };
}

/** Aplica traços a um Player existente sem apagar campos. */
export function applyTraits(player: Player, seed?: string): Player {
  if (player.traits && seed === undefined) return player;
  const s = seed ?? `traits:${player.id}:${player.age}:${player.rating}`;
  const traits = generateTraits(s, player.rating, player.age);
  return { ...player, traits };
}

/** Garante que um jogador tenha traços (para saves antigos sem o campo). */
export function ensureTraits(player: Player): Player {
  if (player.traits) return player;
  return applyTraits(player);
}

/** Fator de desempenho de um jogador em uma partida (0.6 .. 1.4). */
export function performanceFactor(p: { traits?: PlayerTraits; rating?: number; pos?: Pos }, minute: number): number {
  const t = p.traits ?? DEFAULT_TRAITS;
  // Consistência: jogadores instáveis oscilam mais.
  const consistencyMod = 0.85 + (t.consistency / 100) * 0.3;
  // Moral afeta diretamente.
  const moraleMod = 0.9 + (t.morale / 100) * 0.2;
  // Condicionamento cai ao longo da partida.
  const fitnessMod = 0.85 + (t.fitness / 100) * 0.3 - (minute / 90) * 0.15;
  // Experiência ajuda nos minutos finais.
  const experienceMod = 0.95 + (t.experience / 100) * 0.1 * (minute > 70 ? 1 : 0.5);
  // Liderança ajuda em momentos de pressão.
  const leadershipMod = 0.98 + (t.leadership / 100) * 0.04;
  return Math.max(0.6, Math.min(1.4, consistencyMod * moraleMod * fitnessMod * experienceMod * leadershipMod));
}

/** Variação de moral por resultado de partida. */
export function moraleDelta(result: 'win' | 'draw' | 'loss', personality: PlayerPersonality): number {
  if (result === 'win') return personality === 'LÍDER' ? 10 : ['VENCEDORA'].includes(personality) ? 8 : 6;
  if (result === 'draw') return personality === 'COMBATIVO' ? 2 : 0;
  return personality === 'INSTÁVEL' ? -12 : personality === 'VETERANO' ? -4 : -8;
}

/** Sorteia um jogador para ser o capitão com base em liderança e experiência. */
export function pickCaptain(squad: Player[]): Player | undefined {
  return [...squad]
    .filter(p => p.pos !== 'GOL')
    .sort((a, b) => {
      const ta = a.traits ?? DEFAULT_TRAITS;
      const tb = b.traits ?? DEFAULT_TRAITS;
      const sa = ta.leadership * 0.6 + ta.experience * 0.4;
      const sb = tb.leadership * 0.6 + tb.experience * 0.4;
      return sb - sa;
    })[0];
}

/** Simulated technical/physical attributes, generated consistently from stable identity. */
export function playerAttributes(player:Pick<Player,'id'|'pos'|'rating'|'traits'>){
 const random=seeded("attributes:"+player.id);
 const n=(offset=0)=>Math.max(20,Math.min(99,Math.round(player.rating+offset+(random()-.5)*14)));
 const role=player.pos;
 return {pace:n(role==='ATA'?5:0),passing:n(role==='MEI'?7:0),finishing:n(role==='ATA'?9:role==='DEF'?-12:-4),tackling:n(role==='DEF'?9:role==='ATA'?-12:0),vision:n(role==='MEI'?8:0),control:n(role==='GOL'?-10:4),strength:n(role==='DEF'?7:0),reflexes:n(role==='GOL'?8:-24),handling:n(role==='GOL'?7:-27),positioning:n(role==='DEF'||role==='GOL'?7:0),composure:n(0)};
}

/** Fictional game preferences, not claims about any real athlete. */
export function professionalTraits(p:Pick<Player,"id">){const r=seeded("professional:"+p.id);return {loyalty:40+Math.floor(r()*60),ambition:40+Math.floor(r()*60),professionalism:45+Math.floor(r()*55),pressure:40+Math.floor(r()*60)};}
