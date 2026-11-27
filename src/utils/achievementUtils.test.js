// Characterization tests: they freeze the current behavior of achievementUtils before any refactoring.
// Expected values were recorded from the code as received; a change here means a change of game rules.
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  getDefaultStats,
  isAchievementUnlocked,
  getCurrentTier,
  getNextTier,
  getTierProgress,
  getNewlyUnlockedAchievements,
  getNewTierAchievements,
  addUniqueToArray,
  recordLoginDate,
  getAchievementDisplayName,
} from './achievementUtils';
import { BOSS_MOBS, HOSTILE_MOBS, MINIBOSS_MOBS } from '../constants/gameData';

afterEach(() => vi.useRealTimers());

const SKILL_IDS = ['reading', 'math', 'writing', 'cleaning', 'memory', 'patterns'];
// Six skills: skillsAt(5) puts all of them at level 5, skillsAt(2, 3) gives 2 and 3 to the first ones and 1 to the rest.
const skillsAt = (...levels) =>
  Object.fromEntries(
    SKILL_IDS.map((id, i) => [id, { level: levels.length === 1 ? levels[0] : (levels[i] ?? 1), difficulty: 1 }]),
  );
const stats = (overrides = {}) => ({ ...getDefaultStats(), ...overrides });

describe('getDefaultStats (characterization)', () => {
  it('starts every counter at zero and every list empty', () => {
    expect(getDefaultStats()).toMatchInlineSnapshot(`
      {
        "achievementsUnlocked": [],
        "battlesThisSession": 0,
        "borderChanges": 0,
        "loginDates": [],
        "perfectMemoryGames": 0,
        "phantomsCaught": 0,
        "themeChanges": 0,
        "totalBossesDefeated": 0,
        "totalDeaths": 0,
        "totalMinibossesDefeated": 0,
        "totalMobsDefeated": 0,
        "uniqueBossesDefeated": [],
        "uniqueMinibossesDefeated": [],
        "uniqueMobsDefeated": [],
      }
    `);
  });

  it('returns a new object each time', () => {
    expect(getDefaultStats()).not.toBe(getDefaultStats());
  });
});

describe('isAchievementUnlocked (characterization)', () => {
  it('an unknown achievement is never unlocked', () => {
    expect(isAchievementUnlocked('nope', stats(), skillsAt(1))).toBe(false);
  });

  it('a tiered achievement is unlocked from its first tier', () => {
    expect(isAchievementUnlocked('phantom_hunter', stats({ phantomsCaught: 4 }), skillsAt(1))).toBe(false);
    expect(isAchievementUnlocked('phantom_hunter', stats({ phantomsCaught: 5 }), skillsAt(1))).toBe(true);
  });

  it('one-time achievements, just below and at their condition', () => {
    const cases = {
      first_steps: [[{}], [{ totalMobsDefeated: 1 }]],
      level_up: [
        [{}, skillsAt(1)],
        [{}, skillsAt(2, 1)],
      ],
      fashion_forward: [[{}], [{ themeChanges: 1 }]],
      framed: [[{}], [{ borderChanges: 1 }]],
      ouch: [[{}], [{ totalDeaths: 1 }]],
      dragon_slayer: [[{}], [{ totalBossesDefeated: 1 }]],
      mini_menace: [[{}], [{ totalMinibossesDefeated: 1 }]],
      perfectionist: [[{}], [{ perfectMemoryGames: 1 }]],
      speed_demon: [[{ battlesThisSession: 9 }], [{ battlesThisSession: 10 }]],
      dedicated: [
        [{ loginDates: ['2026-01-01', '2026-01-02'] }],
        [{ loginDates: ['2026-01-01', '2026-01-02', '2026-01-05'] }],
      ],
      high_roller: [
        [{}, skillsAt(1)],
        [{}, { ...skillsAt(1), math: { level: 1, difficulty: 7 } }],
      ],
      badge_collector: [
        [{}, skillsAt(1)],
        [{}, { ...skillsAt(1), math: { level: 20, earnedBadges: ['Wood'] } }],
      ],
      full_set: [
        [{}, { ...skillsAt(1), math: { level: 1, earnedBadges: Array(7).fill('x') } }],
        [{}, { ...skillsAt(1), math: { level: 1, earnedBadges: Array(8).fill('x') } }],
      ],
    };
    const results = Object.fromEntries(
      Object.entries(cases).map(([id, [[sBefore, kBefore = skillsAt(1)], [sAt, kAt = skillsAt(1)]]]) => [
        id,
        [isAchievementUnlocked(id, stats(sBefore), kBefore), isAchievementUnlocked(id, stats(sAt), kAt)],
      ]),
    );
    expect(results).toMatchInlineSnapshot(`
      {
        "badge_collector": [
          false,
          true,
        ],
        "dedicated": [
          false,
          true,
        ],
        "dragon_slayer": [
          false,
          true,
        ],
        "fashion_forward": [
          false,
          true,
        ],
        "first_steps": [
          false,
          true,
        ],
        "framed": [
          false,
          true,
        ],
        "full_set": [
          false,
          true,
        ],
        "high_roller": [
          false,
          true,
        ],
        "level_up": [
          false,
          true,
        ],
        "mini_menace": [
          false,
          true,
        ],
        "ouch": [
          false,
          true,
        ],
        "perfectionist": [
          false,
          true,
        ],
        "speed_demon": [
          false,
          true,
        ],
      }
    `);
  });

  it('collection achievements: unlocked once every mob of the game data was defeated at least once', () => {
    const allDefeated = stats({
      uniqueMobsDefeated: Object.keys(HOSTILE_MOBS),
      uniqueMinibossesDefeated: Object.keys(MINIBOSS_MOBS),
      uniqueBossesDefeated: Object.keys(BOSS_MOBS),
    });
    const ids = ['mini_master', 'world_ender', 'monster_manual'];
    expect(ids.map((id) => isAchievementUnlocked(id, stats(), skillsAt(1)))).toEqual([false, false, false]);
    expect(ids.map((id) => isAchievementUnlocked(id, allDefeated, skillsAt(1)))).toMatchInlineSnapshot(`
      [
        true,
        true,
        true,
      ]
    `);
  });

  it('collection achievements: one missing boss or miniboss keeps them locked', () => {
    const missingOne = stats({
      uniqueMinibossesDefeated: Object.keys(MINIBOSS_MOBS).slice(1),
      uniqueBossesDefeated: Object.keys(BOSS_MOBS).slice(1),
    });
    expect(isAchievementUnlocked('mini_master', missingOne, skillsAt(1))).toBe(false);
    expect(isAchievementUnlocked('world_ender', missingOne, skillsAt(1))).toBe(false);
  });
});

