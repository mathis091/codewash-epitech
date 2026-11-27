// Characterization tests: they freeze the current behavior of mobDisplayUtils before any refactoring.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { AURA_ADJECTIVES, getRandomAura, generateMobWithAura } from './mobDisplayUtils';

afterEach(() => vi.restoreAllMocks());

// The 8 auras in the order Math.random maps onto them.
const auraAt = (i) => {
  vi.spyOn(Math, 'random').mockReturnValue((i + 0.5) / 8);
  return getRandomAura();
};

describe('getRandomAura (characterization)', () => {
  it('maps Math.random onto 8 auras, in this order', () => {
    expect([0, 1, 2, 3, 4, 5, 6, 7].map(auraAt)).toMatchInlineSnapshot(`
      [
        "rainbow",
        "frost",
        "shadow",
        "lava",
        "gradient",
        "sparkle",
        "plasma",
        "nature",
      ]
    `);
  });

  it('every aura has an adjective', () => {
    [0, 1, 2, 3, 4, 5, 6, 7].map(auraAt).forEach((aura) => expect(AURA_ADJECTIVES[aura]).toBeTruthy());
  });
});

// generateMobWithAura is not used by the game (D17); delete this block with the function.
describe('generateMobWithAura (characterization)', () => {
  it('prefixes the mob name with the adjective of a random aura', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(generateMobWithAura('Zombie', 'zombie.png')).toMatchInlineSnapshot(`
      {
        "aura": "rainbow",
        "displayName": "Prismatic Zombie",
        "mobName": "Zombie",
        "mobSrc": "zombie.png",
      }
    `);
  });
});
