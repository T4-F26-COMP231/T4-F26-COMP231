// US16 – As a Regular User, I want to tag an item's formality (casual, business casual, or formal) so that outfits suit the occasion.
//
// Acceptance test (Test 1): Tag a blazer as "Formal" and save.
// Expected outcome: The item shows the Formal tag.
//
// The add-item screen tags the formality with the Formality dropdown.
// Uses the app's sample data (no API URL).

const { test, expect } = require('@playwright/test');

// The three formalities, in the order the dropdown shows them.
const FORMALITIES = ['Casual', 'Business casual', 'Formal'];

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const formalityField = (page) => page.getByTestId('formality-select');
const formalityOptions = (page) => page.getByTestId(/^formality-option-/);
const formalityOption = (page, value) => page.getByTestId(`formality-option-${value}`);
// An item's card in the wardrobe list. The sample items have ids 1 to 7.
const itemCard = (page, id) => page.getByTestId(`wardrobe-item-${id}`);

// Opens an item from the wardrobe list, chooses Formal and saves it.
async function tagAsFormalAndSave(page, id) {
  await itemCard(page, id).tap();
  await formalityField(page).tap();
  await formalityOption(page, 'Formal').tap();
  await expect(formalityField(page)).toContainText('Formal');
  await page.getByTestId('save-item-button').tap();
}

// A 1x1 PNG, used as the photo of a new item.
const ONE_PIXEL_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
  0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
  0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
  0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
  0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
  0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
]);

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

test.describe('the formality on the item', () => {
  test('an item in the wardrobe list shows its formality', async ({ page }) => {
    // "Grey crew-neck tee" in the sample data is Casual.
    await expect(itemCard(page, 2)).toContainText('top - grey - solid - regular - casual');
  });

  test('tagging an item as Formal and saving shows Formal on the item', async ({ page }) => {
    // "White oxford shirt" in the sample data is Business casual.
    await expect(itemCard(page, 1)).toContainText('top - white - solid - regular - business casual');

    await tagAsFormalAndSave(page, 1);

    // Back in the wardrobe list, the item shows the Formal tag.
    await expect(itemCard(page, 1)).toContainText('top - white - solid - regular - formal');
  });

  test('the saved formality is chosen when the item is opened again', async ({ page }) => {
    await tagAsFormalAndSave(page, 1);

    await itemCard(page, 1).tap();
    await expect(formalityField(page)).toContainText('Formal');
  });

  test('a new item is saved with the chosen formality', async ({ page }) => {
    await page.getByTestId('add-item-button').tap();

    // A new item needs a photo before it can be saved.
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByTestId('upload-photo-button').tap(),
    ]);
    await fileChooser.setFiles({ name: 'clothing-item.png', mimeType: 'image/png', buffer: ONE_PIXEL_PNG });
    await expect(page.getByTestId('captured-photo')).toBeVisible();

    await formalityField(page).tap();
    await formalityOption(page, 'Formal').tap();
    await page.getByTestId('save-item-button').tap();
    await expect(page.getByTestId('photo-upload-status')).toContainText('Photo uploaded successfully!');

    await page.getByTestId('back-to-wardrobe-button').tap();

    // The new item is called "Top item". Its card ends with the Formal tag.
    const newCard = page.getByRole('button', { name: 'View Top item' });
    await expect(newCard).toContainText('top - white - solid - regular - formal');
  });
});
