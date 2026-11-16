import { normalizeRole } from '../constants/roles';

// Base URL of the ASP.NET Core Web API, e.g. set in a .env file:
//   EXPO_PUBLIC_API_URL=https://<your-app-service>.azurewebsites.net
const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Development only, until Entra sign-in is set up (US82): the API needs to know who is
// calling. Set to a staff user id, e.g. EXPO_PUBLIC_DEV_USER_ID=3 (Jordan Patel, User Admin).
const DEV_USER_ID = process.env.EXPO_PUBLIC_DEV_USER_ID;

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

function authHeaders(token) {
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return DEV_USER_ID ? { 'X-User-Id': DEV_USER_ID } : {};
}
