// US52 – As a Wardrobe Optimizer, I want to see which items I have not worn in the last 30 days
// so that I can find underused clothing.
//
// US52 TSK03: automated acceptance test for the not-worn list (#100 query, #101 list).
//
// Acceptance test (Test 1): Open the usage report with two items not worn in 30 days.
// Expected outcome: Exactly those two items are listed as underused.
//
// The usage report is the Usage button on the Wardrobe tab. Its filter menu has a
// "Not worn in 30 days or more" option, which loads GET /api/users/{userId}/usage/not-worn.
// Which items that endpoint returns (30 vs 31 days, never-worn items, the order) is tested
// in the API's NotWornApiTests. This test checks the screen asks for them and lists them.
//
// The API is mocked, so the backend does not need to be running.
// Run with: npm run test:e2e:notworn

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

/** "YYYY-MM-DD" for the given number of days before today, the format the API uses. */
function daysAgo(days) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function item(itemId, name, category, colour, wearCount, lastWornDaysAgo, addedDaysAgo) {
  return {
    itemId,
    name,
    category,
    colour,
    photoUrl: null,
    wearCount,
    lastWornOn: lastWornDaysAgo === null ? null : daysAgo(lastWornDaysAgo),
    addedOn: daysAgo(addedDaysAgo),
    daysNotWorn: lastWornDaysAgo ?? addedDaysAgo,
  };
}

// The wardrobe: two items not worn in 30 days, and two that do not count as underused.
const stripedTee = item(401, 'Striped tee', 'Top', 'Navy', 2, 42, 90); // last worn 42 days ago
const tanBelt = item(402, 'Tan belt', 'Accessory', 'Tan', 0, null, 60); // never worn, added 60 days ago
const navyChinos = item(403, 'Navy chinos', 'Bottom', 'Navy', 1, 3, 90); // worn 3 days ago
const greySweater = item(404, 'Grey sweater', 'Top', 'Grey', 0, null, 10); // never worn, but added 10 days ago

// GET .../usage/wear-counts: every item, least worn first (US53).
const WEAR_COUNTS = [greySweater, tanBelt, navyChinos, stripedTee].map(
  ({ addedOn, daysNotWorn, ...row }) => row
);

// GET .../usage/not-worn: only the items not worn in 30 days, worn ones first, then never worn.
const NOT_WORN = [stripedTee, tanBelt];

const rows = (page) => page.locator('[data-testid^="worn-count-row-"]');

async function listedIds(page) {
  return rows(page).evaluateAll((els) =>
    els.map((el) => Number(el.dataset.testid.replace('worn-count-row-', '')))
  );
}

// Opens the usage report (Wardrobe tab → Usage) with the mocked API.
async function openUsageReport(page, requested) {
  // Anything else the app asks the API for (wardrobe, weather, outfits) gets an empty answer.
  await page.route('**/api/**', (route) =>
    route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/api/users/*/usage/wear-counts', (route) => {
    requested.push('wear-counts');
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(WEAR_COUNTS) });
  });
  await page.route('**/api/users/*/usage/not-worn**', (route) => {
    requested.push('not-worn');
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(NOT_WORN) });
  });

  await page.goto('/');
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  await page.getByTestId('usage-button').tap();
  await expect(page.getByTestId('worn-count-screen')).toBeVisible();
  await expect(rows(page)).toHaveCount(4);
}

async function chooseFilter(page, key) {
  await page.getByTestId('usage-filter-button').tap();
  await expect(page.getByTestId('usage-filter-menu')).toBeVisible();
  await page.getByTestId(`filter-option-${key}`).tap();
  await expect(page.getByTestId('usage-filter-menu')).toHaveCount(0);
}

test.describe('US52 - Not Worn Acceptance Tests', () => {
  test('with two items not worn in 30 days, exactly those two are listed as underused', async ({ page }) => {
    const requested = [];
    await openUsageReport(page, requested);

    await chooseFilter(page, '30-days');

    await expect(rows(page)).toHaveCount(2);
    expect(await listedIds(page)).toEqual([stripedTee.itemId, tanBelt.itemId]);
    await expect(page.getByTestId(`worn-count-row-${stripedTee.itemId}`)).toContainText('Striped tee');
    await expect(page.getByTestId(`worn-count-row-${tanBelt.itemId}`)).toContainText('Tan belt');

    // The recently worn and recently added items are not listed.
    await expect(page.getByTestId(`worn-count-row-${navyChinos.itemId}`)).toHaveCount(0);
    await expect(page.getByTestId(`worn-count-row-${greySweater.itemId}`)).toHaveCount(0);
    expect(requested).toContain('not-worn');
  });

  test('each underused item shows its wear count and when it was last worn', async ({ page }) => {
    await openUsageReport(page, []);

    await chooseFilter(page, '30-days');

    const tee = page.getByTestId(`worn-count-row-${stripedTee.itemId}`);
    await expect(tee).toContainText('Top · Navy');
    await expect(page.getByTestId(`worn-count-${stripedTee.itemId}`)).toHaveText('2');
    await expect(tee).toContainText('Last worn');

    const belt = page.getByTestId(`worn-count-row-${tanBelt.itemId}`);
    await expect(belt).toContainText('Accessory · Tan');
    await expect(page.getByTestId(`worn-count-${tanBelt.itemId}`)).toHaveText('Never worn');
    await expect(belt).not.toContainText('Last worn');
  });

  test('the filter button shows the not-worn filter while it is on', async ({ page }) => {
    await openUsageReport(page, []);
    await expect(page.getByTestId('usage-filter-button')).toHaveText('Filter ▾');

    await chooseFilter(page, '30-days');

    await expect(page.getByTestId('usage-filter-button')).toHaveText('Not worn in 30 days or more ▾');
    await page.getByTestId('usage-filter-button').tap();
    // The chosen option has a check mark in the menu.
    await expect(page.getByTestId('filter-option-30-days')).toContainText('✓');
    await expect(page.getByTestId('filter-option-all')).not.toContainText('✓');
  });

  test('choosing All items again lists the whole wardrobe', async ({ page }) => {
    await openUsageReport(page, []);
    await chooseFilter(page, '30-days');
    await expect(rows(page)).toHaveCount(2);

    await chooseFilter(page, 'all');

    await expect(rows(page)).toHaveCount(4);
    expect(await listedIds(page)).toEqual(WEAR_COUNTS.map((row) => row.itemId));
  });
});
