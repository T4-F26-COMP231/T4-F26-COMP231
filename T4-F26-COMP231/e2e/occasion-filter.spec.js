// US25 – As a Regular User, I want to choose an occasion (work, casual, or formal) so that suggested outfits fit the event.
//
// Acceptance test (Test 1): Select "Formal" and generate.
// Expected outcome: Every suggested outfit uses only items tagged formal.
//
// These tests call the outfit generator directly with a test wardrobe, because the occasion screen is not built yet.

const { test, expect } = require('@playwright/test');

const { default: generateOutfit, resetOutfitCycle } = require('../src/GenerateOutfit');
const { OCCASIONS, formalityForOccasion } = require('../src/constants/occasions');

const CATEGORIES = ['Top', 'Bottom', 'Footwear', 'Accessory'];

// Two items of each formality in every category, in White and Navy, which go together.
function testWardrobe() {
  let id = 1;
  return CATEGORIES.flatMap((category) =>
    ['Casual', 'BusinessCasual', 'Formal'].flatMap((formality) =>
      ['White', 'Navy'].map((colour) => ({
        id: id++,
        name: `${formality} ${colour} ${category}`,
        category,
        colour,
        formality,
      }))));
}

// Generates outfits one after another, the way the dashboard's Replace Suggestion does.
function generateOutfits(count, wardrobe, { occasion = null, weather = null } = {}) {
  const outfits = [];
  let current = null;
  for (let n = 0; n < count; n += 1) {
    current = generateOutfit(1, null, wardrobe, current, weather, occasion);
    outfits.push(current);
  }
  return outfits;
}

// The items an outfit has, leaving out the categories that are empty.
const itemsOf = (outfit) => CATEGORIES.map((category) => outfit[category]).filter(Boolean);

// Every outfit is complete, accessory included, and every item in it has the given formality.
function expectCompleteOutfitsOf(outfits, formality) {
  for (const outfit of outfits) {
    for (const category of CATEGORIES) {
      expect(outfit[category], category).toBeTruthy();
    }
    for (const item of itemsOf(outfit)) {
      expect(item.formality, item.name).toBe(formality);
    }
  }
}

test.beforeEach(() => {
  resetOutfitCycle();
});

test('choosing Formal gives outfits made only of formal items', () => {
  expectCompleteOutfitsOf(generateOutfits(10, testWardrobe(), { occasion: 'Formal' }), 'Formal');
});

test('choosing Work gives outfits made only of business casual items', () => {
  expectCompleteOutfitsOf(generateOutfits(10, testWardrobe(), { occasion: 'Work' }), 'BusinessCasual');
});

test('choosing Casual gives outfits made only of casual items', () => {
  expectCompleteOutfitsOf(generateOutfits(10, testWardrobe(), { occasion: 'Casual' }), 'Casual');
});

test('a category with no item of that formality is left empty', () => {
  const wardrobe = testWardrobe().filter((item) => !(item.category === 'Footwear' && item.formality === 'Formal'));

  for (const outfit of generateOutfits(5, wardrobe, { occasion: 'Formal' })) {
    expect(outfit.Footwear).toBeNull();
    expect(outfit.Top.formality).toBe('Formal');
    expect(outfit.Bottom.formality).toBe('Formal');
  }
});

test('items with no formality tag are left out when an occasion is chosen', () => {
  const wardrobe = [
    { id: 1, name: 'Untagged tee', category: 'Top', colour: 'White' },
    { id: 2, name: 'Casual tee', category: 'Top', colour: 'Navy', formality: 'Casual' },
    { id: 3, name: 'Casual jeans', category: 'Bottom', colour: 'Navy', formality: 'Casual' },
    { id: 4, name: 'Casual sneakers', category: 'Footwear', colour: 'White', formality: 'Casual' },
  ];

  // Without the filter, the generator would take turns between the two tops.
  for (const outfit of generateOutfits(5, wardrobe, { occasion: 'Casual' })) {
    expect(outfit.Top.name).toBe('Casual tee');
  }
});

test("a formality written as the app's label still matches", () => {
  const wardrobe = [
    { id: 1, name: 'Oxford shirt', category: 'Top', colour: 'White', formality: 'Business casual' },
    { id: 2, name: 'Chinos', category: 'Bottom', colour: 'Navy', formality: 'Business casual' },
    { id: 3, name: 'Loafers', category: 'Footwear', colour: 'Navy', formality: 'Business casual' },
  ];

  const [outfit] = generateOutfits(1, wardrobe, { occasion: 'Work' });

  expect(itemsOf(outfit).map((item) => item.name)).toEqual(['Oxford shirt', 'Chinos', 'Loafers']);
});

test('without an occasion, or with one that is not on the list, nothing is filtered', () => {
  const wardrobe = [
    { id: 1, name: 'Casual tee', category: 'Top', colour: 'White', formality: 'Casual' },
    { id: 2, name: 'Formal trousers', category: 'Bottom', colour: 'Navy', formality: 'Formal' },
    { id: 3, name: 'Business shoes', category: 'Footwear', colour: 'Navy', formality: 'BusinessCasual' },
  ];

  for (const occasion of [null, 'Party']) {
    resetOutfitCycle();
    const [outfit] = generateOutfits(1, wardrobe, { occasion });
    expect(itemsOf(outfit).map((item) => item.name), String(occasion)).toEqual(['Casual tee', 'Formal trousers', 'Business shoes']);
  }
});

test('the occasion and the rain rule apply together', () => {
  // Only the Navy items are waterproof.
  const wardrobe = testWardrobe().map((item) => ({ ...item, isWaterproof: item.colour === 'Navy' }));

  for (const outfit of generateOutfits(5, wardrobe, { occasion: 'Formal', weather: 'Light rain' })) {
    expect(itemsOf(outfit)).toHaveLength(4);
    for (const item of itemsOf(outfit)) {
      expect(item.formality, item.name).toBe('Formal');
      expect(item.isWaterproof, item.name).toBe(true);
    }
  }
});

test('the occasions are Work, Casual and Formal, each with its formality', () => {
  expect(OCCASIONS.map((occasion) => occasion.value)).toEqual(['Work', 'Casual', 'Formal']);
  expect(formalityForOccasion('Work')).toBe('BusinessCasual');
  expect(formalityForOccasion('Casual')).toBe('Casual');
  expect(formalityForOccasion('Formal')).toBe('Formal');

  // The name can be in any letter case. A name that is not on the list gives nothing.
  expect(formalityForOccasion('formal')).toBe('Formal');
  expect(formalityForOccasion('Party')).toBeNull();
  expect(formalityForOccasion(null)).toBeNull();
});
