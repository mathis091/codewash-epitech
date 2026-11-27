import { describe, it, expect, vi, afterEach } from 'vitest';
import { getRandomBoss } from './gameUtils';
import { BOSS_MOBS } from '../constants/gameData';

afterEach(() => vi.restoreAllMocks());

describe('getRandomBoss (characterization)', () => {
  it('returns the first boss when Math.random is 0', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(getRandomBoss()).toBe(Object.keys(BOSS_MOBS)[0]);
  });

  it('returns the last boss when Math.random is just below 1', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.999999);
    const keys = Object.keys(BOSS_MOBS);
    expect(getRandomBoss()).toBe(keys[keys.length - 1]);
  });
});
