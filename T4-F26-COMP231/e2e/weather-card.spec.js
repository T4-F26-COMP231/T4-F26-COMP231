const { test, expect } = require('@playwright/test');

//Sample weather response
const mockWeather = {
    location: 'Toronto',
    temperatureC: 4,
    condition: 'Cloudy',
    iconUrl: 'https://example.com/cloudy.png',
    highC: 6,
    lowC: 1,
    feelsLikeC: 2,
    humidity: 75,
    windSpeedKph: 12,
    hourlyForecast: [
        {
            time: '10:00',
            temperatureC: 4,
            iconUrl: 'https://example.com/cloudy.png',
        },
    ],
};

//Mock backend weather API
async function mockWeatherApi(page) {
    await page.route('**/api/weather?**', async (route) => {
        await route.fulfill({
            status: 200,
            contentType: 'application/json',
            body: JSON.stringify(mockWeather),
        });
    });
}

//US34 - TSK4: Weather card acceptance tests
test.describe('Weather Card Acceptance Tests', () => {

    test('displays weather using GPS', async ({ page, context }) => {
        await context.grantPermissions(['geolocation']);
        await context.setGeolocation({
            latitude: 43.65,
            longitude: -79.38,
        });

        await mockWeatherApi(page);
        await page.goto('/');

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        await expect(
            page.getByTestId('weather-temperature')).toHaveText('4°');

        await expect(
            page.getByTestId('weather-condition')).toHaveText('Cloudy');
    });

    test('displays weather details', async ({ page, context }) => {
        await context.grantPermissions(['geolocation']);
        await context.setGeolocation({
            latitude: 43.65,
            longitude: -79.38,
        });

        await mockWeatherApi(page);
        await page.goto('/');

        await expect(
            page.getByTestId('weather-card').getByText('75%')).toBeVisible();

        await expect(
            page.getByTestId('weather-card').getByText('12 km/h')).toBeVisible();

        await expect(
            page.getByTestId('hourly-forecast')).toBeVisible();

        await expect(
            page.getByText('Feels like 2°')).toBeVisible();
    });

    test('shows postal code fallback when GPS is denied', async ({ page, context }) => {

        await context.grantPermissions([]);
        await mockWeatherApi(page);
        await page.goto('/');

        await expect(
            page.getByRole('textbox', { name: 'Postal code' })).toBeVisible();

        await expect(
            page.getByText('Location unavailable. Enter a postal code.')).toBeVisible();
    });

    test('loads weather using a valid postal code', async ({ page, context }) => {

        await context.grantPermissions([]);

        let requestedPostalCode = '';

        await page.route('**/api/weather?**', async (route) => {
            const url = new URL(route.request().url());

            requestedPostalCode = url.searchParams.get('postalCode');

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockWeather),
            });
        });

        await page.goto('/');

        await page.getByRole('textbox', { name: 'Postal code' }).fill('M5V 1E6');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        expect(requestedPostalCode).toBe('M5V1E6');
    });

    test('rejects invalid postal code', async ({ page, context }) => {

        await context.grantPermissions([]);
        await mockWeatherApi(page);
        await page.goto('/');

        await page.getByRole('textbox', { name: 'Postal code' }).fill('12345');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByText('Please enter a valid Canadian postal code.')).toBeVisible();
    });

    test('shows fallback when weather API fails', async ({ page, context }) => {

        await context.grantPermissions(['geolocation']);
        await context.setGeolocation({
            latitude: 43.65,
            longitude: -79.38,
        });

        await page.route('**/api/weather?**', async (route) => {
            await route.fulfill({
                status: 502,
                contentType: 'application/json',
                body: JSON.stringify({ error: 'Weather unavailable' }),
            });
        });

        await page.goto('/');

        await expect(
            page.getByText('Location unavailable. Enter a postal code.')).toBeVisible();

        await expect(
            page.getByRole('textbox', { name: 'Postal code' })).toBeVisible();
    });

    test('retrieves saved postal code after reloading', async ({ page, context }) => {

        await context.grantPermissions([]);

        let requestedPostalCode = '';

        await page.route('**/api/weather?**', async (route) => {
            const url = new URL(route.request().url());

            requestedPostalCode = url.searchParams.get('postalCode');

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockWeather),
            });
        });

        await page.goto('/');

        await page.getByRole('textbox', { name: 'Postal code' }).fill('M5V 1E6');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        requestedPostalCode = '';

        // Reload the dashboard
        await page.reload();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        expect(requestedPostalCode).toBe('M5V1E6');

        await expect(
            page.getByRole('textbox', { name: 'Postal code' })).not.toBeVisible();
    });

    test('allows user to change saved postal code', async ({ page, context }) => {

        await context.grantPermissions([]);
        await mockWeatherApi(page);
        await page.goto('/');

        await page.getByRole('textbox', { name: 'Postal code' }).fill('M5V 1E6');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        await expect(
            page.getByRole('button', { name: 'Change postal code' })).toBeVisible();

        await page.getByRole('button', {
            name: 'Change postal code',
        }).click();

        await expect(
            page.getByRole('textbox', { name: 'Postal code' })).toBeVisible();

        await expect(
            page.getByRole('textbox', { name: 'Postal code' })).toHaveValue('M5V1E6');
    });

    test('updates and persists the new postal code', async ({ page, context }) => {

        await context.grantPermissions([]);

        let requestedPostalCode = '';

        await page.route('**/api/weather?**', async (route) => {
            const url = new URL(route.request().url());

            requestedPostalCode = url.searchParams.get('postalCode');

            const weatherResponse = {
                ...mockWeather,
                location: requestedPostalCode === 'L1N5R5'
                    ? 'Whitby'
                    : 'Toronto',
            };

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(weatherResponse),
            });
        });

        await page.goto('/');

        // Save the first postal code
        await page.getByRole('textbox', { name: 'Postal code' }).fill('M5V 1E6');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        // Change the postal code
        await page.getByRole('button', {
            name: 'Change postal code',
        }).click();

        await page.getByRole('textbox', { name: 'Postal code' }).fill('L1N 5R5');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Whitby');

        expect(requestedPostalCode).toBe('L1N5R5');

        requestedPostalCode = '';

        // Verify that the updated postal code persists
        await page.reload();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Whitby');

        expect(requestedPostalCode).toBe('L1N5R5');
    });

    test('prioritizes GPS over saved postal code', async ({ page, context }) => {

        await context.grantPermissions([]);

        let requestedPostalCode = null;
        let requestedLatitude = null;
        let requestedLongitude = null;

        await page.route('**/api/weather?**', async (route) => {
            const url = new URL(route.request().url());

            requestedPostalCode = url.searchParams.get('postalCode');
            requestedLatitude = url.searchParams.get('latitude');
            requestedLongitude = url.searchParams.get('longitude');

            const weatherResponse = {
                ...mockWeather,
                location: requestedPostalCode ? 'Whitby' : 'Toronto',
            };

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(weatherResponse),
            });
        });

        await page.goto('/');

        // Save a postal code while GPS is unavailable
        await page.getByRole('textbox', { name: 'Postal code' }).fill('L1N 5R5');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Whitby');

        // Enable GPS
        await context.grantPermissions(['geolocation']);

        await context.setGeolocation({
            latitude: 43.65,
            longitude: -79.38,
        });

        await page.reload();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        expect(requestedLatitude).toBe('43.65');
        expect(requestedLongitude).toBe('-79.38');
        expect(requestedPostalCode).toBeNull();

        await expect(
            page.getByRole('button', { name: 'Change postal code' })).not.toBeVisible();

        // Make GPS unavailable again
        await context.clearPermissions();
        await context.setGeolocation(null);

        await page.reload();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Whitby');

        expect(requestedPostalCode).toBe('L1N5R5');

        await expect(
            page.getByRole('button', { name: 'Change postal code' })).toBeVisible();
    });

    test('retains saved postal code when an invalid postal code is entered', async ({ page, context }) => {

        await context.grantPermissions([]);

        let requestedPostalCode = '';

        await page.route('**/api/weather?**', async (route) => {
            const url = new URL(route.request().url());

            requestedPostalCode = url.searchParams.get('postalCode');

            await route.fulfill({
                status: 200,
                contentType: 'application/json',
                body: JSON.stringify(mockWeather),
            });
        });

        await page.goto('/');

        // Save a valid postal code
        await page.getByRole('textbox', { name: 'Postal code' }).fill('M5V 1E6');

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        // Enter an invalid postal code
        await page.getByRole('button', {
            name: 'Change postal code',
        }).click();

        await page.getByRole('textbox', { name: 'Postal code' }).fill('12345');

        requestedPostalCode = '';

        await page.getByRole('button', {
            name: 'Load weather by postal code',
        }).click();

        await expect(
            page.getByText('Please enter a valid Canadian postal code.')).toBeVisible();

        // Verify that no API request was made for the invalid postal code
        expect(requestedPostalCode).toBe('');

        // Verify that the original postal code is retained
        await page.reload();

        await expect(
            page.getByTestId('weather-location')).toHaveText('Toronto');

        expect(requestedPostalCode).toBe('M5V1E6');
    });

});
