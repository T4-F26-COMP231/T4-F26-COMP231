// US31 – Saved outfits.
//
// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Same outfits as the API's in-memory sample data, used until the API URL is configured.
const SAMPLE_OUTFITS = [
  {
    id: 2,
    name: 'Weekend errands',
    tag: null,
    createdAt: daysAgo(1),
    items: [
      { id: 2, name: 'Grey crew-neck tee', category: 'Top', photoUrl: null },
      { id: 4, name: 'Dark jeans', category: 'Bottom', photoUrl: null },
      { id: 6, name: 'White sneakers', category: 'Footwear', photoUrl: null },
    ],
  },
  {
    id: 1,
    name: 'Monday office',
    tag: 'work',
    createdAt: daysAgo(2),
    items: [
      { id: 1, name: 'White oxford shirt', category: 'Top', photoUrl: null },
      { id: 3, name: 'Navy chinos', category: 'Bottom', photoUrl: null },
      { id: 5, name: 'Brown loafers', category: 'Footwear', photoUrl: null },
      { id: 7, name: 'Brown leather belt', category: 'Accessory', photoUrl: null },
    ],
  },
];

/**
 * Returns the user's saved outfits, newest first. Each outfit has
 * { id, name, tag, createdAt, items: [{ id, name, category, photoUrl }] }.
 */
export async function fetchSavedOutfits({ userId, token } = {}) {
  if (!API_URL) {
    return SAMPLE_OUTFITS;
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/outfits`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    // Network failure (offline, API down): fetch's own message, e.g. "Failed to fetch", is unclear.
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error(`Could not load saved outfits (HTTP ${response.status})`);
  }

  return response.json();
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}
