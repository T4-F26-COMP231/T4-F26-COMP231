// US36 – As a Regular User, I want waterproof outerwear suggested when rain or snow is forecast so that I stay dry.
//
// Acceptance test (Test 1): Generate an outfit when rain is forecast.
// Expected outcome: The outfit includes a jacket tagged waterproof.
//
// The add-item screen tags an item as waterproof with the Waterproof tick box.
// Uses the app's sample data (no API URL).

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

const waterproofBox = (page) => page.getByTestId('waterproof-checkbox');
// An item's card in the wardrobe list. The sample items have ids 1 to 7.
const itemCard = (page, id) => page.getByTestId(`wardrobe-item-${id}`);

// Opens an item from the wardrobe list, ticks Waterproof and saves it.
async function tickWaterproofAndSave(page, id) {
  await itemCard(page, id).tap();
  await waterproofBox(page).tap();
  await expect(waterproofBox(page)).toContainText('☑ Waterproof');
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

test.describe('the Waterproof tick box on the add-item form', () => {
  test.beforeEach(async ({ page }) => {
    await page.getByTestId('add-item-button').tap();
    await expect(page.getByText('Classify your item')).toBeVisible();
  });

  test('the Waterproof tick box starts unticked', async ({ page }) => {
    await expect(waterproofBox(page)).toContainText('☐ Waterproof');
  });

  test('tapping the tick box ticks it, and tapping it again unticks it', async ({ page }) => {
    await waterproofBox(page).tap();
    await expect(waterproofBox(page)).toContainText('☑ Waterproof');

    await waterproofBox(page).tap();
    await expect(waterproofBox(page)).toContainText('☐ Waterproof');
  });
});

test.describe('the waterproof tag on the item', () => {
  test('an item that is not waterproof does not show it', async ({ page }) => {
    // "White oxford shirt" in the sample data.
    await expect(itemCard(page, 1)).toContainText('top - white - solid - regular - business casual');
    await expect(itemCard(page, 1)).not.toContainText('waterproof');
  });

  test('ticking an item as waterproof and saving shows it on the item', async ({ page }) => {
    // "Brown loafers" in the sample data.
    await expect(itemCard(page, 5)).toContainText('footwear - brown - solid - regular - business casual');
    await expect(itemCard(page, 5)).not.toContainText('waterproof');

    await tickWaterproofAndSave(page, 5);

    // Back in the wardrobe list, the item shows the waterproof tag.
    await expect(itemCard(page, 5)).toContainText('footwear - brown - solid - regular - business casual - waterproof');
  });

  test('the saved flag is ticked when the item is opened again', async ({ page }) => {
    await tickWaterproofAndSave(page, 5);

    await itemCard(page, 5).tap();
    await expect(waterproofBox(page)).toContainText('☑ Waterproof');
  });

  test('a new item is saved with the flag', async ({ page }) => {
    await page.getByTestId('add-item-button').tap();

    // A new item needs a photo before it can be saved.
    const [fileChooser] = await Promise.all([
      page.waitForEvent('filechooser'),
      page.getByTestId('upload-photo-button').tap(),
    ]);
    await fileChooser.setFiles({ name: 'clothing-item.png', mimeType: 'image/png', buffer: ONE_PIXEL_PNG });
    await expect(page.getByTestId('captured-photo')).toBeVisible();

    await waterproofBox(page).tap();
    await expect(waterproofBox(page)).toContainText('☑ Waterproof');
    await page.getByTestId('save-item-button').tap();
    await expect(page.getByTestId('photo-upload-status')).toContainText('Photo uploaded successfully!');

    await page.getByTestId('back-to-wardrobe-button').tap();

    // The new item is called "Top item". Its card ends with the waterproof tag.
    const newCard = page.getByRole('button', { name: 'View Top item' });
    await expect(newCard).toContainText('top - white - solid - regular - business casual - waterproof');
  });
});
