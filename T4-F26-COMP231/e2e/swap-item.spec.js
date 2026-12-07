// US28 - As a Regular User, I want to swap one item
// in a generated outfit for another item from the
// same category so that I can adjust a suggestion
// I mostly like.
//
// US28 - TSK03: Browser-based acceptance tests.
//
// Run with:
// npm run test:e2e:swap

const { test, expect } = require('@playwright/test');

const CATEGORIES = [
    'top',
    'bottom',
    'footwear',
    'accessory'
];

// Controlled test wardrobe
const testWardrobe = [
    {
        id: 101,
        name: 'White Oxford Shirt',
        category: 'Top',
        colour: 'White',
        isWaterproof: true
    },
    {
        id: 102,
        name: 'Black Rain Jacket',
        category: 'Top',
        colour: 'Black',
        isWaterproof: true
    },
    {
        id: 103,
        name: 'Grey T-Shirt',
        category: 'Top',
        colour: 'Grey',
        isWaterproof: false
    },
    {
        id: 104,
        name: 'Black Chinos',
        category: 'Bottom',
        colour: 'Black',
        isWaterproof: true
    },
    {
        id: 105,
        name: 'Grey Trousers',
        category: 'Bottom',
        colour: 'Grey',
        isWaterproof: false
    },
    {
        id: 106,
        name: 'White Sneakers',
        category: 'Footwear',
        colour: 'White',
        isWaterproof: true
    },
    {
        id: 107,
        name: 'Black Loafers',
        category: 'Footwear',
        colour: 'Black',
        isWaterproof: false
    },
    {
        id: 108,
        name: 'Black Watch',
        category: 'Accessory',
        colour: 'Black',
        isWaterproof: true
    },
    {
        id: 109,
        name: 'White Belt',
        category: 'Accessory',
        colour: 'White',
        isWaterproof: false
    }
].map(item => ({
    userId: 1,
    pattern: 'Solid',
    fit: 'Regular',
    formality: 'Casual',
    photoUrl: null,
    ...item
}));

// Mock weather response
const mockWeather = {
    location: 'Toronto',
    temperatureC: 18,
    condition: 'Cloudy',
    iconUrl: 'https://example.com/cloudy.png',
    highC: 20,
    lowC: 15,
    feelsLikeC: 18,
    humidity: 75,
    windSpeedKph: 12,
    hourlyForecast: [
        {
            time: '10:00',
            temperatureC: 18,
            iconUrl: 'https://example.com/cloudy.png'
        }
    ]
};

// Mock wardrobe, weather and saved outfit APIs
async function mockApis(page, wardrobe, condition) {

    await page.route('**/api/wardrobe?**', async route => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(wardrobe)
        });
    });

    await page.route('**/api/weather?**', async route => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify({
                ...mockWeather,
                condition
            })
        });
    });

    await page.route('**/api/users/1/outfits', async route => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify([])
        });
    });
}

// Open the Dashboard using controlled test data
async function openDashboard(
    page,
    context,
    wardrobe = testWardrobe,
    condition = 'Cloudy',
    restedItems = {}
) {
    await context.grantPermissions(['geolocation']);

    await context.setGeolocation({
        latitude: 43.65,
        longitude: -79.38
    });

    await page.addInitScript(
        ({ wardrobe, restedItems }) => {
            localStorage.setItem(
                'mycombo_wardrobe_items',
                JSON.stringify(wardrobe)
            );

            localStorage.setItem(
                'mycombo_rested_items',
                JSON.stringify(restedItems)
            );
        },
        { wardrobe, restedItems }
    );

    await mockApis(page, wardrobe, condition);

    await page.goto('/');

    await expect(
        page.getByTestId('weather-condition')
    ).toHaveText(condition);

    // Verify that all four outfit categories are displayed
    for (const category of CATEGORIES) {

        const eligibleNames = wardrobe
            .filter(item =>
                item.category.toLowerCase() === category
                && !restedItems[String(item.id)]
                && (
                    !/rain|drizzle|sleet|snow|blizzard|pellets/i
                        .test(condition)
                    || item.isWaterproof
                )
            )
            .map(item => item.name);

        const itemName = page.getByTestId(
            `outfit-item-name-${category}`
        );

        await expect(itemName).toBeVisible();

        await expect.poll(async () =>
            eligibleNames.includes(await itemName.textContent())
        ).toBe(true);
    }
}

