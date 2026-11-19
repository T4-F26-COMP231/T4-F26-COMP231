import { normalizeRole } from '../constants/roles';
import { authHeaders } from './auth';

// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Sample data used until the admin users endpoint (US77) is deployed.
const SAMPLE_USERS = [
  { id: 1, displayName: 'Alex Morgan', email: 'alex@example.com', role: 'User' },
  { id: 2, displayName: 'Sam Lee', email: 'sam@example.com', role: 'Support' },
  { id: 3, displayName: 'Jordan Patel', email: 'jordan@example.com', role: 'Admin' },
  { id: 4, displayName: 'Chris Wong', email: 'chris@example.com', role: 'User' },
];

/**
 * Fetches one page of the user directory (admin only).
 * Each returned user has a normalized `role`: "User", "Support" or "Admin".
 */
export async function fetchUsers({ page = 1, pageSize = 20, token } = {}) {
  if (!API_URL) {
    return { users: SAMPLE_USERS.map(withRole), totalCount: SAMPLE_USERS.length };
  }

  const response = await fetch(
    `${API_URL}/api/admin/users?page=${page}&pageSize=${pageSize}`,
    { headers: authHeaders(token) }
  );
  if (!response.ok) {
    throw new Error(`Could not load users (HTTP ${response.status})`);
  }

  const data = await response.json();
  return {
    users: (data.items ?? []).map(withRole),
    totalCount: data.totalCount ?? 0,
  };
}

function withRole(user) {
  return { ...user, role: normalizeRole(user.role) };
}

// US79 – Sample profiles matching the API's sample data, used until the API URL is configured.
const SAMPLE_PROFILES = {
  1: { permissions: [], preferredStyles: [], totalItems: 7, savedOutfits: 2, openTickets: 0, totalTickets: 0 },
  2: { permissions: ['ViewTickets', 'ReplyToTickets'], preferredStyles: [], totalItems: 0, savedOutfits: 0, openTickets: 0, totalTickets: 0 },
  3: { permissions: ['ViewUsers', 'ManageAccounts', 'EditPermissions'], preferredStyles: [], totalItems: 0, savedOutfits: 0, openTickets: 0, totalTickets: 0 },
  4: { permissions: [], preferredStyles: [], totalItems: 0, savedOutfits: 0, openTickets: 0, totalTickets: 0 },
};
const SAMPLE_MEMBER_SINCE = '2026-11-01T09:00:00Z';

/**
 * US79 – One user's read-only profile (admin only): account details, role, permissions,
 * preferred styles and how much they use the app.
 */
export async function fetchUserProfile({ userId, token }) {
  if (!API_URL) {
    const user = SAMPLE_USERS.find((u) => u.id === userId);
    if (!user) {
      throw new Error('This user no longer exists.');
    }
    return withRole({ ...user, memberSince: SAMPLE_MEMBER_SINCE, ...SAMPLE_PROFILES[userId] });
  }

  let response;
  try {
    response = await fetch(`${API_URL}/api/admin/users/${userId}`, { headers: authHeaders(token) });
  } catch {
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }
  if (response.status === 401 || response.status === 403) {
    throw new Error("You do not have permission to view this user's profile.");
  }
  if (response.status === 404) {
    throw new Error('This user no longer exists.');
  }
  if (!response.ok) {
    throw new Error(`Could not load this user's profile (HTTP ${response.status}).`);
  }

  const data = await response.json();
  return withRole({
    ...data,
    permissions: data.permissions ?? [],
    preferredStyles: data.preferredStyles ?? [],
  });
}
