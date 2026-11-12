// US07 – Read and save the user's preferred styles.
//
// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Kept in memory until the API URL is configured, so the Account screen still works.
let sampleStyles = [];

/** Returns the user's preferred styles, e.g. ["SmartCasual", "Classic"]. */
export async function getPreferredStyles({ userId, token } = {}) {
  if (!API_URL) {
    return [...sampleStyles];
  }

  const response = await fetch(`${API_URL}/api/users/${userId}/preferred-styles`, {
    headers: authHeaders(token),
  });
  if (!response.ok) {
    throw new Error(`Could not load preferred styles (HTTP ${response.status})`);
  }

  const data = await response.json();
  return data.styles ?? [];
}

/**
 * Saves the user's preferred styles ("Save preferences" button).
 * Replaces any saved styles; an empty array clears them. Returns the saved styles.
 */
export async function savePreferredStyles({ userId, styles, token }) {
  if (!API_URL) {
    sampleStyles = [...new Set(styles)];
    return [...sampleStyles];
  }

  const response = await fetch(`${API_URL}/api/users/${userId}/preferred-styles`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({ styles }),
  });
  if (!response.ok) {
    throw new Error(`Could not save preferred styles (HTTP ${response.status})`);
  }

  const data = await response.json();
  return data.styles ?? [];
}

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {};
}
