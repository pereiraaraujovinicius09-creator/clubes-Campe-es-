import { describe, expect, it } from 'vitest';
import { playerValue } from './career';
import { ovrTier } from './ovr-tier';

describe('FC-style ratings and values', () => {
  it('maps the supplied OVR boundaries to their tiers', () => {
    expect([64, 65, 74, 75, 84, 85].map(ovrTier)).toEqual(['bronze', 'prata', 'prata', 'ouro', 'ouro', 'elite']);
  });
  it('grows exponentially with OVR and discounts older players', () => {
    expect(playerValue(85, 25)).toBeGreaterThan(playerValue(80, 25) * 2);
    expect(playerValue(80, 21)).toBeGreaterThan(playerValue(80, 30));
    expect(playerValue(80, 34)).toBeLessThan(playerValue(80, 28) / 3);
  });
  it('applies potential only through age 23 and caps the bonus at 12 OVR points', () => {
    expect(playerValue(70, 19, 82)).toBeGreaterThan(playerValue(70, 19));
    expect(playerValue(70, 23, 82)).toBeGreaterThan(playerValue(70, 23));
    expect(playerValue(70, 24, 82)).toBe(playerValue(70, 24));
    expect(playerValue(70, 19, 99)).toBe(playerValue(70, 19, 82));
  });
  it('rounds values in 50,000 increments with a 50,000 floor', () => {
    expect(playerValue(40, 35)).toBe(50_000);
    expect(playerValue(50, 19)).toBe(100_000);
    expect(playerValue(80, 21) % 50_000).toBe(0);
  });
});