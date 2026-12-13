// US21 – As a Regular User, I want to generate a complete outfit (top, bottom, and footwear)
// from my wardrobe so that I do not have to put one together myself.
//
// US21 TSK04: Write unit tests for the outfit rules.
//
// Acceptance test (Test 1): With at least one top, bottom, and pair of footwear in the
// wardrobe, select Generate. Expected outcome: An outfit with one top, one bottom, and one
// pair of footwear is shown within 10 seconds.

const { test, expect } = require('@playwright/test');

const { default: generateOutfit, resetOutfitCycle } = require('../src/GenerateOutfit');
const { restItem, endRest } = require('../src/api/rest');

const CORE_CATEGORIES = ['Top', 'Bottom', 'Footwear'];

function buildWardrobe(includeAccessory = true) {
  const items = [
    { id: 1, name: 'White Shirt', category: 'Top', colour: 'White', formality: 'Casual', isWaterproof: false },
    { id: 2, name: 'Grey Tee', category: 'Top', colour: 'Grey', formality: 'Casual', isWaterproof: true },
    { id: 3, name: 'Black Jeans', category: 'Bottom', colour: 'Black', formality: 'Casual', isWaterproof: false },
    { id: 4, name: 'Navy Chinos', category: 'Bottom', colour: 'Navy', formality: 'Casual', isWaterproof: true },
    { id: 5, name: 'White Sneakers', category: 'Footwear', colour: 'White', formality: 'Casual', isWaterproof: false },
    { id: 6, name: 'Rain Boots', category: 'Footwear', colour: 'Black', formality: 'Casual', isWaterproof: true },
  ];
  if (includeAccessory) {
    items.push(
      { id: 7, name: 'Brown Belt', category: 'Accessory', colour: 'Brown', formality: 'Casual', isWaterproof: false },
      { id: 8, name: 'Waterproof Watch', category: 'Accessory', colour: 'Silver', formality: 'Casual', isWaterproof: true }
    );
  }
  return items;
}

