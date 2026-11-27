// Characterization tests: they freeze the current behavior of gameUtils before any refactoring (D09, D32).
// Expected values were recorded from the code as received; a change here means a change of game rules.
import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  getRandomMob,
  getRandomFriendlyMob,
  getRandomMiniboss,
  getRandomBoss,
  getEncounterType,
  getMobForSkill,
  getDifficultyMultiplier,
  calculateDamage,
  calculateMobHealth,
  getExpectedDifficulty,
  calculateXPReward,
  calculateXPToLevel,
  getReadingWord,
  generateMathProblem,
  getWordForDifficulty,
} from './gameUtils';
import {
  BOSS_MOBS,
  CHEST_BLOCKS,
  FRIENDLY_MOBS,
  FUNNY_LONG_WORDS,
  HOSTILE_MOBS,
  MINIBOSS_MOBS,
  READING_WORDS,
  SPECIAL_CHESTS,
  WRITING_DIFFICULTY_POOLS,
} from '../constants/gameData';

afterEach(() => vi.restoreAllMocks());

// Makes Math.random return the given values in order, then the last one forever.
const randomSequence = (...values) => {
  const spy = vi.spyOn(Math, 'random').mockReturnValue(values.at(-1));
  values.forEach((v) => spy.mockReturnValueOnce(v));
};

const first = (obj) => Object.keys(obj)[0];
const last = (obj) => Object.keys(obj).at(-1);

describe('random mob pickers (characterization)', () => {
  it('getRandomMob picks in HOSTILE_MOBS order and skips the excluded mob', () => {
    randomSequence(0);
    expect(getRandomMob()).toBe(first(HOSTILE_MOBS));
    expect(getRandomMob(first(HOSTILE_MOBS))).toBe(Object.keys(HOSTILE_MOBS)[1]);
    randomSequence(0.999999);
    expect(getRandomMob()).toBe(last(HOSTILE_MOBS));
  });

  it('getRandomFriendlyMob, getRandomMiniboss and getRandomBoss map Math.random onto their pool', () => {
    randomSequence(0);
    expect(getRandomFriendlyMob()).toBe(first(FRIENDLY_MOBS));
    expect(getRandomMiniboss()).toBe(first(MINIBOSS_MOBS));
    expect(getRandomBoss()).toBe(first(BOSS_MOBS));
    randomSequence(0.999999);
    expect(getRandomFriendlyMob()).toBe(last(FRIENDLY_MOBS));
    expect(getRandomMiniboss()).toBe(last(MINIBOSS_MOBS));
    expect(getRandomBoss()).toBe(last(BOSS_MOBS));
  });
});

describe('getEncounterType (characterization)', () => {
  it('follows a 20-level cycle: miniboss at 10, boss at 20, hostile otherwise', () => {
    const levels = [1, 9, 10, 11, 19, 20, 21, 30, 40, 199, 200];
    expect(Object.fromEntries(levels.map((l) => [l, getEncounterType(l)]))).toMatchInlineSnapshot(`
      {
        "1": "hostile",
        "10": "miniboss",
        "11": "hostile",
        "19": "hostile",
        "199": "hostile",
        "20": "boss",
        "200": "boss",
        "21": "hostile",
        "30": "miniboss",
        "40": "boss",
        "9": "hostile",
      }
    `);
  });
});

