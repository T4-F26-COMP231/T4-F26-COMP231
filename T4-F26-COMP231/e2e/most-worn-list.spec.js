// US61 – As a Wardrobe Optimizer, I want to see my most-worn items so that I know which pieces are wearing out fastest.
//
// Acceptance test (Test 1): Open the Overused tab of the usage report.
// Expected outcome: Items are listed from most to least worn.
//
// The Overused tab is the "Most-worn (Top 10)" option in the filter menu of the usage report (Wardrobe tab, then Usage).
// The API is faked, so the backend does not need to be running.
// Run with: npm run test:e2e:mostworn

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

function wearRow(itemId, name, category, colour, wearCount) {
  return {
    itemId,
    name,
    category,
    colour,
    photoUrl: null,
    wearCount,
    lastWornOn: wearCount > 0 ? '2026-12-01' : null,
  };
}

// GET .../usage/wear-counts: every item, least worn first, the way the API sends it.
// 12 items have been worn and 2 never.
// The Leather belt and the Navy polo are both worn 8 times.
const WEAR_COUNTS = [
  wearRow(613, 'Linen shorts', 'Bottom', 'Beige', 0),
  wearRow(614, 'Velvet blazer', 'Top', 'Black', 0),
  wearRow(612, 'Rain boots', 'Footwear', 'Yellow', 1),
  wearRow(611, 'Wool scarf', 'Accessory', 'Red', 2),
  wearRow(610, 'Striped shirt', 'Top', 'Blue', 3),
  wearRow(609, 'Silver watch', 'Accessory', 'Silver', 4),
  wearRow(608, 'Canvas sneakers', 'Footwear', 'White', 5),
  wearRow(607, 'Black chinos', 'Bottom', 'Black', 7),
  wearRow(605, 'Leather belt', 'Accessory', 'Brown', 8),
  wearRow(606, 'Navy polo', 'Top', 'Navy', 8),
  wearRow(604, 'Grey tee', 'Top', 'Grey', 9),
  wearRow(603, 'Blue jeans', 'Bottom', 'Blue', 11),
  wearRow(602, 'Running shoes', 'Footwear', 'White', 12),
  wearRow(601, 'Black hoodie', 'Top', 'Black', 15),
];

// The 10 most-worn items, most worn first.
// Items worn the same number of times are listed by name.
const TOP_10_IDS = [601, 602, 603, 604, 605, 606, 607, 608, 609, 610];

const rows = (page) => page.locator('[data-testid^="worn-count-row-"]');

async function listedIds(page) {
  return rows(page).evaluateAll((els) =>
    els.map((el) => Number(el.dataset.testid.replace('worn-count-row-', '')))
  );
}

// Opens the usage report with the faked API.
async function openUsageReport(page) {
  // Anything else the app asks the API for gets an empty answer.
  await page.route('**/api/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/users/*/usage/wear-counts', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WEAR_COUNTS) }));

  await page.goto('/');
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  await page.getByTestId('usage-button').tap();
  await expect(page.getByTestId('worn-count-screen')).toBeVisible();
  await expect(rows(page)).toHaveCount(WEAR_COUNTS.length);
}

async function chooseMostWorn(page) {
  await page.getByTestId('usage-filter-button').tap();
  await expect(page.getByTestId('usage-filter-menu')).toBeVisible();
  await page.getByTestId('filter-option-most-worn').tap();
  await expect(page.getByTestId('usage-filter-menu')).toHaveCount(0);
}

test.describe('US61 - Most-Worn Acceptance Tests', () => {
  test.beforeEach(async ({ page }) => {
    await openUsageReport(page);
  });

  test('the Most-worn option lists the items from most to least worn', async ({ page }) => {
    await chooseMostWorn(page);

    await expect.poll(() => listedIds(page)).toEqual(TOP_10_IDS);
  });

  test('the Most-worn option lists only the 10 most-worn items', async ({ page }) => {
    await chooseMostWorn(page);

    await expect(rows(page)).toHaveCount(10);
    // The Wool scarf and the Rain boots have been worn, but less than the 10 listed items.
    await expect(page.getByTestId('worn-count-row-611')).toHaveCount(0);
    await expect(page.getByTestId('worn-count-row-612')).toHaveCount(0);
  });
});
