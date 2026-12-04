import { beforeEach, describe, expect, it } from 'vitest';
import { createMatch, createTeam, makeSquad, setTactics, step, substitute } from './engine';
import { clearLive, liveSeed, liveStorageKey, loadLive, pendingLiveSeed, saveLive } from './live-lock';

const fresh = () => createMatch(createTeam('Corinthians', 'COR', 'home-kit', 80, makeSquad('home', 80)), createTeam('Santos', 'SAN', 'away-kit', 75, makeSquad('away', 75)), 'recovery');
beforeEach(() => localStorage.clear());
describe('Started match recovery', () => {
  it('preserves the clock, score, formation, substitutions and random state across reloads', () => {
    let m = setTactics(fresh(), 'home', { formation: '5-3-2' });
    const out = m.home.lineup[1], incoming = m.home.bench[0];
    if (!out || !incoming) throw Error('Missing fixture player');
    m = substitute(m, 'home', out.id, incoming.id);
    for (let i = 0; i < 15; i++) m = step(m);
    saveLive('recovery', { match: m, started: true });
    const saved = loadLive('recovery');
    expect(saved?.match).toEqual(m);
    expect(saved?.match.home.formation).toBe('5-3-2');
    expect(saved?.match.home.subsLeft).toBe(4);
    if (!saved) throw Error('Missing recovery');
    expect(step(saved.match)).toEqual(step(m));
  });
  it('does not lock pre-game fixtures and clears finished fixtures on return', () => {
    saveLive('pre-game', { match: fresh(), started: false });
    expect(loadLive('pre-game')).toBeNull();
    saveLive('finished', { match: { ...fresh(), finished: true }, started: true });
    expect(loadLive('finished')?.match.finished).toBe(true);
    expect(pendingLiveSeed(['finished'])).toBeNull();
    clearLive('finished');
    expect(loadLive('finished')).toBeNull();
  });
  it('isolates identical fixtures between accounts and careers', () => {
    const seed = liveSeed('2025', 'league', 1, 'corinthians', 'santos');
    const key = liveStorageKey(seed, 'account-a:career-a');
    saveLive(key, { match: fresh(), started: true });
    expect(loadLive(liveStorageKey(seed, 'account-b:career-a'))).toBeNull();
    expect(loadLive(liveStorageKey(seed, 'account-a:career-b'))).toBeNull();
    expect(pendingLiveSeed([key])).toBe(key);
  });
  it('ignores malformed snapshots instead of crashing recovery', () => {
    localStorage.setItem('ccw:live:broken', '{');
    expect(loadLive('broken')).toBeNull();
    localStorage.setItem('ccw:live:broken', JSON.stringify({ started: true, match: { minute: 8 } }));
    expect(loadLive('broken')).toBeNull();
  });
});