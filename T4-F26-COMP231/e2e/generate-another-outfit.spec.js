// US27 – As a Regular User, I want to generate another outfit.
//
// US27 TSK03 (#59): automated acceptance test for generating another outfit.
//
// Acceptance test (Test 1): Tap the regenerate button on a suggested outfit.
// Expected outcome: A fresh alternative combination is displayed.
//
// The regenerate button is "Regenerate Suggestion" on the New Outfit screen (Outfits tab → New Outfit).
// #57 was closed with this button. #58 (exclude outfits already shown in the session) is not
// merged yet: these tests check what the screen does now, and the last one should still hold
// once #58 is in.
//
// Uses the app's sample-data mode (no API URL), with a test wardrobe in local storage.
// Run with: npm run test:e2e

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const CATEGORIES = ['top', 'bottom', 'footwear', 'accessory'];

// Three items in every category. All are black, casual and not waterproof, so the colour,
// occasion and weather rules never leave one out.
const testWardrobe = [
  [401, 'Black tee', 'Top'],
  [402, 'Black shirt', 'Top'],
  [403, 'Black hoodie', 'Top'],
  [404, 'Black jeans', 'Bottom'],
  [405, 'Black chinos', 'Bottom'],
  [406, 'Black joggers', 'Bottom'],
  [407, 'Black sneakers', 'Footwear'],
  [408, 'Black boots', 'Footwear'],
  [409, 'Black loafers', 'Footwear'],
  [410, 'Black watch', 'Accessory'],
  [411, 'Black belt', 'Accessory'],
  [412, 'Black cap', 'Accessory'],
].map(([id, name, category]) => ({
  id,
  name,
  category,
  colour: 'Black',
  pattern: 'Solid',
  fit: 'Regular',
  formality: 'Casual',
  isWaterproof: false,
  photoUrl: null,
}));

const namesIn = (category) =>
  testWardrobe.filter((item) => item.category.toLowerCase() === category).map((item) => item.name);

const itemName = (page, category) => page.getByTestId(`outfit-item-name-${category}`);
const regenerateButton = (page) => page.getByText('Regenerate Suggestion', { exact: true });

test.beforeEach(async ({ page }) => {
  await page.addInitScript((wardrobe) => {
    localStorage.setItem('mycombo_wardrobe_items', JSON.stringify(wardrobe));
    localStorage.setItem('mycombo_rested_items', JSON.stringify({}));
  }, testWardrobe);

  await page.goto('/');
  await page.getByRole('tab', { name: 'Outfits' }).tap();
  await page.getByText('New Outfit', { exact: true }).tap();
  await expect(page.getByTestId('new-outfit-screen')).toBeVisible();
});

// The suggested outfit, as "top | bottom | footwear | accessory". Every category has an item
// from the test wardrobe.
async function currentOutfit(page) {
  const names = [];
  for (const category of CATEGORIES) {
    const name = (await itemName(page, category).textContent()).trim();
    expect(namesIn(category), category).toContain(name);
    names.push(name);
  }
  return names.join(' | ');
}

// Taps Regenerate Suggestion and returns the outfit shown once it has changed.
async function regenerate(page, previous) {
  await regenerateButton(page).tap();
  await expect.poll(() => currentOutfit(page)).not.toBe(previous);
  return currentOutfit(page);
}

test('the New Outfit screen suggests a complete outfit and has a Regenerate Suggestion button', async ({ page }) => {
  await currentOutfit(page);
  await expect(regenerateButton(page)).toBeVisible();
});

test('tapping Regenerate Suggestion displays a different outfit', async ({ page }) => {
  const first = await currentOutfit(page);

  const second = await regenerate(page, first);

  expect(second).not.toBe(first);
});

test('every tap gives a fresh outfit, different from the one before it', async ({ page }) => {
  let previous = await currentOutfit(page);

  for (let n = 0; n < 5; n += 1) {
    previous = await regenerate(page, previous);
  }
});

test('with three items in every category, the first three outfits are all different', async ({ page }) => {
  const shown = [await currentOutfit(page)];
  shown.push(await regenerate(page, shown[0]));
  shown.push(await regenerate(page, shown[1]));

  expect(new Set(shown).size).toBe(3);
});
