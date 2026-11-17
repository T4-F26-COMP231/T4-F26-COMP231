import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { fetchUsers } from '../api/users';
import PermissionsPanel from './PermissionsPanel';
import RoleBadge from './RoleBadge';

// User directory for the User Admin console.
// US77 – list of all app users; US70 – Role column (User, Support, Admin);
// US82 – tap a user to edit their role and permissions.
export default function UserDirectory() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);

  useEffect(() => {
    fetchUsers()
      .then(({ users }) => setUsers(users))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (selectedUser) {
    return (
      <PermissionsPanel
        user={selectedUser}
        onBack={() => setSelectedUser(null)}
        onSaved={(updated) =>
          setUsers((current) => current.map((u) => (u.id === updated.id ? { ...u, role: updated.role } : u)))
        }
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
      renderItem={({ item }) => <UserRow user={item} onPress={() => setSelectedUser(item)} />}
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
      accessibilityHint="Opens the user's role and permissions"
      testID={`user-row-${user.id}`}
    >
      <Text style={styles.nameCol} numberOfLines={1}>{user.displayName}</Text>
      <Text style={styles.emailCol} numberOfLines={1}>{user.email}</Text>
      <View style={styles.roleCol}>
        <RoleBadge role={user.role} />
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
  },
});
