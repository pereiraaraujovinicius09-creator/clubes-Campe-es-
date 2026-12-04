import { describe, expect, it } from 'vitest';
import { applyTraits, generateTraits, performanceFactor, moraleDelta, pickCaptain, type PlayerTraits } from './player-traits';
import { type Player } from './career';

describe('player-traits', () => {
  it('gera traços determinísticos', () => {
    const a = generateTraits('x:1', 70, 22);
    const b = generateTraits('x:1', 70, 22);
    expect(a).toEqual(b);
    expect(a.consistency).toBeGreaterThanOrEqual(40);
    expect(a.consistency).toBeLessThanOrEqual(85);
    expect(a.morale).toBeGreaterThanOrEqual(55);
    expect(a.fitness).toBeGreaterThanOrEqual(65);
  });

  it('aplica traços a um jogador sem apagar campos', () => {
    const p: Player = { id: 'p1', name: 'Zé', pos: 'ATA', age: 20, rating: 75, value: 1_000_000, wage: 10_000, clubId: 'c1' };
    const withTraits = applyTraits(p);
    expect(withTraits.traits).toBeDefined();
    expect(withTraits.name).toBe('Zé');
    expect(withTraits.rating).toBe(75);
  });

  it('ensureTraits não duplica traços existentes', () => {
    const p: Player = { id: 'p1', name: 'Zé', pos: 'ATA', age: 20, rating: 75, value: 1_000_000, wage: 10_000, clubId: 'c1', traits: { personality: 'LÍDER', mentality: 'VENCEDORA', consistency: 90, leadership: 90, tacticalIQ: 90, experience: 90, morale: 90, fitness: 90, adaptation: 90, chemistry: 90 } };
    const r = applyTraits(p);
    expect(r.traits!.personality).toBe('LÍDER');
  });

  it('performance factor varia com moral e minuto', () => {
    const high: Player = { id: 'h', name: 'A', pos: 'ATA', age: 22, rating: 80, value: 1_000_000, wage: 10_000, clubId: 'c1', traits: { personality: 'EQUILIBRADO', mentality: 'REGULAR', consistency: 90, leadership: 50, tacticalIQ: 50, experience: 50, morale: 90, fitness: 90, adaptation: 50, chemistry: 50 } };
    const low: Player = { id: 'l', name: 'B', pos: 'ATA', age: 22, rating: 80, value: 1_000_000, wage: 10_000, clubId: 'c1', traits: { personality: 'EQUILIBRADO', mentality: 'REGULAR', consistency: 30, leadership: 50, tacticalIQ: 50, experience: 50, morale: 40, fitness: 50, adaptation: 50, chemistry: 50 } };
    const fh = performanceFactor(high, 10);
    const fl = performanceFactor(low, 10);
    expect(fh).toBeGreaterThan(fl);
  });

  it('moral sobe com vitória e cai com derrota', () => {
    expect(moraleDelta('win', 'LÍDER')).toBeGreaterThan(0);
    expect(moraleDelta('loss', 'INSTÁVEL')).toBeLessThan(moraleDelta('loss', 'VETERANO'));
    expect(moraleDelta('draw', 'COMBATIVO')).toBeGreaterThan(0);
  });

  it('capitão tem mais liderança e experiência', () => {
    const squad: Player[] = [
      { id: 'a', name: 'Jovem', pos: 'ATA', age: 19, rating: 70, value: 100_000, wage: 5_000, clubId: 'c', traits: { personality: 'EQUILIBRADO', mentality: 'REGULAR', consistency: 60, leadership: 30, tacticalIQ: 50, experience: 30, morale: 70, fitness: 80, adaptation: 70, chemistry: 60 } },
      { id: 'b', name: 'Veterano', pos: 'DEF', age: 32, rating: 75, value: 200_000, wage: 15_000, clubId: 'c', traits: { personality: 'LÍDER', mentality: 'VENCEDORA', consistency: 80, leadership: 90, tacticalIQ: 80, experience: 95, morale: 75, fitness: 70, adaptation: 80, chemistry: 70 } },
    ];
    const cap = pickCaptain(squad);
    expect(cap?.id).toBe('b');
  });
});
