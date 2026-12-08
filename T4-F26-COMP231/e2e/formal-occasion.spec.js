// US25 – As a Regular User, I want to choose an occasion
// (work, casual, or formal) so that suggested outfits fit the event.
//
// Acceptance test (TSK03): Test 20 generated outfits for
// the formal occasion using a 24-item test wardrobe.
//
// Expected outcome:
//   1. The test wardrobe contains 24 clothing items.
//   2. All clothing items have unique IDs.
//   3. All three formality types are represented.
//   4. The Formal occasion maps to the Formal formality tag.
//   5. Casual and business casual items are excluded.
//   6. Categories without formal items are left empty.
//   7. All 20 generated outfits contain four clothing categories
//      and use only items tagged Formal.

const { test, expect } = require('@playwright/test');

const {
  default: generateOutfit,
  resetOutfitCycle
} = require('../src/GenerateOutfit');

const {
  formalityForOccasion
} = require('../src/constants/occasions');

const EXPECTED_WARDROBE_SIZE = 24;
const EXPECTED_FORMALITY_COUNT = 3;
const TOTAL_OUTFITS = 20;
const SELECTED_OCCASION = 'Formal';

const REQUIRED_CATEGORIES = [
  'Top',
  'Bottom',
  'Footwear',
  'Accessory'
];

const FORMALITIES = [
  'Casual',
  'BusinessCasual',
  'Formal'
];

// Create a controlled test wardrobe containing
// two items of each formality in every category.
function createTestWardrobe() {
  const wardrobe = [];
  let id = 1;

  for (const category of REQUIRED_CATEGORIES) {
    for (const formality of FORMALITIES) {
      for (const colour of ['White', 'Black']) {
        wardrobe.push({
          id: id++,
          userId: 1,
          name: `${formality} ${colour} ${category}`,
          category: category,
          colour: colour,
          formality: formality
        });
      }
    }
  }

  return wardrobe;
}

const testWardrobe = createTestWardrobe();

test.describe('US25 / TSK03 - Formal Occasion Acceptance Tests', () => {

  test.beforeEach(() => {
    resetOutfitCycle();
  });

  test('test wardrobe contains 24 clothing items', () => {
    expect(testWardrobe.length).toBe(EXPECTED_WARDROBE_SIZE);
  });

  test('all clothing items have unique IDs', () => {
    const ids = testWardrobe.map(item => item.id);

    expect(ids.every(id => id != null)).toBe(true);
    expect(new Set(ids).size).toBe(EXPECTED_WARDROBE_SIZE);
  });

  test('test wardrobe contains all three formality types', () => {
    const wardrobeFormalities = new Set(
      testWardrobe.map(item => item.formality)
    );

    expect(wardrobeFormalities.size).toBe(
      EXPECTED_FORMALITY_COUNT
    );

    // Verify that every formality type is represented
    for (const formality of FORMALITIES) {
      expect(wardrobeFormalities.has(formality)).toBe(true);
    }
  });

  test('Formal occasion maps to the Formal formality tag', () => {
    expect(formalityForOccasion(SELECTED_OCCASION))
      .toBe('Formal');
  });

  test('outfit generator excludes casual and business casual items', async () => {
    const outfit = await generateOutfit(
      1,
      null,
      testWardrobe,
      null,
      null,
      SELECTED_OCCASION
    );

    for (const category of REQUIRED_CATEGORIES) {
      const item = outfit[category];

      expect(item).not.toBeNull();
      expect(item.formality).toBe('Formal');
      expect(item.formality).not.toBe('Casual');
      expect(item.formality).not.toBe('BusinessCasual');
    }
  });

  test('category without formal items is left empty', async () => {

    // Remove all formal footwear from the test wardrobe
    const wardrobe = testWardrobe.filter(item =>
      !(item.category === 'Footwear' &&
        item.formality === 'Formal')
    );

    const outfit = await generateOutfit(
      1,
      null,
      wardrobe,
      null,
      null,
      SELECTED_OCCASION
    );

    // The generator must not select casual or
    // business casual footwear as a replacement
    expect(outfit.Footwear).toBeNull();

    expect(outfit.Top?.formality).toBe('Formal');
    expect(outfit.Bottom?.formality).toBe('Formal');
    expect(outfit.Accessory?.formality).toBe('Formal');
  });

  test('20 generated outfits pass formal occasion checks', async () => {
    let passed = 0;
    let failed = 0;
    let currentOutfit = null;

    const results = [];

    for (let i = 0; i < TOTAL_OUTFITS; i++) {
      const outfit = await generateOutfit(
        1,
        null,
        testWardrobe,
        currentOutfit,
        null,
        SELECTED_OCCASION
      );

      // Verify that all required clothing categories are present
      const complete = REQUIRED_CATEGORIES.every(
        category => outfit[category] != null
      );

      // Verify that all selected items are tagged Formal
      const formal = REQUIRED_CATEGORIES.every(
        category => outfit[category]?.formality === 'Formal'
      );

      const result = complete && formal;

      if (result) {
        passed++;
      } else {
        failed++;
      }

      // Record the result of each generated outfit
      results.push({
        Outfit: i + 1,
        Occasion: SELECTED_OCCASION,
        Top: outfit.Top?.formality ?? 'Missing',
        Bottom: outfit.Bottom?.formality ?? 'Missing',
        Footwear: outfit.Footwear?.formality ?? 'Missing',
        Accessory: outfit.Accessory?.formality ?? 'Missing',
        Complete: complete,
        Formal: formal,
        Result: result ? 'PASS' : 'FAIL'
      });

      // Pass the current outfit to maintain the rotation logic
      currentOutfit = outfit;
    }

    // Display individual outfit results
    console.table(results);

    // Display the overall test summary
    console.log('\nUS25 - Formal Occasion Test Summary');
    console.log('Selected occasion:', SELECTED_OCCASION);
    console.log('Total outfits:', TOTAL_OUTFITS);
    console.log('Passed:', passed);
    console.log('Failed:', failed);
    console.log(
      'Success rate:',
      (passed / TOTAL_OUTFITS) * 100 + '%'
    );

    // All 20 outfits must pass
    expect(passed).toBe(TOTAL_OUTFITS);
    expect(failed).toBe(0);
  });
});