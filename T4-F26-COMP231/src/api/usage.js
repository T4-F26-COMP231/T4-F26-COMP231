// US53 – How many times each item has been worn (TSK02: the worn-count list).
//
// US43 - Mark as worn. TSK01: the Mark as worn button. TSK02: marking each item in the outfit as worn,
// updating the wear count and last worn date for each item.
//
// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
import { getStoredItems } from './items';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Wear counts for the app's sample wardrobe, used until the API URL is configured.
// item id → { wearCount, daysSinceLastWorn }. Items not listed have never been worn.
const SAMPLE_WEAR = {
  1: { wearCount: 3, daysSinceLastWorn: 2 }, // White oxford shirt
  2: { wearCount: 1, daysSinceLastWorn: 12 }, // Grey crew-neck tee
  3: { wearCount: 3, daysSinceLastWorn: 2 }, // Navy chinos
  4: { wearCount: 6, daysSinceLastWorn: 1 }, // Dark jeans
  6: { wearCount: 7, daysSinceLastWorn: 1 }, // White sneakers
};

/**
 * Every item in the user's wardrobe with how many times it has been worn, from least to most
 * worn (GET /api/users/{userId}/usage/wear-counts, #104). Each row is
 * { itemId, name, category, colour, photoUrl, wearCount, lastWornOn } where lastWornOn is a
 * "YYYY-MM-DD" date, or null for an item that was never worn.
 */
export async function fetchWearCounts({ userId, token } = {}) {
  if (!API_URL) {
    return sampleWearCounts();
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/usage/wear-counts`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    // Network failure (offline, API down): fetch's own message, e.g. "Failed to fetch", is unclear.
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error(`Could not load wear counts (HTTP ${response.status})`);
  }

  return response.json();
}

export async function fetchDaysSinceLastWorn({ userId, token } = {}) {
  if (!API_URL) {
    return sampleWearCounts();
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/usage/not-worn`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    // Network failure (offline, API down): fetch's own message, e.g. "Failed to fetch", is unclear.
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }
  if (!response.ok) {
    throw new Error(`Could not load days since last worn (HTTP ${response.status})`);
  }

  return response.json();
}

/** Marks an item as worn */
export async function MarkItemAsWorn({ userId, itemId, token } = {}) {
  if (!API_URL) {
    const wear = SAMPLE_WEAR[itemId] ?? {
      wearCount: 0,
      daysSinceLastWorn: 0
    };

    wear.wearCount++;
    wear.daysSinceLastWorn = 0;
    SAMPLE_WEAR[itemId] = wear;
    return;
  }

  const wornOn = toDateOnly(new Date());

  const url = `${API_URL}/api/users/${userId}/usage/mark-worn/${itemId}?wornOn=${wornOn}`;

  let response;

  try {
    response = await fetch(url, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error(
      'Could not reach MyCombo. Check your connection and try again.'
    );
  }

  if (!response.ok) {
    const body = await response.text();
    console.log('API error:', response.status, body);

    throw new Error(
      'Could not mark item as worn (HTTP ${response.status})'
    );
  }

  return response.json();
}

/** Same order as the API: least worn first, then by name, then by id. */
export function sortByWearCount(rows) {
  return [...rows].sort(
    (a, b) =>
      a.wearCount - b.wearCount ||
      (a.name ?? '').localeCompare(b.name ?? '', undefined, { sensitivity: 'base' }) ||
      a.itemId - b.itemId
  );
}

function sampleWearCounts(now = new Date()) {
  const rows = getStoredItems().map((item) => {
    const wear = SAMPLE_WEAR[item.id];
    return {
      itemId: item.id,
      name: item.name ?? null,
      category: item.category,
      colour: item.colour ?? null,
      photoUrl: item.photoUrl ?? null,
      wearCount: wear?.wearCount ?? 0,
      lastWornOn: wear ? toDateOnly(daysBefore(now, wear.daysSinceLastWorn)) : null,
    };
  });
  return sortByWearCount(rows);
}

function daysBefore(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() - days);
  return result;
}

/** Local "YYYY-MM-DD", the format the API uses for DateOnly. */
function toDateOnly(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