describe('getMobForSkill (characterization)', () => {
  const standardChests = Object.keys(CHEST_BLOCKS).filter((k) => !SPECIAL_CHESTS.includes(k));

  it('cleaning: Ender Chest every 20 levels, Shulker Box every 5, standard chests in order otherwise', () => {
    const mob = (level) => getMobForSkill({ id: 'cleaning' }, { level });
    expect(mob(20)).toBe('Ender Chest');
    expect(mob(40)).toBe('Ender Chest');
    expect(mob(5)).toBe('Shulker Box');
    expect(mob(15)).toBe('Shulker Box');
    expect(mob(1)).toBe(standardChests[0]);
    expect(mob(2)).toBe(standardChests[1]);
    const levels = [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 13, 14];
    expect(levels.map((l) => `${l}: ${mob(l)}`)).toMatchInlineSnapshot(`
      [
        "1: Chest",
        "2: Trapped Chest",
        "3: Barrel",
        "4: Bundle",
        "6: Trapped Chest",
        "7: Barrel",
        "8: Bundle",
        "9: Chest",
        "11: Barrel",
        "12: Bundle",
        "13: Chest",
        "14: Trapped Chest",
      ]
    `);
  });

  it('memory: keeps the stored mob, otherwise picks a random friendly mob, whatever the level', () => {
    expect(getMobForSkill({ id: 'memory' }, { level: 20, memoryMob: 'Stored' })).toBe('Stored');
    randomSequence(0);
    expect(getMobForSkill({ id: 'memory' }, { level: 20 })).toBe(first(FRIENDLY_MOBS));
  });

  it('boss and miniboss levels: keep the stored one, otherwise pick a random one', () => {
    expect(getMobForSkill({ id: 'math' }, { level: 20, currentBoss: 'B' })).toBe('B');
    expect(getMobForSkill({ id: 'math' }, { level: 10, currentMiniboss: 'M' })).toBe('M');
    randomSequence(0);
    expect(getMobForSkill({ id: 'math' }, { level: 40 })).toBe(first(BOSS_MOBS));
    expect(getMobForSkill({ id: 'math' }, { level: 30 })).toBe(first(MINIBOSS_MOBS));
  });

  it('combat skills at hostile levels: use their own stored field, otherwise a random hostile mob', () => {
    const stored = { level: 3, readingMob: 'R', mathMob: 'M', writingMob: 'W', patternMob: 'P', currentMob: 'X' };
    expect(['reading', 'math', 'writing', 'patterns'].map((id) => getMobForSkill({ id }, stored))).toEqual([
      'R',
      'M',
      'W',
      'P',
    ]);
    randomSequence(0);
    expect(getMobForSkill({ id: 'reading' }, { level: 3, currentMob: 'X' })).toBe(first(HOSTILE_MOBS));
  });

  it('other skills: keep currentMob only if it is a known hostile mob', () => {
    const known = last(HOSTILE_MOBS);
    expect(getMobForSkill({ id: 'other' }, { level: 3, currentMob: known })).toBe(known);
    randomSequence(0);
    expect(getMobForSkill({ id: 'other' }, { level: 3, currentMob: 'Unknown' })).toBe(first(HOSTILE_MOBS));
    expect(getMobForSkill({ id: 'other' }, { level: 3 })).toBe(first(HOSTILE_MOBS));
  });
});

describe('combat formulas (characterization)', () => {
  const difficulties = [1, 2, 3, 4, 5, 6, 7];

  it('multiplier, damage and mob health per difficulty', () => {
    expect(
      difficulties.map((d) => ({
        d,
        multiplier: getDifficultyMultiplier(d),
        damage: calculateDamage(1, d),
        health: calculateMobHealth(d),
      })),
    ).toMatchInlineSnapshot(`
      [
        {
          "d": 1,
          "damage": 12,
          "health": 60,
          "multiplier": 1,
        },
        {
          "d": 2,
          "damage": 36,
          "health": 180,
          "multiplier": 3,
        },
        {
          "d": 3,
          "damage": 108,
          "health": 540,
          "multiplier": 9,
        },
        {
          "d": 4,
          "damage": 324,
          "health": 1620,
          "multiplier": 27,
        },
        {
          "d": 5,
          "damage": 972,
          "health": 4860,
          "multiplier": 81,
        },
        {
          "d": 6,
          "damage": 2916,
          "health": 14580,
          "multiplier": 243,
        },
        {
          "d": 7,
          "damage": 8748,
          "health": 43740,
          "multiplier": 729,
        },
      ]
    `);
  });

  it('damage ignores the player level', () => {
    expect(calculateDamage(1, 3)).toBe(calculateDamage(200, 3));
  });

  it('a mob always dies in 5 hits at the same difficulty', () => {
    difficulties.forEach((d) => expect(calculateMobHealth(d) / calculateDamage(1, d)).toBe(5));
  });
});

describe('progression formulas (characterization)', () => {
  it('getExpectedDifficulty unlocks one difficulty every 20 levels, capped at 7', () => {
    const levels = [1, 20, 21, 40, 41, 120, 121, 140, 141, 200];
    expect(Object.fromEntries(levels.map((l) => [l, getExpectedDifficulty(l)]))).toMatchInlineSnapshot(`
      {
        "1": 1,
        "120": 6,
        "121": 7,
        "140": 7,
        "141": 7,
        "20": 1,
        "200": 7,
        "21": 2,
        "40": 2,
        "41": 3,
      }
    `);
  });

  it('without a player level, XP reward and XP to level only depend on difficulty', () => {
    expect([1, 2, 7].map((d) => [calculateXPReward(d), calculateXPToLevel(d)])).toMatchInlineSnapshot(`
      [
        [
          100,
          100,
        ],
        [
          300,
          300,
        ],
        [
          72900,
          72900,
        ],
      ]
    `);
  });

  it('XP reward and XP to level by player level and difficulty played', () => {
    const cases = [
      [1, 1],
      [19, 1],
      [21, 1],
      [21, 2],
      [21, 3],
      [61, 1],
      [61, 4],
      [200, 1],
      [200, 7],
    ];
    expect(
      cases.map(
        ([level, d]) => `level ${level} diff ${d}: +${calculateXPReward(d, level)} / ${calculateXPToLevel(d, level)}`,
      ),
    ).toMatchInlineSnapshot(`
      [
        "level 1 diff 1: +100 / 100",
        "level 19 diff 1: +185 / 185",
        "level 21 diff 1: +59 / 596",
        "level 21 diff 2: +596 / 596",
        "level 21 diff 3: +1790 / 596",
        "level 61 diff 1: +21 / 21270",
        "level 61 diff 4: +21270 / 21270",
        "level 200 diff 1: +68 / 68526276",
        "level 200 diff 7: +68526276 / 68526276",
      ]
    `);
  });
});

