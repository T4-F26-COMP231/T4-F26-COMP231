// US42 – As a Regular User, I want to apply one tag to today's outfit on the Home Dashboard so that the daily suggestion matches how I feel today.
//
// Acceptance test (Test 1): Select the "formal" chip on the dashboard.
// Expected outcome: Today's outfit is replaced with an outfit of formal items.
//
// The "formal" chip is the Formal option in the Filter menu on Home, under Formality.
// Uses the app's sample data (no API URL), with a test wardrobe in local storage.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const CATEGORIES = ['top', 'bottom', 'footwear', 'accessory'];

// Three items in every category, one of each formality.
// Only the tee and the sneakers are White.
// White, Navy, Black and Grey all go together, so the colour rule never leaves an item out.
const testWardrobe = [
  [701, 'White tee', 'Top', 'White', 'Casual'],
  [702, 'Navy polo', 'Top', 'Navy', 'BusinessCasual'],
  [703, 'Black dress shirt', 'Top', 'Black', 'Formal'],
  [704, 'Grey joggers', 'Bottom', 'Grey', 'Casual'],
  [705, 'Navy chinos', 'Bottom', 'Navy', 'BusinessCasual'],
  [706, 'Black suit trousers', 'Bottom', 'Black', 'Formal'],
  [707, 'White sneakers', 'Footwear', 'White', 'Casual'],
  [708, 'Navy loafers', 'Footwear', 'Navy', 'BusinessCasual'],
  [709, 'Black oxford shoes', 'Footwear', 'Black', 'Formal'],
  [710, 'Grey cap', 'Accessory', 'Grey', 'Casual'],
  [711, 'Black belt', 'Accessory', 'Black', 'BusinessCasual'],
  [712, 'Navy silk tie', 'Accessory', 'Navy', 'Formal'],
].map(([id, name, category, colour, formality]) => ({
  id,
  name,
  category,
  colour,
  pattern: 'Solid',
  fit: 'Regular',
  formality,
  isWaterproof: false,
  photoUrl: null,
}));

const formalItems = testWardrobe.filter((item) => item.formality === 'Formal');
const whiteItems = testWardrobe.filter((item) => item.colour === 'White');

const filterButton = (page) => page.getByTestId('dashboard-filter-button');
const filterMenu = (page) => page.getByTestId('dashboard-filter-menu');
const itemName = (page, category) => page.getByTestId(`outfit-item-name-${category}`);
const itemDetails = (page, category) => page.getByTestId(`outfit-item-details-${category}`);

// The name of every item in today's outfit, from the top to the accessory.
const outfitNames = (page) => page.getByTestId(/^outfit-item-name-/);

// Opens the Filter menu and presses the option or chip with this test name.
async function chooseFilter(page, testId) {
  await filterButton(page).tap();
  await expect(filterMenu(page)).toBeVisible();
  await page.getByTestId(testId).tap();
  await expect(filterMenu(page)).toBeHidden();
}

// Checks that today's outfit is these test items, and that the other categories are empty.
async function expectOutfit(page, items) {
  for (const category of CATEGORIES) {
    const item = items.find((i) => i.category.toLowerCase() === category);
    if (item) {
      await expect(itemName(page, category), category).toHaveText(item.name);
    } else {
      await expect(itemName(page, category), category).toHaveCount(0);
    }
  }
}

test.describe('US42 - Tag Filter Acceptance Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((wardrobe) => {
      localStorage.setItem('mycombo_wardrobe_items', JSON.stringify(wardrobe));
      localStorage.setItem('mycombo_rested_items', JSON.stringify({}));
    }, testWardrobe);

    await page.goto('/');
    await expect(outfitNames(page)).toHaveCount(4);
    await expect(filterButton(page)).toHaveText('Filter ▾');
  });

  test("choosing the Formal option replaces today's outfit with an outfit of formal items", async ({ page }) => {
    const before = await outfitNames(page).allTextContents();

    await chooseFilter(page, 'dashboard-filter-option-formal');

    await expect(filterButton(page)).toHaveText('Formal ▾');
    await expectOutfit(page, formalItems);
    for (const category of CATEGORIES) {
      await expect(itemDetails(page, category), category).toHaveText(/ - formal$/);
    }
    expect(await outfitNames(page).allTextContents()).not.toEqual(before);
  });

  test('choosing the White chip shows only the White items, and the categories without one stay empty', async ({ page }) => {
    await chooseFilter(page, 'dashboard-existing-tag-white');

    await expect(filterButton(page)).toHaveText('White ▾');
    await expectOutfit(page, whiteItems);

    await filterButton(page).tap();
    await expect(page.getByTestId('dashboard-existing-tag-white')).toHaveText('✓ White');
  });

  test('choosing All after Formal turns the filter off, and the outfit is no longer only formal items', async ({ page }) => {
    await chooseFilter(page, 'dashboard-filter-option-formal');
    await expectOutfit(page, formalItems);

    await chooseFilter(page, 'dashboard-filter-option-all');

    await expect(filterButton(page)).toHaveText('Filter ▾');
    await expect(outfitNames(page)).toHaveCount(4);
    // Every category has one formal item, so a full outfit that is not the formal one has an item that is not formal.
    await expect.poll(() => outfitNames(page).allTextContents()).not.toEqual(formalItems.map((item) => item.name));
  });
});
