// US17 – As a Regular User, I want to edit the tags of a clothing item so that recommendations use accurate item details.
//
// Acceptance test (Test 1): Change an item's colour tag from "Blue" to "Navy" and save.
// Expected outcome: The item shows the new tag, and the next generated outfit uses it.
//
// The Edit button on a wardrobe item opens the same tag form as adding an item.
// Uses the app's sample data (no API URL), with a test wardrobe in local storage.

const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

// One top, two bottoms, one pair of shoes and one belt.
// In the colour rule, Blue clashes with Red and Navy goes with it.
// So while the jeans are Blue, every outfit uses the joggers, even though the jeans come first.
const testWardrobe = [
  [801, 'Flannel shirt', 'Top', 'Red'],
  [802, 'Denim jeans', 'Bottom', 'Blue'],
  [803, 'Joggers', 'Bottom', 'Grey'],
  [804, 'Sneakers', 'Footwear', 'White'],
  [805, 'Leather belt', 'Accessory', 'Black'],
].map(([id, name, category, colour]) => ({
  id,
  name,
  category,
  colour,
  pattern: 'Solid',
  fit: 'Regular',
  formality: 'Casual',
  isWaterproof: false,
  photoUrl: null,
}));

const JEANS = 802;
const BELT = 805;

// Today's outfit when the app opens, from the top to the accessory.
const TODAYS_OUTFIT = ['Flannel shirt', 'Joggers', 'Sneakers', 'Leather belt'];

const itemCard = (page, id) => page.getByTestId(`wardrobe-item-${id}`);
const colourField = (page) => page.getByTestId('colour-select');
const itemName = (page, category) => page.getByTestId(`outfit-item-name-${category}`);
const itemDetails = (page, category) => page.getByTestId(`outfit-item-details-${category}`);
const replaceButton = (page) => page.getByTestId('replace-outfit-button');

// The name of every item in today's outfit, from the top to the accessory.
const outfitNames = (page) => page.getByTestId(/^outfit-item-name-/);

const openTab = (page, name) => page.getByRole('tab', { name }).tap();

// Presses Edit on the item and checks that the tag form shows its name and colour.
async function openEditForm(page, id, name, colour) {
  await page.getByTestId(`edit-item-button-${id}`).tap();
  await expect(page.getByText(`Item: ${name}`)).toBeVisible();
  await expect(colourField(page)).toContainText(colour);
}

// Chooses a colour in the form's Colour dropdown.
async function chooseColour(page, colour) {
  await colourField(page).tap();
  await page.getByTestId(`colour-option-${colour}`).tap();
  await expect(colourField(page)).toContainText(colour);
}

test.describe('US17 - Edit Item Tags Acceptance Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript((wardrobe) => {
      localStorage.setItem('mycombo_wardrobe_items', JSON.stringify(wardrobe));
      localStorage.setItem('mycombo_rested_items', JSON.stringify({}));
    }, testWardrobe);

    await page.goto('/');
    await expect(outfitNames(page)).toHaveText(TODAYS_OUTFIT);
  });

  test('changing a colour tag from Blue to Navy shows Navy on the item, and the next generated outfit uses it', async ({ page }) => {
    await openTab(page, 'Wardrobe');
    await expect(itemCard(page, JEANS)).toContainText('bottom - blue - solid - regular - casual');

    await openEditForm(page, JEANS, 'Denim jeans', 'Blue');
    await chooseColour(page, 'Navy');
    await page.getByTestId('save-item-button').tap();

    await expect(itemCard(page, JEANS)).toContainText('bottom - navy - solid - regular - casual');

    // Home keeps today's outfit, so the jeans only come in with the next generated outfit.
    await openTab(page, 'Home');
    await expect(outfitNames(page)).toHaveText(TODAYS_OUTFIT);
    await replaceButton(page).tap();

    await expect(itemName(page, 'bottom')).toHaveText('Denim jeans');
    await expect(itemDetails(page, 'bottom')).toHaveText('bottom - navy - solid - regular - casual');
  });

  test('going back without saving keeps the Blue tag, and new outfits still leave the jeans out', async ({ page }) => {
    await openTab(page, 'Wardrobe');
    await openEditForm(page, JEANS, 'Denim jeans', 'Blue');
    await chooseColour(page, 'Navy');
    await page.getByTestId('back-to-wardrobe-button').tap();

    await expect(itemCard(page, JEANS)).toContainText('bottom - blue - solid - regular - casual');

    await openTab(page, 'Home');
    for (let i = 0; i < 3; i += 1) {
      await replaceButton(page).tap();
      await expect(outfitNames(page)).toHaveText(TODAYS_OUTFIT);
    }
  });

  test("editing an item in today's outfit shows its new tag on Home right away", async ({ page }) => {
    await openTab(page, 'Wardrobe');
    await openEditForm(page, BELT, 'Leather belt', 'Black');
    await chooseColour(page, 'Brown');
    await page.getByTestId('save-item-button').tap();

    await expect(itemCard(page, BELT)).toContainText('accessory - brown - solid - regular - casual');

    // Brown goes with every item in the outfit, so Home keeps it and shows the belt as it is now.
    await openTab(page, 'Home');
    await expect(outfitNames(page)).toHaveText(TODAYS_OUTFIT);
    await expect(itemDetails(page, 'accessory')).toHaveText('accessory - brown - solid - regular - casual');
  });
});
