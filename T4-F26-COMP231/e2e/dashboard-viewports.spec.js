// US02 – As a Regular User, I can view my Home Dashboard upon launching the app so that I can
// immediately see my daily outfit recommendation, my wardrobe, and account details.
//
// Constraint: Must be responsive across all targeted mobile viewports.
//
// The app is portrait only (app.json), so the targeted viewports are common portrait phone
// sizes in CSS pixels, from the smallest phones still in use to the largest.

const { test, expect } = require('@playwright/test');

const PHONE_VIEWPORTS = [
  { name: 'Small Android / iPhone SE (1st gen)', width: 320, height: 568 },
  { name: 'Common Android (Galaxy S series)', width: 360, height: 800 },
  { name: 'iPhone SE (2nd/3rd gen)', width: 375, height: 667 },
  { name: 'iPhone 14/15', width: 390, height: 844 },
  { name: 'Pixel 7/8', width: 412, height: 915 },
  { name: 'iPhone Pro Max', width: 430, height: 932 },
];

// Smallest comfortable touch target (Apple Human Interface Guidelines).
const MIN_TOUCH_TARGET = 44;

// The parts of the Home Dashboard the user must be able to see and tap.
const sections = (page) => ({
  'daily outfit recommendation': page.getByText("Today's recommendation", { exact: false }),
  'Save today\'s outfit button': page.getByText("Save today's outfit"),
  'Replace Suggestion button': page.getByText('Replace Suggestion'),
  'wardrobe summary': page.getByTestId('wardrobe-summary'),
  'saved outfits shortcut': page.getByTestId('saved-outfits-shortcut'),
  'account shortcut': page.getByTestId('account-shortcut'),
});

for (const viewport of PHONE_VIEWPORTS) {
  test.describe(`${viewport.name} (${viewport.width}x${viewport.height})`, () => {
    test.use({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: true,
      hasTouch: true,
    });

    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await expect(page.getByTestId('wardrobe-summary')).toBeVisible();
    });

    test('the dashboard fits the screen width with no sideways scrolling', async ({ page }) => {
      const overflow = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // Any scroll area (e.g. the dashboard's ScrollView) that is wider than the screen.
        wide: [...document.querySelectorAll('*')]
          .filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'hidden'
            && getComputedStyle(el).overflowX !== 'visible' && getComputedStyle(el).overflowX !== 'clip')
          .map((el) => el.getAttribute('data-testid') ?? el.tagName),
      }));

      expect(overflow.page, 'page is wider than the screen').toBeLessThanOrEqual(0);
      expect(overflow.wide, 'scroll areas wider than the screen').toEqual([]);
    });

    test('every dashboard section is fully on screen when scrolled to', async ({ page }) => {
      for (const [name, locator] of Object.entries(sections(page))) {
        await locator.scrollIntoViewIfNeeded();
        await expect(locator, name).toBeVisible();
        const box = await locator.boundingBox();
        expect(box, name).not.toBeNull();
        expect(box.x, `${name} starts off the left edge`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${name} runs off the right edge`).toBeLessThanOrEqual(viewport.width + 0.5);
      }
    });

    test('wardrobe and account details are not cut off', async ({ page }) => {
      await page.getByTestId('account-shortcut').scrollIntoViewIfNeeded();

      // Text that would end in "…" because it does not fit (category names, name, email).
      const clipped = await page.evaluate(() =>
        ['wardrobe-summary', 'saved-outfits-shortcut', 'account-shortcut'].flatMap((id) =>
          [...document.querySelector(`[data-testid="${id}"]`).querySelectorAll('*')]
            .filter((el) => el.childElementCount === 0 && el.textContent.trim() !== '')
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.textContent)));

      expect(clipped).toEqual([]);
      await expect(page.getByTestId('wardrobe-summary')).toContainText('7 items');
      await expect(page.getByTestId('wardrobe-summary')).toContainText('Accessories');
      await expect(page.getByTestId('account-shortcut')).toContainText('alex@example.com');
    });

    test('dashboard buttons and shortcuts are big enough to tap', async ({ page }) => {
      const tappable = {
        // The pressable area around each button label.
        'Save today\'s outfit button': page.getByText("Save today's outfit").locator('..'),
        'Replace Suggestion button': page.getByText('Replace Suggestion').locator('..'),
        'saved outfits shortcut': page.getByTestId('saved-outfits-shortcut'),
        'account shortcut': page.getByTestId('account-shortcut'),
      };
      for (const [name, locator] of Object.entries(tappable)) {
        const box = await locator.boundingBox();
        expect(box, name).not.toBeNull();
        expect(box.height, `${name} is too short to tap`).toBeGreaterThanOrEqual(MIN_TOUCH_TARGET);
      }
    });

    test('the navigation bar shows every tab on screen', async ({ page }) => {
      const tabs = page.getByRole('tab');
      await expect(tabs).toHaveCount(6);
      for (const tab of await tabs.all()) {
        const box = await tab.boundingBox();
        const label = await tab.textContent();
        expect(box.x, `${label} tab`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${label} tab`).toBeLessThanOrEqual(viewport.width + 0.5);
        expect(box.y + box.height, `${label} tab is below the screen`).toBeLessThanOrEqual(viewport.height + 0.5);
      }
    });

    test('the account shortcut can be reached and tapped', async ({ page }) => {
      const shortcut = page.getByTestId('account-shortcut');
      await shortcut.scrollIntoViewIfNeeded();
      await shortcut.tap();

      // The Account screen replaces the dashboard.
      await expect(page.getByText('Preferred styles')).toBeVisible();
      await expect(page.getByTestId('wardrobe-summary')).toHaveCount(0);
    });
  });
}
