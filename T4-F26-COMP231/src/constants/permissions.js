// US82 – Staff permissions, matching the API's Permission enum.
import { ROLES } from './roles';

export const PERMISSIONS = {
  VIEW_USERS: 'ViewUsers',
  MANAGE_ACCOUNTS: 'ManageAccounts',
  EDIT_PERMISSIONS: 'EditPermissions',
  VIEW_TICKETS: 'ViewTickets',
  REPLY_TO_TICKETS: 'ReplyToTickets',
};

// Label and short description shown next to each checkbox.
export const PERMISSION_INFO = {
  [PERMISSIONS.VIEW_USERS]: { label: 'View users', description: 'Open the user directory and profiles.' },
  [PERMISSIONS.MANAGE_ACCOUNTS]: { label: 'Manage accounts', description: 'Lock and unlock user accounts.' },
  [PERMISSIONS.EDIT_PERMISSIONS]: { label: 'Edit permissions', description: "Change users' roles and permissions." },
  [PERMISSIONS.VIEW_TICKETS]: { label: 'View support tickets', description: 'See the support ticket queue.' },
  [PERMISSIONS.REPLY_TO_TICKETS]: { label: 'Reply to support tickets', description: 'Answer users who asked for help.' },
};

// Used until the API is configured; the API's GET /api/admin/permissions is the source of truth.
export const SAMPLE_ROLE_PERMISSIONS = {
  [ROLES.USER]: [],
  [ROLES.SUPPORT]: [PERMISSIONS.VIEW_TICKETS, PERMISSIONS.REPLY_TO_TICKETS],
  [ROLES.ADMIN]: [PERMISSIONS.VIEW_USERS, PERMISSIONS.MANAGE_ACCOUNTS, PERMISSIONS.EDIT_PERMISSIONS],
};
