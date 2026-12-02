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

const OUTFITS_STORAGE_KEY = 'mycombo_saved_outfits';

let memoryOutfits = null;

export function getStoredOutfits() {
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(OUTFITS_STORAGE_KEY);
      if (raw) {
        return JSON.parse(raw);
      }
      window.localStorage.setItem(OUTFITS_STORAGE_KEY, JSON.stringify(SAMPLE_OUTFITS));
      return [...SAMPLE_OUTFITS];
    } catch {
      // fallback
    }
  }
  if (!memoryOutfits) {
    memoryOutfits = [...SAMPLE_OUTFITS];
  }
  return memoryOutfits;
}

export function setStoredOutfits(outfits) {
  memoryOutfits = outfits;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(OUTFITS_STORAGE_KEY, JSON.stringify(outfits));
    } catch {
      // ignore
    }
  }
}

/**
 * Returns the user's saved outfits, newest first. Each outfit has
 * { id, name, tag, createdAt, items: [{ id, name, category, photoUrl }] }.
 */
export async function fetchSavedOutfits({ userId, token } = {}) {
  if (!API_URL) {
    return getStoredOutfits();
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

/**
 * Saves an outfit under a chosen name (US30).
 * Sends { name, tag, itemIds } to POST /api/users/{userId}/outfits.
 */
export async function saveOutfit({ userId, name, tag = null, itemIds = [], items = null, token } = {}) {
  if (!API_URL) {
    const currentOutfits = getStoredOutfits();
    if (currentOutfits.some((o) => o.name.trim().toLowerCase() === name.trim().toLowerCase())) {
      throw new Error('An outfit with this name already exists.');
    }

    const defaultMockItems = [
      { id: 1, name: "White oxford shirt", category: 'Top', photoUrl: null },
      { id: 3, name: "Navy chinos", category: 'Bottom', photoUrl: null },
      { id: 5, name: "Brown loafers", category: 'Footwear', photoUrl: null },
      { id: 7, name: "Brown leather belt", category: 'Accessory', photoUrl: null },
    ];

    const resolvedItems = (items && items.length > 0)
      ? items
      : (itemIds && itemIds.length > 0)
        ? defaultMockItems.filter((i) => itemIds.includes(i.id))
        : defaultMockItems;

    const newOutfit = {
      id: Date.now(),
      name: name.trim(),
      tag: tag ? tag.trim() : null,
      createdAt: new Date().toISOString(),
      items: resolvedItems.length > 0 ? resolvedItems : defaultMockItems,
    };
    const updated = [newOutfit, ...currentOutfits];
    setStoredOutfits(updated);
    return newOutfit;
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/outfits`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ name, tag, itemIds }),
    });
  } catch {
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new Error(errorText || `Could not save outfit (HTTP ${response.status})`);
  }

  return response.json();
}

/**
 * Deletes a saved outfit (US58). Its items stay in the wardrobe.
 * Calls DELETE /api/users/{userId}/outfits/{outfitId}.
 */
export async function deleteOutfit(outfitId, { userId, token } = {}) {
  if (!API_URL) {
    const currentOutfits = getStoredOutfits();
    const updated = currentOutfits.filter((o) => String(o.id) !== String(outfitId));
    setStoredOutfits(updated);
    return { success: true };
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/users/${userId}/outfits/${encodeURIComponent(outfitId)}`, {
      method: 'DELETE',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }

  // 404: the outfit is already gone, so the list is up to date once it is removed.
  if (!response.ok && response.status !== 404) {
    throw new Error(`Could not delete outfit (HTTP ${response.status})`);
  }

  return { success: true };
}

function daysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}
