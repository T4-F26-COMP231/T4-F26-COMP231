import { StyleSheet, Text, View } from 'react-native';

import { ROLES } from '../constants/roles';

// US70 – Coloured label for a user's role so staff accounts stand out.
const ROLE_COLORS = {
  [ROLES.ADMIN]: { background: '#FDE2E1', text: '#B42318' },
  [ROLES.SUPPORT]: { background: '#E0EAFF', text: '#1D4ED8' },
  [ROLES.USER]: { background: '#EEF0F2', text: '#475467' },
};
const UNKNOWN_COLORS = { background: '#FFF4E5', text: '#B54708' };

export default function RoleBadge({ role }) {
  const colors = ROLE_COLORS[role] ?? UNKNOWN_COLORS;

  return (
    <View
      style={[styles.badge, { backgroundColor: colors.background }]}
      accessibilityLabel={`Role: ${role}`}
    >
      <Text style={[styles.text, { color: colors.text }]}>{role}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
