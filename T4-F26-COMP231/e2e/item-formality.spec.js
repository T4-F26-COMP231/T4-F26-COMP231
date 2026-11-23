// US16 – As a Regular User, I want to tag an item's formality (casual, business casual, or formal) so that outfits suit the occasion.
//
// Acceptance test (Test 1): Tag a blazer as "Formal" and save.
// Expected outcome: The item shows the Formal tag.
//
// The add-item screen tags the formality with the Formality dropdown.
// Uses the app's sample data (no API URL). Nothing is saved in these tests.

const { test, expect } = require('@playwright/test');

// The three formalities, in the order the dropdown shows them.
const FORMALITIES = ['Casual', 'Business casual', 'Formal'];

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const formalityField = (page) => page.getByTestId('formality-select');
const formalityOptions = (page) => page.getByTestId(/^formality-option-/);
const formalityOption = (page, value) => page.getByTestId(`formality-option-${value}`);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
});

test.describe('the formality dropdown on the add-item form', () => {
  test.beforeEach(async ({ page }) => {
    await page.getByTestId('add-item-button').tap();
    await expect(page.getByText('Classify your item')).toBeVisible();
  });

  test('the formality field starts on Business casual', async ({ page }) => {
    await expect(formalityField(page)).toContainText('Business casual');
  });

  test('tapping the formality field lists the three formalities', async ({ page }) => {
    await formalityField(page).tap();

    await expect(page.getByText('Select formality', { exact: true })).toBeVisible();
    await expect(formalityOptions(page)).toHaveCount(FORMALITIES.length);

    // Each row shows the formality. The selected one also shows a tick.
    const listed = (await formalityOptions(page).allTextContents())
      .map((text) => text.replace('✓', '').trim());
    expect(listed).toEqual(FORMALITIES);
  });

  test('choosing Formal shows Formal in the formality field', async ({ page }) => {
    await formalityField(page).tap();
    await formalityOption(page, 'Formal').tap();

    // The list closes and the field shows the chosen formality.
    await expect(formalityOptions(page)).toHaveCount(0);
    await expect(formalityField(page)).toContainText('Formal');
    await expect(formalityField(page)).not.toContainText('Business casual');
  });

  test('the chosen formality is ticked when the list is opened again', async ({ page }) => {
    await formalityField(page).tap();
    await expect(formalityOption(page, 'BusinessCasual')).toContainText('✓');

    await formalityOption(page, 'Formal').tap();
    await expect(formalityOptions(page)).toHaveCount(0);

    await formalityField(page).tap();
    await expect(formalityOption(page, 'Formal')).toContainText('✓');
    await expect(formalityOption(page, 'BusinessCasual')).not.toContainText('✓');
  });
});

test("opening an item from the wardrobe shows that item's formality", async ({ page }) => {
  // "Grey crew-neck tee" in the sample data is Casual.
  await page.getByTestId('wardrobe-item-2').tap();
  await expect(page.getByText('Item: Grey crew-neck tee')).toBeVisible();

  await expect(formalityField(page)).toContainText('Casual');
  await expect(formalityField(page)).not.toContainText('Business');
});