// Open the New Outfit screen from the Outfits tab
async function openNewOutfit(
    page,
    context,
    wardrobe = testWardrobe
) {
    await openDashboard(page, context, wardrobe);

    await page.getByRole('tab', {
        name: 'Outfits',
        exact: true
    }).click();

    await page.getByText('New Outfit', {
        exact: true
    }).click();

    const screen = page.getByTestId('new-outfit-screen');

    await expect(screen).toBeVisible();

    await expect(
        screen.getByText('Back to outfits', {
            exact: true
        })
    ).toBeVisible();

    // Wait until the generated outfit has loaded
    for (const category of CATEGORIES) {

        await expect(
            screen.getByTestId(`outfit-item-name-${category}`)
        ).toHaveCount(1);

        await expect(
            screen.getByTestId(`swap-item-${category}`)
        ).toHaveCount(1);
    }

    // Verify that all outfit items and swap buttons are visible
    for (const category of CATEGORIES) {

        await expect(
            screen.getByTestId(`outfit-item-name-${category}`)
        ).toBeVisible();

        await expect(
            screen.getByTestId(`swap-item-${category}`)
        ).toBeVisible();
    }

    return screen;
}

// Retrieve the names of the currently displayed outfit
async function getCurrentOutfit(page) {

    const outfit = {};

    for (const category of CATEGORIES) {
        outfit[category] = await page
            .getByTestId(`outfit-item-name-${category}`)
            .textContent();
    }

    return outfit;
}

// Swap an item and verify that the replacement is valid
async function verifySwap(page, category, wardrobe) {

    const originalOutfit = await getCurrentOutfit(page);

    const eligibleNames = wardrobe
        .filter(item =>
            item.category.toLowerCase() === category
            && item.name !== originalOutfit[category]
        )
        .map(item => item.name);

    await page.getByTestId(`swap-item-${category}`).click();

    const itemName = page.getByTestId(
        `outfit-item-name-${category}`
    );

    await expect(itemName)
        .not.toHaveText(originalOutfit[category]);

    // Verify that the replacement is an actual wardrobe item
    const replacementName = await itemName.textContent();

    expect(eligibleNames).toContain(replacementName);

    // Verify that the replacement has the same category
    await expect(
        page.getByTestId(`outfit-item-details-${category}`)
    ).toHaveText(new RegExp(`^${category} -`));

    // Verify that the remaining outfit items are unchanged
    for (const otherCategory of CATEGORIES) {
        if (otherCategory !== category) {
            await expect(
                page.getByTestId(
                    `outfit-item-name-${otherCategory}`
                )
            ).toHaveText(originalOutfit[otherCategory]);
        }
    }
}

test.describe('US28 - Swap Item Acceptance Tests', () => {

    test('displays swap buttons for all outfit categories',
        async ({ page, context }) => {

        await openDashboard(page, context);

        for (const category of CATEGORIES) {
            await expect(
                page.getByTestId(`swap-item-${category}`)
            ).toBeVisible();
        }
    });

    test('swaps a Top with another Top',
        async ({ page, context }) => {

        await openDashboard(page, context);

        await verifySwap(page, 'top', testWardrobe);
    });

    test('swaps a Bottom with another Bottom',
        async ({ page, context }) => {

        await openDashboard(page, context);

        await verifySwap(page, 'bottom', testWardrobe);
    });

    test('swaps Footwear with another Footwear item',
        async ({ page, context }) => {

        await openDashboard(page, context);

        await verifySwap(page, 'footwear', testWardrobe);
    });

    test('swaps an Accessory with another Accessory',
        async ({ page, context }) => {

        await openDashboard(page, context);

        await verifySwap(page, 'accessory', testWardrobe);
    });

    test('preserves the remaining items after swapping',
        async ({ page, context }) => {

        await openDashboard(page, context);

        const originalOutfit = await getCurrentOutfit(page);

        await page.getByTestId('swap-item-top').click();

        await expect(
            page.getByTestId('outfit-item-name-top')
        ).not.toHaveText(originalOutfit.top);

        for (const category of ['bottom', 'footwear', 'accessory']) {
            await expect(
                page.getByTestId(`outfit-item-name-${category}`)
            ).toHaveText(originalOutfit[category]);
        }
    });

    test('cycles through eligible items when repeatedly swapping',
        async ({ page, context }) => {

        await openDashboard(page, context);

        const originalTop = await page
            .getByTestId('outfit-item-name-top')
            .textContent();

        const selectedItems = new Set([originalTop]);

        for (let i = 0; i < 3; i++) {

            await verifySwap(page, 'top', testWardrobe);

            const replacement = await page
                .getByTestId('outfit-item-name-top')
                .textContent();

            selectedItems.add(replacement);
        }

        expect(selectedItems.size).toBe(3);

        await expect(
            page.getByTestId('outfit-item-name-top')
        ).toHaveText(originalTop);
    });

    test('retains the current item when no alternative exists',
        async ({ page, context }) => {

        const limitedWardrobe = testWardrobe.filter(item =>
            item.category !== 'Top' || item.id === 101
        );

        await openDashboard(
            page,
            context,
            limitedWardrobe
        );

        const originalOutfit = await getCurrentOutfit(page);

        await page.getByTestId('swap-item-top').click();

        for (const category of CATEGORIES) {
            await expect(
                page.getByTestId(`outfit-item-name-${category}`)
            ).toHaveText(originalOutfit[category]);
        }
    });

    test('prefers colour-compatible replacement items',
        async ({ page, context }) => {

        const wardrobe = [
            ...testWardrobe.filter(item =>
                item.category !== 'Top'
                && item.category !== 'Bottom'
            ),
            {
                ...testWardrobe[0],
                id: 201,
                name: 'Green Shirt',
                colour: 'Green'
            },
            {
                ...testWardrobe[3],
                id: 202,
                name: 'White Trousers',
                colour: 'White'
            },
            {
                ...testWardrobe[3],
                id: 203,
                name: 'Purple Trousers',
                colour: 'Purple'
            },
            {
                ...testWardrobe[3],
                id: 204,
                name: 'Black Trousers',
                colour: 'Black'
            }
        ];

        await openDashboard(page, context, wardrobe);

        await verifySwap(page, 'bottom', wardrobe);

        // Green and purple are incompatible
        await expect(
            page.getByTestId('outfit-item-name-bottom')
        ).not.toHaveText('Purple Trousers');
    });

    test('swaps only with waterproof items during rainy weather',
        async ({ page, context }) => {

        await openDashboard(
            page,
            context,
            testWardrobe,
            'Patchy rain nearby'
        );

        const waterproofWardrobe = testWardrobe.filter(
            item => item.isWaterproof
        );

        await verifySwap(
            page,
            'top',
            waterproofWardrobe
        );

        await expect(
            page.getByTestId('outfit-item-details-top')
        ).toContainText('waterproof');
    });

    test('retains the current item when no waterproof alternative exists',
        async ({ page, context }) => {

        await openDashboard(
            page,
            context,
            testWardrobe,
            'Patchy rain nearby'
        );

        const originalOutfit = await getCurrentOutfit(page);

        await page.getByTestId('swap-item-accessory').click();

        for (const category of CATEGORIES) {
            await expect(
                page.getByTestId(`outfit-item-name-${category}`)
            ).toHaveText(originalOutfit[category]);
        }
    });

    test('excludes resting items from replacement suggestions',
        async ({ page, context }) => {

        const restedItems = {
            '102': new Date(
                Date.now() + 14 * 24 * 60 * 60 * 1000
            ).toISOString()
        };

        await openDashboard(
            page,
            context,
            testWardrobe,
            'Cloudy',
            restedItems
        );

        const eligibleWardrobe = testWardrobe.filter(
            item => item.id !== 102
        );

        for (let i = 0; i < 3; i++) {

            await verifySwap(page, 'top', eligibleWardrobe);

            await expect(
                page.getByTestId('outfit-item-name-top')
            ).not.toHaveText('Black Rain Jacket');
        }
    });
});

