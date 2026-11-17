// US82 – Read and save a user's role and permissions (User Admin only).
import { normalizeRole } from '../constants/roles';
import { SAMPLE_ROLE_PERMISSIONS } from '../constants/permissions';
import { authHeaders } from './auth';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

// Kept in memory until the API URL is configured, so the panel still works.
const sampleSaved = {
  2: { role: 'Support', permissions: ['ViewTickets', 'ReplyToTickets'] },
  3: { role: 'Admin', permissions: ['ViewUsers', 'ManageAccounts', 'EditPermissions'] },
};

/** The permissions each role can hold, e.g. { Support: ["ViewTickets", "ReplyToTickets"], ... }. */
export async function fetchRolePermissions({ token } = {}) {
  if (!API_URL) {
    return { ...SAMPLE_ROLE_PERMISSIONS };
  }

  const data = await request('/api/admin/permissions', { token }, 'load the permission list');
  return Object.fromEntries(data.map((r) => [normalizeRole(r.role), r.permissions ?? []]));
}

/** A user's saved role and permissions: { role, permissions }. */
export async function fetchUserPermissions({ userId, token }) {
  if (!API_URL) {
    return sampleSaved[userId] ?? { role: 'User', permissions: [] };
  }

  const data = await request(`/api/admin/users/${userId}/permissions`, { token }, "load this user's permissions");
  return { role: normalizeRole(data.role), permissions: data.permissions ?? [] };
}

/** Saves the role and the ticked permissions; unticked ones are revoked. Returns what was saved. */
export async function saveUserPermissions({ userId, role, permissions, token }) {
  if (!API_URL) {
    sampleSaved[userId] = { role, permissions: [...permissions] };
    return sampleSaved[userId];
  }

  const data = await request(
    `/api/admin/users/${userId}/permissions`,
    { token, method: 'PUT', body: { role, permissions } },
    'save the permissions'
  );
  return { role: normalizeRole(data.role), permissions: data.permissions ?? [] };
}

async function request(path, { token, method = 'GET', body }, action) {
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: { ...(body ? { 'Content-Type': 'application/json' } : {}), ...authHeaders(token) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Could not reach MyCombo. Check your connection and try again.');
  }

  if (response.status === 401 || response.status === 403) {
    throw new Error(`You do not have permission to ${action}.`);
  }
  if (!response.ok) {
    // The API explains a rejected change in plain text, e.g. "You cannot remove your own ...".
    const message = (await response.text().catch(() => '')).trim();
    throw new Error(message && !message.startsWith('{') ? message : `Could not ${action} (HTTP ${response.status}).`);
  }
  return response.json();
}