test.describe('US21 / TSK04 - Outfit Rules Unit Tests', () => {
  test.beforeEach(() => {
    resetOutfitCycle();
  });

  test('generates a complete outfit with top, bottom, and footwear within 10 seconds', () => {
    const wardrobe = buildWardrobe(false);
    const start = Date.now();
    const outfit = generateOutfit(1, null, wardrobe);
    const elapsedMs = Date.now() - start;

    for (const category of CORE_CATEGORIES) {
      expect(outfit[category], category).toBeTruthy();
      expect(outfit[category].category).toBe(category);
    }
    expect(outfit.Accessory).toBeNull();
    expect(elapsedMs).toBeLessThan(10_000);
  });

  test('includes an accessory when the wardrobe contains one', () => {
    const outfit = generateOutfit(1, null, buildWardrobe(true));

    for (const category of [...CORE_CATEGORIES, 'Accessory']) {
      expect(outfit[category], category).toBeTruthy();
    }
  });

  test('matches item categories case-insensitively', () => {
    const wardrobe = [
      { id: 10, name: 'Tee', category: 'top', colour: 'White' },
      { id: 11, name: 'Jeans', category: 'BOTTOM', colour: 'Black' },
      { id: 12, name: 'Sneakers', category: 'Footwear', colour: 'White' },
      { id: 13, name: 'Cap', category: 'accessory', colour: 'Black' },
    ];

    const outfit = generateOutfit(1, null, wardrobe);

    expect(outfit.Top.id).toBe(10);
    expect(outfit.Bottom.id).toBe(11);
    expect(outfit.Footwear.id).toBe(12);
    expect(outfit.Accessory.id).toBe(13);
  });

  test('leaves missing categories null while keeping available categories populated', () => {
    const withoutBottom = buildWardrobe(true).filter((item) => item.category !== 'Bottom');
    const outfit = generateOutfit(1, null, withoutBottom);

    expect(outfit.Top).toBeTruthy();
    expect(outfit.Bottom).toBeNull();
    expect(outfit.Footwear).toBeTruthy();
    expect(outfit.Accessory).toBeTruthy();
  });

  test('falls back to default wardrobe items when wardrobe override is null or empty', () => {
    for (const override of [null, []]) {
      resetOutfitCycle();
      const outfit = generateOutfit(1, null, override);
      for (const category of CORE_CATEGORIES) {
        expect(outfit[category], `${JSON.stringify(override)} -> ${category}`).toBeTruthy();
      }
    }
  });

  test('excludes already-shown session outfits and avoids repeating currentOutfit on wrap', () => {
    const wardrobe = [
      { id: 21, name: 'Top A', category: 'Top', colour: 'White' },
      { id: 22, name: 'Top B', category: 'Top', colour: 'Black' },
      { id: 23, name: 'Bottom Only', category: 'Bottom', colour: 'Black' },
      { id: 24, name: 'Shoes A', category: 'Footwear', colour: 'White' },
      { id: 25, name: 'Shoes B', category: 'Footwear', colour: 'Black' },
    ];

    const keyOf = (o) => `${o.Top.id}|${o.Bottom.id}|${o.Footwear.id}`;
    const first = generateOutfit(1, null, wardrobe, null);
    const second = generateOutfit(1, null, wardrobe, first);
    const third = generateOutfit(1, null, wardrobe, second);
    const fourth = generateOutfit(1, null, wardrobe, third);
    const fifth = generateOutfit(1, null, wardrobe, fourth);

    // Two distinct tops and footwear items are shown before pairing remaining combinations.
    expect(second.Top.id).not.toBe(first.Top.id);
    expect(second.Footwear.id).not.toBe(first.Footwear.id);

    // Single-item category stays populated cleanly on every generation.
    for (const outfit of [first, second, third, fourth, fifth]) {
      expect(outfit.Bottom.id).toBe(23);
    }

    // All 4 combinations (2 x 1 x 2) are unique before wrapping, and wrapping excludes currentOutfit.
    expect(new Set([first, second, third, fourth].map(keyOf)).size).toBe(4);
    expect(keyOf(fifth)).not.toBe(keyOf(fourth));
  });

  test('prefers compatible colours and falls back instead of dropping a category when incompatible', () => {
    // Green + Purple is incompatible; Green + Black is compatible.
    const wardrobeWithChoice = [
      { id: 31, name: 'Green Shirt', category: 'Top', colour: 'Green' },
      { id: 32, name: 'Purple Pants', category: 'Bottom', colour: 'Purple' },
      { id: 33, name: 'Black Pants', category: 'Bottom', colour: 'Black' },
      { id: 34, name: 'White Shoes', category: 'Footwear', colour: 'White' },
    ];
    const compatible = generateOutfit(1, null, wardrobeWithChoice);
    expect(compatible.Bottom.id).toBe(33);

    // When only an incompatible bottom exists, the generator still builds a complete outfit.
    resetOutfitCycle();
    const wardrobeNoCompatibleBottom = wardrobeWithChoice.filter((item) => item.id !== 33);
    const fallback = generateOutfit(1, null, wardrobeNoCompatibleBottom);
    expect(fallback.Bottom.id).toBe(32);
  });

  test('enforces waterproof items for wet weather and allows all items on dry weather', () => {
    const wardrobe = buildWardrobe(true);

    for (const weather of ['Moderate rain', 'Heavy snow', 'Light drizzle', 'Sleet']) {
      resetOutfitCycle();
      const outfit = generateOutfit(1, null, wardrobe, null, weather);
      for (const category of [...CORE_CATEGORIES, 'Accessory']) {
        expect(outfit[category].isWaterproof, `${weather} -> ${category}`).toBe(true);
      }
    }

    resetOutfitCycle();
    const dryOutfit = generateOutfit(1, null, wardrobe, null, 'Sunny');
    expect(dryOutfit.Top.id).toBe(1);
    expect(dryOutfit.Top.isWaterproof).toBe(false);
  });

  test('filters items by occasion formality when provided', () => {
    const wardrobe = [
      { id: 41, name: 'Casual Top', category: 'Top', colour: 'White', formality: 'Casual' },
      { id: 42, name: 'Work Top', category: 'Top', colour: 'White', formality: 'BusinessCasual' },
      { id: 43, name: 'Formal Top', category: 'Top', colour: 'White', formality: 'Formal' },
      { id: 44, name: 'Formal Bottom', category: 'Bottom', colour: 'Black', formality: 'Formal' },
      { id: 45, name: 'Formal Shoes', category: 'Footwear', colour: 'Black', formality: 'Formal' },
    ];

    const formalOutfit = generateOutfit(1, null, wardrobe, null, null, 'Formal');
    expect(formalOutfit.Top.id).toBe(43);
    expect(formalOutfit.Bottom.id).toBe(44);
    expect(formalOutfit.Footwear.id).toBe(45);
  });

  test('excludes resting items from generated outfits until rest ends', () => {
    const wardrobe = [
      { id: 501, name: 'Resting Tee', category: 'Top', colour: 'White' },
      { id: 502, name: 'Active Shirt', category: 'Top', colour: 'Navy' },
      { id: 503, name: 'Dark Jeans', category: 'Bottom', colour: 'Black' },
      { id: 504, name: 'Loafers', category: 'Footwear', colour: 'Black' },
    ];

    restItem(501);
    try {
      const first = generateOutfit(1, null, wardrobe);
      const second = generateOutfit(1, null, wardrobe, first);
      expect(first.Top.id).toBe(502);
      expect(second.Top.id).toBe(502);
    } finally {
      endRest(501);
    }

    resetOutfitCycle();
    const afterRest = generateOutfit(1, null, wardrobe);
    expect(afterRest.Top.id).toBe(501);
  });
});
