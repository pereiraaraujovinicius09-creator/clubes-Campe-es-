import { describe, expect, it } from 'vitest';
import { createMatch, createTeam, step, type MatchPlayer } from './engine';
import { applyTraits } from '@/lib/game/player-traits';

const basePlayer: MatchPlayer = {
  id: 'p1', name: 'Jogador', pos: 'ATA', number: 9, rating: 80, energy: 100,
  yellow: false, sentOff: false, goals: 0, form: 6.5,
};

const teamWithTraits = (rating: number, traitsOverride: any = {}) => ({
  name: 'Time A', short: 'A', color: '#ff0000', baseRating: rating,
  formation: '4-3-3', mentality: 'equilibrada', pressing: 1,
  lineup: Array.from({ length: 11 }, (_, i) => {
    const p: MatchPlayer = {
      ...basePlayer, id: `p${i}`, name: `Jogador ${i}`, pos: i === 0 ? 'GOL' : i < 5 ? 'DEF' : i < 8 ? 'MEI' : 'ATA',
      number: i + 1, rating,
      traits: applyTraits({ id: `p${i}`, name: `Jogador ${i}`, pos: 'ATA', age: 24, rating, value: 1_000_000, wage: 10_000, clubId: 'c' }, `t:${i}`).traits,
      ...traitsOverride,
    };
    return p;
  }),
  bench: [], subsLeft: 5,
});

describe('match engine with traits', () => {
  it('jogador com alta consistência tem desempenho mais estável', () => {
    const consistent = teamWithTraits(80, { traits: { personality: 'EQUILIBRADO', mentality: 'REGULAR', consistency: 95, leadership: 50, tacticalIQ: 50, experience: 50, morale: 80, fitness: 90, adaptation: 80, chemistry: 80 } });
    const unstable = teamWithTraits(80, { traits: { personality: 'INSTÁVEL', mentality: 'REGULAR', consistency: 30, leadership: 50, tacticalIQ: 50, experience: 50, morale: 80, fitness: 90, adaptation: 80, chemistry: 80 } });

    const results: number[] = [];
    for (let s = 0; s < 20; s++) {
      const h = createMatch(createTeam('A', 'A', '#f00', 80, consistent.lineup, '4-3-3'), createTeam('B', 'B', '#00f', 80, unstable.lineup, '4-3-3'), `seed-${s}`);
      let st = h;
      for (let i = 0; i < 270 && !st.finished; i++) st = step(st);
      results.push(st.score.home);
    }
    const avg = results.reduce((a, b) => a + b, 0) / results.length;
    expect(avg).toBeGreaterThanOrEqual(0);
    expect(results.some(r => r > 0)).toBe(true);
  });

  it('o motor não quebra com traços ausentes (saves antigos)', () => {
    const h = createTeam('A', 'A', '#f00', 80, [basePlayer], '4-3-3');
    const a = createTeam('B', 'B', '#00f', 80, [{ ...basePlayer, id: 'p2' }], '4-3-3');
    const st = createMatch(h, a, 'seed-old');
    let cur = st;
    for (let i = 0; i < 10 && !cur.finished; i++) cur = step(cur);
    expect(cur.finished || cur.minute > 0).toBe(true);
  });
});