describe('getReadingWord (characterization)', () => {
  it('difficulties 1-6 use words of 3 to 8 letters', () => {
    randomSequence(0);
    expect([1, 2, 3, 4, 5, 6].map(getReadingWord)).toEqual([3, 4, 5, 6, 7, 8].map((n) => READING_WORDS[n][0]));
  });

  it('difficulty 7 uses the funny long words', () => {
    randomSequence(0.999999);
    expect(getReadingWord(7)).toBe(FUNNY_LONG_WORDS.at(-1));
  });

  it('an unknown difficulty falls back to difficulty 1', () => {
    randomSequence(0);
    expect(getReadingWord(99)).toBe(READING_WORDS[3][0]);
  });
});

describe('generateMathProblem (characterization)', () => {
  it('difficulty 7 picks a nightmare problem', () => {
    randomSequence(0);
    expect(generateMathProblem(7)).toMatchInlineSnapshot(`
      {
        "answer": "32",
        "isNightmare": true,
        "question": "((25 - 10) × 4 + 18) ÷ 2 - 7 = ?",
        "type": "math",
      }
    `);
  });

  it('difficulty 6 picks an order-of-operations problem', () => {
    randomSequence(0.999999);
    expect(generateMathProblem(6)).toMatchInlineSnapshot(`
      {
        "answer": "7",
        "isPemdas": true,
        "question": "4 × 2 - 1 = ?",
        "type": "math",
      }
    `);
  });

  it('difficulties 1-5 build a problem from the operation and two random operands', () => {
    // Each sequence is: operation index, then the operands.
    const problems = [
      [1, [0, 0.5, 0.5]],
      [2, [0, 0.999999, 0.999999]],
      [3, [0.6, 0.5, 0.3]],
      [4, [0.9, 0.5, 0.2]],
      [5, [0.9, 0.3, 0.5]],
      [99, [0, 0, 0]],
    ].map(([d, seq]) => {
      randomSequence(...seq);
      return `diff ${d}: ${JSON.stringify(generateMathProblem(d))}`;
    });
    expect(problems).toMatchInlineSnapshot(`
      [
        "diff 1: {"type":"math","question":"5 + 5 = ?","answer":"10"}",
        "diff 2: {"type":"math","question":"20 + 20 = ?","answer":"40"}",
        "diff 3: {"type":"math","question":"10 - 4 = ?","answer":"6"}",
        "diff 4: {"type":"math","question":"6 × 3 = ?","answer":"18"}",
        "diff 5: {"type":"math","question":"24 ÷ 4 = ?","answer":"6"}",
        "diff 99: {"type":"math","question":"0 + 0 = ?","answer":"0"}",
      ]
    `);
  });

  it('subtraction: the second operand is at most the first, but can give -1 when the first is 0 (D38)', () => {
    randomSequence(0.6, 0.5, 0.999999);
    expect(Number(generateMathProblem(3).answer)).toBeGreaterThanOrEqual(0);
    randomSequence(0.6, 0, 0);
    expect(generateMathProblem(3)).toEqual({ type: 'math', question: '0 - 1 = ?', answer: '-1' });
  });
});

describe('getWordForDifficulty (characterization)', () => {
  const asItem = (item) => ({ word: item.word.toUpperCase(), displayName: item.displayName, image: item.imagePath });

  it('difficulties 1-5 use their own pool, 6 and 7 reuse pool 5', () => {
    randomSequence(0);
    expect([1, 2, 3, 4, 5, 6, 7].map(getWordForDifficulty)).toEqual(
      [1, 2, 3, 4, 5, 5, 5].map((p) => asItem(WRITING_DIFFICULTY_POOLS[p][0])),
    );
  });

  it('a difficulty without a pool falls back to pool 1', () => {
    randomSequence(0.999999);
    expect(getWordForDifficulty(0)).toEqual(asItem(WRITING_DIFFICULTY_POOLS[1].at(-1)));
  });
});
