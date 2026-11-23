import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { fetchUsers } from '../api/users';
import LockedBadge from './LockedBadge';
import PermissionsPanel from './PermissionsPanel';
import RoleBadge from './RoleBadge';
import UserProfilePanel from './UserProfilePanel';

// User directory for the User Admin console.
// US77 – list of all app users; US70 – Role column (User, Support, Admin);
// US79 – tap a user to view their profile; US82 – edit their role and permissions from there;
// US71 – lock their account from there (locked accounts are marked in the list).
export default function UserDirectory() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  // Which panel is open for the selected user: 'profile' (US79) or 'permissions' (US82).
  const [panel, setPanel] = useState('profile');

  useEffect(() => {
    fetchUsers()
      .then(({ users }) => setUsers(users))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (selectedUser && panel === 'permissions') {
    return (
      <PermissionsPanel
        user={selectedUser}
        onBack={() => setPanel('profile')}
        onSaved={(updated) => {
          setUsers((current) => current.map((u) => (u.id === updated.id ? { ...u, role: updated.role } : u)));
          setSelectedUser((current) => ({ ...current, role: updated.role }));
        }}
      />
    );
  }
  if (selectedUser) {
    return (
      // Opening it again (e.g. back from the permissions panel) reloads the profile.
      <UserProfilePanel
        user={selectedUser}
        onBack={() => setSelectedUser(null)}
        onEditPermissions={() => setPanel('permissions')}
        onLockChanged={({ userId, isLocked }) => {
          setUsers((current) => current.map((u) => (u.id === userId ? { ...u, isLocked } : u)));
          setSelectedUser((current) => ({ ...current, isLocked }));
        }}
      />
    );
  }
  if (loading) {
    return <ActivityIndicator style={styles.centered} />;
  }
  if (error) {
    return <Text style={[styles.centered, styles.error]}>{error}</Text>;
  }

  return (
    <FlatList
      data={users}
      keyExtractor={(user) => String(user.id)}
      ListHeaderComponent={HeaderRow}
      stickyHeaderIndices={[0]}
      renderItem={({ item }) => <UserRow user={item} onPress={() => { setPanel('profile'); setSelectedUser(item); }} />}
      ListEmptyComponent={<Text style={styles.empty}>No users found.</Text>}
    />
  );
}

function HeaderRow() {
  return (
    <View style={[styles.row, styles.headerRow]}>
      <Text style={[styles.nameCol, styles.headerText]}>Name</Text>
      <Text style={[styles.emailCol, styles.headerText]}>Email</Text>
      <Text style={[styles.roleCol, styles.headerText]}>Role</Text>
    </View>
  );
}

function UserRow({ user, onPress }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityHint="Opens the user's profile"
      testID={`user-row-${user.id}`}
    >
      <Text style={styles.nameCol} numberOfLines={1}>{user.displayName}</Text>
      <Text style={styles.emailCol} numberOfLines={1}>{user.email}</Text>
      <View style={styles.roleCol}>
        <RoleBadge role={user.role} />
        {user.isLocked && <LockedBadge />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    textAlign: 'center',
    marginTop: 40,
  },
  error: {
    color: '#B42318',
  },
  empty: {
    textAlign: 'center',
    padding: 24,
    color: '#667085',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D0D5DD',
    backgroundColor: '#fff',
  },
  rowPressed: {
    backgroundColor: '#F2F4F7',
  },
  headerRow: {
    backgroundColor: '#F9FAFB',
  },
  headerText: {
    fontWeight: '700',
    color: '#344054',
  },
  nameCol: {
    flex: 3,
    paddingRight: 8,
  },
  emailCol: {
    flex: 4,
    paddingRight: 8,
    color: '#475467',
  },
  roleCol: {
    flex: 2,
    gap: 4,
  },
});
