// US70 – The three account roles shown in the user directory.
// "Support" and "Admin" are staff roles; "User" is a Regular User.

export const ROLES = {
  USER: 'User',
  SUPPORT: 'Support',
  ADMIN: 'Admin',
};

// ASP.NET Core serializes enums as numbers unless JsonStringEnumConverter is
// registered, so accept both forms: 0/1/2 or "User"/"Support"/"Admin".
const ROLE_BY_NUMBER = [ROLES.USER, ROLES.SUPPORT, ROLES.ADMIN];

export function normalizeRole(rawRole) {
  if (typeof rawRole === 'number') {
    return ROLE_BY_NUMBER[rawRole] ?? 'Unknown';
  }
  if (typeof rawRole === 'string') {
    const match = Object.values(ROLES).find(
      (role) => role.toLowerCase() === rawRole.trim().toLowerCase()
    );
    return match ?? 'Unknown';
  }
  return 'Unknown';
}

export function isStaffRole(role) {
  return role === ROLES.SUPPORT || role === ROLES.ADMIN;
}
