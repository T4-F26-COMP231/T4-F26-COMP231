// US02 – Home Dashboard data: wardrobe summary and account shortcut (TSK02).
//
// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Matches Alex Morgan in the API's sample data, used until the API URL is configured.
const SAMPLE_SUMMARY = {
  userId: 1,
  displayName: 'Alex Morgan',
  email: 'alex@example.com',
  totalItems: 7,
  itemsByCategory: [
    { category: 'Top', count: 2 },
    { category: 'Bottom', count: 2 },
    { category: 'Footwear', count: 2 },
    { category: 'Accessory', count: 1 },
  ],
  savedOutfits: 2,
};

const SAMPLE_DAILY_OUTFITS = [
  {
    date: new Date().toISOString().slice(0, 10),
    items: [
      { id: 1, name: 'White oxford shirt', category: 'Top', colour: 'White' },
      { id: 3, name: 'Navy chinos', category: 'Bottom', colour: 'Navy' },
      { id: 5, name: 'Brown loafers', category: 'Footwear', colour: 'Brown' },
      { id: 7, name: 'Brown leather belt', category: 'Accessory', colour: 'Brown' },
    ],
    missingCategories: [],
  },
  {
    date: new Date().toISOString().slice(0, 10),
    items: [
      { id: 2, name: 'Grey crew-neck tee', category: 'Top', colour: 'Grey' },
      { id: 4, name: 'Dark jeans', category: 'Bottom', colour: 'Blue' },
      { id: 6, name: 'White sneakers', category: 'Footwear', colour: 'White' },
    ],
    missingCategories: [],
  },
];

let sampleOutfitIndex = 0;

/**
 * US02 – Fetches today's outfit recommendation for the user.
 */
export async function fetchDailyOutfit({ userId = 1, date } = {}) {
  if (!API_URL) {
    return SAMPLE_DAILY_OUTFITS[sampleOutfitIndex % SAMPLE_DAILY_OUTFITS.length];
  }

  const query = date ? `?date=${date}` : '';
  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/dashboard/daily-outfit${query}`);
  } catch {
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error(`Could not load daily outfit (HTTP ${response.status}).`);
  }

  return await response.json();
}

/**
 * US41 – Replaces today's outfit recommendation with a new suggestion.
 */
export async function replaceDailyOutfit({ userId = 1, date } = {}) {
  if (!API_URL) {
    sampleOutfitIndex++;
    return SAMPLE_DAILY_OUTFITS[sampleOutfitIndex % SAMPLE_DAILY_OUTFITS.length];
  }

  const query = date ? `?date=${date}` : '';
  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/dashboard/daily-outfit/replace${query}`, {
      method: 'POST',
    });
  } catch {
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error(`Could not replace daily outfit (HTTP ${response.status}).`);
  }

  return await response.json();
}

/**
 * The user's name and email, how many items they have in each category, and how many
 * outfits they have saved.
 */
export async function fetchDashboardSummary({ userId }) {
  if (!API_URL) {
    return SAMPLE_SUMMARY;
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/dashboard/summary`);
  } catch {
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error(`Could not load your wardrobe summary (HTTP ${response.status}).`);
  }

  const data = await response.json();
  return {
    ...data,
    itemsByCategory: data.itemsByCategory ?? [],
  };
}
