// US13 – As a Regular User, I want to tag an item's colour so that outfits combine colours that go together.
//
// Acceptance test (Test 1): Tag a shirt as "Navy" and save.
// Expected outcome: The item shows the Navy colour tag.
//
// The add-item screen tags the colour with the Colour dropdown.
// Uses the app's sample data (no API URL); nothing is saved in these tests.

const { test, expect } = require('@playwright/test');

// The fixed colour list, in the order the dropdown shows it. Kept separately from
// src/constants/colours.js so that changing the list by accident fails this test.
const COLOURS = [
  'White', 'Black', 'Grey', 'Charcoal', 'Navy', 'Blue', 'Light Blue', 'Beige', 'Tan', 'Brown',
  'Olive', 'Green', 'Burgundy', 'Red', 'Pink', 'Purple', 'Yellow', 'Orange', 'Multicolour',
];

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const colourField = (page) => page.getByTestId('colour-select');
const colourOptions = (page) => page.getByTestId(/^colour-option-/);
const colourOption = (page, name) => page.getByTestId(`colour-option-${name}`);

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await page.getByRole('tab', { name: 'Wardrobe' }).tap();
  await page.getByTestId('add-item-button').tap();
  await expect(page.getByText('Classify your item')).toBeVisible();
});

test('the colour field starts on White', async ({ page }) => {
  await expect(colourField(page)).toContainText('White');
});

test('tapping the colour field lists the fixed colours', async ({ page }) => {
  await colourField(page).tap();

  await expect(page.getByText('Select colour', { exact: true })).toBeVisible();
  await expect(colourOptions(page)).toHaveCount(COLOURS.length);

  // Each row shows the colour name; the selected one also shows a tick.
  const listed = (await colourOptions(page).allTextContents())
    .map((text) => text.replace('✓', '').trim());
  expect(listed).toEqual(COLOURS);
});

test('choosing Navy shows Navy in the colour field', async ({ page }) => {
  await colourField(page).tap();
  await colourOption(page, 'Navy').tap();

  // The list closes and the field shows the chosen colour.
  await expect(colourOptions(page)).toHaveCount(0);
  await expect(colourField(page)).toContainText('Navy');
  await expect(colourField(page)).not.toContainText('White');
});

test('the chosen colour is ticked when the list is opened again', async ({ page }) => {
  await colourField(page).tap();
  await expect(colourOption(page, 'White')).toContainText('✓');

  await colourOption(page, 'Navy').tap();
  await expect(colourOptions(page)).toHaveCount(0);

  await colourField(page).tap();
  await expect(colourOption(page, 'Navy')).toContainText('✓');
  await expect(colourOption(page, 'White')).not.toContainText('✓');
});