describe('tiers (characterization)', () => {
  it('getCurrentTier, getNextTier and getTierProgress around the phantom_hunter thresholds', () => {
    const rows = [0, 4, 5, 9, 10, 12, 50, 99, 100, 150].map((caught) => {
      const s = stats({ phantomsCaught: caught });
      return `${caught}: tier ${getCurrentTier('phantom_hunter', s, {})}, next ${getNextTier('phantom_hunter', s, {})?.level ?? 'none'}, ${getTierProgress('phantom_hunter', s, {})} %`;
    });
    expect(rows).toMatchInlineSnapshot(`
      [
        "0: tier -1, next 5, 0 %",
        "4: tier -1, next 5, 80 %",
        "5: tier 0, next 10, 0 %",
        "9: tier 0, next 10, 80 %",
        "10: tier 1, next 15, 0 %",
        "12: tier 1, next 15, 40 %",
        "50: tier 5, next 75, 0 %",
        "99: tier 6, next 100, 96 %",
        "100: tier 7, next none, 100 %",
        "150: tier 7, next none, 100 %",
      ]
    `);
  });

  it('combined_levels sums the levels, skill_mastery takes the lowest level', () => {
    const skills = skillsAt(20, 20, 20, 20, 20, 60);
    expect([
      getCurrentTier('combined_levels', stats(), skills),
      getCurrentTier('skill_mastery', stats(), skills),
    ]).toEqual([0, 0]);
    expect(getTierProgress('combined_levels', stats(), skills)).toBe(60);
  });

  it('non-tiered or unknown achievements have no tier', () => {
    expect(getCurrentTier('ouch', stats(), {})).toBe(-1);
    expect(getCurrentTier('nope', stats(), {})).toBe(-1);
    expect(getNextTier('ouch', stats(), {})).toBeNull();
    expect(getTierProgress('ouch', stats(), {})).toBe(0);
  });
});

describe('detecting changes between two states (characterization)', () => {
  it('getNewlyUnlockedAchievements lists only what was locked before and unlocked after', () => {
    const before = stats({ totalDeaths: 1 });
    const after = stats({ totalDeaths: 2, themeChanges: 1, phantomsCaught: 5 });
    expect(getNewlyUnlockedAchievements(before, after, skillsAt(1), skillsAt(2, 1))).toMatchInlineSnapshot(`
      [
        "phantom_hunter",
        "level_up",
        "fashion_forward",
      ]
    `);
  });

  it('getNewTierAchievements lists tiered achievements that reached a higher tier', () => {
    const before = stats({ phantomsCaught: 5 });
    const after = stats({ phantomsCaught: 15 });
    expect(getNewTierAchievements(before, after, skillsAt(19), skillsAt(20))).toMatchInlineSnapshot(`
      [
        {
          "achievementId": "phantom_hunter",
          "tierIndex": 2,
        },
        {
          "achievementId": "skill_mastery",
          "tierIndex": 0,
        },
      ]
    `);
    expect(getNewTierAchievements(after, after, skillsAt(20), skillsAt(20))).toEqual([]);
  });
});

describe('small helpers (characterization)', () => {
  it('addUniqueToArray adds a missing value and returns the same array otherwise', () => {
    const arr = ['Zombie'];
    expect(addUniqueToArray(arr, 'Skeleton')).toEqual(['Zombie', 'Skeleton']);
    expect(addUniqueToArray(arr, 'Zombie')).toBe(arr);
  });

  it('recordLoginDate adds the UTC date once per day (D28)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-03-10T23:30:00Z'));
    expect(recordLoginDate(['2026-03-09'])).toEqual(['2026-03-09', '2026-03-10']);
    const dates = ['2026-03-10'];
    expect(recordLoginDate(dates)).toBe(dates);
  });

  it('getAchievementDisplayName uses the tier name once a tier is reached', () => {
    expect([
      getAchievementDisplayName('phantom_hunter', stats(), {}),
      getAchievementDisplayName('phantom_hunter', stats({ phantomsCaught: 10 }), {}),
      getAchievementDisplayName('ouch', stats(), {}),
      getAchievementDisplayName('nope', stats(), {}),
    ]).toMatchInlineSnapshot(`
      [
        "Ghost Buster",
        "Silver Ghost Buster",
        "Ouch!",
        "",
      ]
    `);
  });
});
