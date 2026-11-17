// Who is calling the API.
//
// Development only, until Entra sign-in is set up (US82): the API needs to know who is
// calling. Set to a staff user id, e.g. EXPO_PUBLIC_DEV_USER_ID=3 (Jordan Patel, User Admin).
export const DEV_USER_ID = process.env.EXPO_PUBLIC_DEV_USER_ID;

/** Headers that identify the caller: a Bearer token if given, else the dev X-User-Id header. */
export function authHeaders(token) {
  if (token) {
    return { Authorization: `Bearer ${token}` };
  }
  return DEV_USER_ID ? { 'X-User-Id': DEV_USER_ID } : {};
}
