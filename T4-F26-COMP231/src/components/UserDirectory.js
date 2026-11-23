import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { fetchUsers } from '../api/users';
import LockedBadge from './LockedBadge';
import PermissionsPanel from './PermissionsPanel';
import RoleBadge from './RoleBadge';
import UserProfilePanel from './UserProfilePanel';

const PAGE_SIZE = 20;

// User directory for the User Admin console.
// US77 – list of all app users; US70 – Role column (User, Support, Admin);
// US79 – tap a user to view their profile; US82 – edit their role and permissions from there;
// US71 – lock their account from there (locked accounts are marked in the list).
export default function UserDirectory() {
  const [users, setUsers] = useState([]);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedUser, setSelectedUser] = useState(null);
  // Which panel is open for the selected user: 'profile' (US79) or 'permissions' (US82).
  const [panel, setPanel] = useState('profile');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    fetchUsers({ page, pageSize: PAGE_SIZE })
      .then((data) => {
        if (active) {
          setUsers(data.users);
          setTotalCount(data.totalCount ?? 0);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [page]);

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
  if (loading && users.length === 0) {
    return <ActivityIndicator style={styles.centered} />;
  }
  if (error && users.length === 0) {
    return <Text style={[styles.centered, styles.error]}>{error}</Text>;
  }

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const isPrevDisabled = page <= 1 || loading;
  const isNextDisabled = page >= totalPages || loading;

  return (
    <View style={styles.container}>
      <FlatList
        data={users}
        keyExtractor={(user) => String(user.id)}
        ListHeaderComponent={HeaderRow}
        stickyHeaderIndices={[0]}
        renderItem={({ item }) => <UserRow user={item} onPress={() => { setPanel('profile'); setSelectedUser(item); }} />}
        ListEmptyComponent={<Text style={styles.empty}>No users found.</Text>}
        style={styles.list}
      />
      <View style={styles.paginationContainer} testID="pagination-controls">
        <Pressable
          style={({ pressed }) => [
            styles.pageButton,
            isPrevDisabled && styles.pageButtonDisabled,
            pressed && !isPrevDisabled && styles.pageButtonPressed,
          ]}
          onPress={() => setPage((p) => Math.max(1, p - 1))}
          disabled={isPrevDisabled}
          accessibilityRole="button"
          accessibilityLabel="Previous page"
          testID="prev-page-button"
        >
          <Text style={[styles.pageButtonText, isPrevDisabled && styles.pageButtonTextDisabled]}>
            Previous
          </Text>
        </Pressable>

        <View style={styles.pageIndicatorContainer}>
          <Text style={styles.pageIndicator} testID="page-indicator">
            Page {page} of {totalPages}
          </Text>
          {totalCount > 0 && (
            <Text style={styles.totalUsersText} testID="total-users-count">
              {totalCount} {totalCount === 1 ? 'user' : 'users'}
            </Text>
          )}
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.pageButton,
            isNextDisabled && styles.pageButtonDisabled,
            pressed && !isNextDisabled && styles.pageButtonPressed,
          ]}
          onPress={() => setPage((p) => Math.min(totalPages, p + 1))}
          disabled={isNextDisabled}
          accessibilityRole="button"
          accessibilityLabel="Next page"
          testID="next-page-button"
        >
          <Text style={[styles.pageButtonText, isNextDisabled && styles.pageButtonTextDisabled]}>
            Next
          </Text>
        </Pressable>
      </View>
    </View>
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
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  list: {
    flex: 1,
  },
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
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#D0D5DD',
    backgroundColor: '#FFFFFF',
  },
  pageButton: {
    minHeight: 44,
    minWidth: 84,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    backgroundColor: '#FFFFFF',
  },
  pageButtonDisabled: {
    borderColor: '#EAECF0',
    backgroundColor: '#F9FAFB',
  },
  pageButtonPressed: {
    backgroundColor: '#F2F4F7',
  },
  pageButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#344054',
  },
  pageButtonTextDisabled: {
    color: '#98A2B3',
  },
  pageIndicatorContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageIndicator: {
    fontSize: 13,
    fontWeight: '600',
    color: '#344054',
  },
  totalUsersText: {
    fontSize: 11,
    color: '#667085',
    marginTop: 2,
  },
});
