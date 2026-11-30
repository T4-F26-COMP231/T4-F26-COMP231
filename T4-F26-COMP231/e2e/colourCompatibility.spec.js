// US22 – As a Regular User, I want generated outfits to combine
// only matching colours so that I look put together.
//
// Acceptance test (TSK02): Test 20 generated outfits against
// the colour compatibility checklist using a 30-item test wardrobe.
//
// Expected outcome:
//   1. The test wardrobe contains 30 clothing items.
//   2. All 19 supported colours are represented.
//   3. All clothing items have unique IDs.
//   4. Compatible colour combinations are accepted.
//   5. Incompatible colour combinations are rejected.
//   6. The outfit generator excludes incompatible clothing items.
//   7. All 20 generated outfits contain four clothing categories
//      and pass the colour compatibility checks.

const { test, expect } = require('@playwright/test');

const {
  default: generateOutfit,
  resetOutfitCycle
} = require('../src/GenerateOutfit');

const sampleItems = require('../src/api/sampleItems').default;

const { COLOURS } = require('../src/constants/colours');

const {
  areColoursCompatible,
  isOutfitColourCompatible
} = require('../src/utils/colourCompatibility');

const EXPECTED_WARDROBE_SIZE = 30;
const EXPECTED_COLOUR_COUNT = 19;
const TOTAL_OUTFITS = 20;

const REQUIRED_CATEGORIES = [
  'Top',
  'Bottom',
  'Footwear',
  'Accessory'
];

test.describe('US22 / TSK02 - Colour Compatibility Acceptance Tests', () => {
  test.beforeEach(() => {
    resetOutfitCycle();
  });

  test('test wardrobe contains 30 clothing items', () => {
    expect(sampleItems.length).toBe(EXPECTED_WARDROBE_SIZE);
  });

  test('test wardrobe contains all 19 supported colours', () => {
    const wardrobeColours = new Set(
      sampleItems.map(item => item.colour)
    );

    expect(wardrobeColours.size).toBe(EXPECTED_COLOUR_COUNT);

    // Verify that every supported colour is represented
    for (const colour of COLOURS) {
      expect(wardrobeColours.has(colour)).toBe(true);
    }
  });

  test('all clothing items have unique IDs', () => {
    const ids = sampleItems.map(item => item.id);

    expect(ids.every(id => id != null)).toBe(true);
    expect(new Set(ids).size).toBe(EXPECTED_WARDROBE_SIZE);
  });

  test('compatible colour combinations are accepted', () => {
    expect(areColoursCompatible('White', 'Blue')).toBe(true);
    expect(areColoursCompatible('Black', 'Red')).toBe(true);
    expect(areColoursCompatible('Brown', 'Burgundy')).toBe(true);
    expect(areColoursCompatible('Olive', 'Purple')).toBe(true);
    expect(areColoursCompatible('Light Blue', 'Red')).toBe(true);
  });

  test('incompatible colour combinations are rejected', () => {
    expect(areColoursCompatible('Green', 'Purple')).toBe(false);
    expect(areColoursCompatible('Green', 'Yellow')).toBe(false);
    expect(areColoursCompatible('Yellow', 'Orange')).toBe(false);
    expect(areColoursCompatible('Blue', 'Red')).toBe(false);
    expect(areColoursCompatible('Olive', 'Multicolour')).toBe(false);
    expect(areColoursCompatible('Pink', 'Orange')).toBe(false);
  });

  test('outfit generator excludes incompatible clothing items', async () => {
    const wardrobe = [
      { id: 101, category: 'Top', colour: 'Green' },
      { id: 102, category: 'Bottom', colour: 'Purple' },
      { id: 103, category: 'Bottom', colour: 'Black' },
      { id: 104, category: 'Footwear', colour: 'White' },
      { id: 105, category: 'Accessory', colour: 'Beige' }
    ];

    const outfit = await generateOutfit(1, null, wardrobe);

    // Green and purple are incompatible.
    // The generator should select the black bottom instead.
    expect(outfit.Top?.colour).toBe('Green');
    expect(outfit.Bottom?.colour).toBe('Black');

    await expect(isOutfitColourCompatible(outfit)).toBe(true);
  });

  test('20 generated outfits pass colour compatibility checks', async () => {
    let passed = 0;
    let failed = 0;
    let currentOutfit = null;

    const results = [];

    for (let i = 0; i < TOTAL_OUTFITS; i++) {
      const outfit = await generateOutfit(
        1,
        null,
        sampleItems,
        currentOutfit
      );

      // Verify that all required clothing categories are present
      const complete = REQUIRED_CATEGORIES.every(
        category => outfit[category] != null
      );

      // Verify that all selected colours are compatible
      const compatible = isOutfitColourCompatible(outfit);

      const result = complete && compatible;

      if (result) {
        passed++;
      } else {
        failed++;
      }

      // Record the result of each generated outfit
      results.push({
        Outfit: i + 1,
        Top: outfit.Top?.colour ?? 'Missing',
        Bottom: outfit.Bottom?.colour ?? 'Missing',
        Footwear: outfit.Footwear?.colour ?? 'Missing',
        Accessory: outfit.Accessory?.colour ?? 'Missing',
        Complete: complete,
        Compatible: compatible,
        Result: result ? 'PASS' : 'FAIL'
      });

      // Pass the current outfit to maintain the rotation logic
      currentOutfit = outfit;
    }

    // Display individual outfit results
    console.table(results);

    // Display the overall test summary
    console.log('\nUS22 - Colour Compatibility Test Summary');
    console.log('Total outfits:', TOTAL_OUTFITS);
    console.log('Passed:', passed);
    console.log('Failed:', failed);
    console.log('Success rate:', (passed / TOTAL_OUTFITS) * 100 + '%');

    // All 20 outfits must pass
    expect(passed).toBe(TOTAL_OUTFITS);
    expect(failed).toBe(0);
  });
});