// US28 - Acceptance tests for item swapping
// on the New Outfit screen

test.describe('US28 - Swap Item Acceptance Tests - New Outfit', () => {

    test('displays swap buttons on the New Outfit screen',
        async ({ page, context }) => {

        const screen = await openNewOutfit(page, context);

        for (const category of CATEGORIES) {
            await expect(
                screen.getByTestId(`swap-item-${category}`)
            ).toBeVisible();
        }
    });

    test('swaps a Top with another Top',
        async ({ page, context }) => {

        const screen = await openNewOutfit(page, context);

        await verifySwap(screen, 'top', testWardrobe);
    });

    test('swaps a Bottom with another Bottom',
        async ({ page, context }) => {

        const screen = await openNewOutfit(page, context);

        await verifySwap(screen, 'bottom', testWardrobe);
    });

    test('swaps Footwear with another Footwear item',
        async ({ page, context }) => {

        const screen = await openNewOutfit(page, context);

        await verifySwap(screen, 'footwear', testWardrobe);
    });

    test('swaps an Accessory with another Accessory',
        async ({ page, context }) => {

        const screen = await openNewOutfit(page, context);

        await verifySwap(screen, 'accessory', testWardrobe);
    });

    test('preserves the remaining outfit items after swapping',
        async ({ page, context }) => {

        const screen = await openNewOutfit(page, context);

        const originalOutfit = await getCurrentOutfit(screen);

        await screen.getByTestId('swap-item-top').click();

        await expect(
            screen.getByTestId('outfit-item-name-top')
        ).not.toHaveText(originalOutfit.top);

        for (const category of ['bottom', 'footwear', 'accessory']) {

            await expect(
                screen.getByTestId(`outfit-item-name-${category}`)
            ).toHaveText(originalOutfit[category]);
        }
    });

    test('retains the current item when no alternative exists',
        async ({ page, context }) => {

        const limitedWardrobe = testWardrobe.filter(item =>
            item.category !== 'Top' || item.id === 101
        );

        const screen = await openNewOutfit(
            page,
            context,
            limitedWardrobe
        );

        const originalOutfit = await getCurrentOutfit(screen);

        await screen.getByTestId('swap-item-top').click();

        for (const category of CATEGORIES) {

            await expect(
                screen.getByTestId(`outfit-item-name-${category}`)
            ).toHaveText(originalOutfit[category]);
        }
    });
});