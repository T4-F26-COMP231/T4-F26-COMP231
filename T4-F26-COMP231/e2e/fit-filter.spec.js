// US67 – As a Wardrobe Optimizer, I want to filter my items by fit so that I can compare items that fit the same way.
//
// Acceptance test (Test 1): Apply the "Slim" fit filter.
// Expected outcome: Only slim-fit items are shown.
//
// The fit chips (All, Slim, Regular and Loose) are on the Wardrobe tab, under the category cards.
// Uses the app's sample data (no API URL), with a test wardrobe in local storage.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

// Seven items with all three fits.
// The slim ones are a top and a bottom.
const testWardrobe = [
  [501, 'Fitted oxford shirt', 'Top', 'Slim'],
  [502, 'Skinny jeans', 'Bottom', 'Slim'],
  [503, 'Crew-neck tee', 'Top', 'Regular'],
  [504, 'Canvas sneakers', 'Footwear', 'Regular'],
  [505, 'Leather belt', 'Accessory', 'Regular'],
  [506, 'Oversized hoodie', 'Top', 'Loose'],
  [507, 'Wide-leg trousers', 'Bottom', 'Loose'],
].map(([id, name, category, fit]) => ({
  id,
  name,
  category,
  colour: 'Black',
  pattern: 'Solid',
  fit,
  formality: 'Casual',
  isWaterproof: false,
  photoUrl: null,
}));

const isSlim = (item) => item.fit === 'Slim';
const everyItem = () => true;

const fitChip = (page, fit) => page.getByTestId(`fit-filter-${fit}`);
const categoryCard = (page, category) => page.getByTestId(`category-filter-${category}`);
const itemCard = (page, id) => page.getByTestId(`wardrobe-item-${id}`);

// Checks that the list shows the test items that pass isShown, and no others.
async function expectShownItems(page, isShown) {
  for (const item of testWardrobe) {
    if (isShown(item)) {
      await expect(itemCard(page, item.id), item.name).toBeVisible();
    } else {
      await expect(itemCard(page, item.id), item.name).toBeHidden();
    }
  }
}

// Checks the number on each category card.
async function expectCategoryCounts(page, { tops, bottoms, footwear, accessories }) {
  await expect(categoryCard(page, 'top')).toHaveAccessibleName(`Tops: ${tops} items`);
  await expect(categoryCard(page, 'bottom')).toHaveAccessibleName(`Bottoms: ${bottoms} items`);
  await expect(categoryCard(page, 'footwear')).toHaveAccessibleName(`Footwear: ${footwear} items`);
  await expect(categoryCard(page, 'accessory')).toHaveAccessibleName(`Accessories: ${accessories} items`);
}

test.describe('US67 - Fit Filter Acceptance Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((wardrobe) => {
      localStorage.setItem('mycombo_wardrobe_items', JSON.stringify(wardrobe));
      localStorage.setItem('mycombo_rested_items', JSON.stringify({}));
    }, testWardrobe);

    await page.goto('/');
    await page.getByRole('tab', { name: 'Wardrobe' }).tap();
    await expectShownItems(page, everyItem);
  });

  test('applying the Slim fit filter shows only the slim-fit items', async ({ page }) => {
    await fitChip(page, 'slim').tap();

    await expect(fitChip(page, 'slim')).toBeChecked();
    await expectShownItems(page, isSlim);
  });

  test('All is selected at the start, and choosing it after Slim brings every item back', async ({ page }) => {
    await expect(fitChip(page, 'all')).toBeChecked();

    await fitChip(page, 'slim').tap();
    await expectShownItems(page, isSlim);

    await fitChip(page, 'all').tap();

    await expect(fitChip(page, 'all')).toBeChecked();
    await expect(fitChip(page, 'slim')).not.toBeChecked();
    await expectShownItems(page, everyItem);
  });

  test('with Slim chosen, the category cards count only slim items, and choosing a card narrows the list further', async ({ page }) => {
    await expectCategoryCounts(page, { tops: 3, bottoms: 2, footwear: 1, accessories: 1 });

    await fitChip(page, 'slim').tap();
    await expectCategoryCounts(page, { tops: 1, bottoms: 1, footwear: 0, accessories: 0 });

    await categoryCard(page, 'bottom').tap();
    await expectShownItems(page, (item) => isSlim(item) && item.category === 'Bottom');
  });
});
