import { beforeEach, describe, expect, it } from 'vitest';
import { advanceMatch,advanceMatchBatch,substituteMatch,setMatchTactic } from '../match-new/simulation';
import { makeLiveWorld,restoreLiveWorld } from '../match-new/live-session';
import { clearLive, liveSeed, liveStorageKey, loadLive, saveLive } from './live-lock';

const fresh = () => makeLiveWorld({home:{id:'cor',name:'Corinthians',short:'COR',color:'#fff',rating:80},away:{id:'san',name:'Santos',short:'SAN',color:'#222',rating:75},seed:'recovery',managedSide:'home'});
beforeEach(() => localStorage.clear());
describe('Started match recovery', () => {
  it('preserves the clock, score, formation, substitutions and random state across reloads', () => {
    let m = setMatchTactic(fresh(), 'home', { formation: '5-3-2' });
    const home=m.clubs.home;
    m = substituteMatch(m, 'home', home.starters[1]!.id, home.bench[1]!.id);
    m=advanceMatchBatch({...m,running:true},15);
    expect(saveLive('recovery',m)).toBe(true);
    const saved = loadLive('recovery')?.match;
    expect(saved).toEqual({...m,running:false});
    expect(saved?.clubs.home.formation).toBe('5-3-2');
    expect(saved?.clubs.home.substitutions).toBe(4);
    const resumed=restoreLiveWorld(localStorage.getItem("cc-match-v3:recovery"),fresh())
    expect(advanceMatch({...resumed,running:true})).toEqual(advanceMatch(m));
  });
  it('does not lock pre-game fixtures and clears finished fixtures on return', () => {
    saveLive('pre-game',fresh());
    expect(loadLive('pre-game')).toBeNull();
    saveLive('finished',{...fresh(),elapsed:1620,finished:true});
    expect(loadLive('finished')?.match.finished).toBe(true);
    clearLive('finished');
    expect(loadLive('finished')).toBeNull();
  });
  it('isolates identical fixtures between accounts and careers', () => {
    const seed = liveSeed('2026', 'league', 1, 'corinthians', 'santos');
    const key = liveStorageKey(seed, 'account-a:career-a');
    saveLive(key,advanceMatch({...fresh(),running:true}));
    expect(loadLive(key)).not.toBeNull();
    for(const scope of ['account-b:career-a','account-a:career-b']) expect(loadLive(liveStorageKey(seed,scope))).toBeNull();
  });
  it('ignores malformed snapshots instead of crashing recovery', () => {
    const base=fresh();
    for(const bad of ['{',JSON.stringify({minute:8}),JSON.stringify({...base,elapsed:200,positions:{}})]){
      localStorage.setItem('cc-match-v3:broken',bad);
      expect(loadLive('broken')).toBeNull();
      expect(restoreLiveWorld(bad,base)).toBe(base);
    }
    const other=fresh();other.clubs.away.id="other";
    expect(restoreLiveWorld(JSON.stringify(other),base)).toBe(base);
  });
});
