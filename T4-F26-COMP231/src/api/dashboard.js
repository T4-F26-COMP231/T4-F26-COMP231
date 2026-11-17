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
