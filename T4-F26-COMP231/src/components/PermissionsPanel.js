// US82 – Edit a user's permissions (TSK01): role and permission checkboxes,
// saved through the API from TSK02 (PUT /api/admin/users/{id}/permissions).

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { DEV_USER_ID } from '../api/auth';
import {
  fetchRolePermissions,
  fetchUserPermissions,
  saveUserPermissions,
} from '../api/permissions';
import { PERMISSIONS, PERMISSION_INFO } from '../constants/permissions';
import { ROLES } from '../constants/roles';
import RoleBadge from './RoleBadge';

const ROLE_OPTIONS = [
  { role: ROLES.USER, label: 'Regular User' },
  { role: ROLES.SUPPORT, label: 'Support' },
  { role: ROLES.ADMIN, label: 'User Admin' },
];

/**
 * Permissions to tick after the role changes: going back to the saved role restores the
 * saved permissions; any other role starts with everything that role can hold.
 */
export function permissionsAfterRoleChange(role, saved, rolePermissions) {
  return role === saved.role ? [...saved.permissions] : [...(rolePermissions[role] ?? [])];
}

/** Ticks the permission if it is unticked, or unticks it if it is ticked. */
export function togglePermission(checked, permission) {
  return checked.includes(permission)
    ? checked.filter((p) => p !== permission)
    : [...checked, permission];
}

/** True when the role or the ticked permissions differ from what is saved. */
export function hasChanges(role, checked, saved) {
  return (
    role !== saved.role ||
    checked.length !== saved.permissions.length ||
    checked.some((p) => !saved.permissions.includes(p))
  );
}

export default function PermissionsPanel({ user, onBack, onSaved, currentUserId = Number(DEV_USER_ID) }) {
  const [rolePermissions, setRolePermissions] = useState({});
  const [saved, setSaved] = useState(null);
  const [role, setRole] = useState(user.role);
  const [checked, setChecked] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const [saving, setSaving] = useState(false);
  // { type: 'success' | 'error', text } shown under the Save button.
  const [status, setStatus] = useState(null);

  // An admin cannot remove their own access to this screen (the API rejects it too).
  const isSelf = user.id === currentUserId;

  const load = () => {
    setLoadError(null);
    setSaved(null);
    Promise.all([fetchRolePermissions(), fetchUserPermissions({ userId: user.id })])
      .then(([catalog, current]) => {
        setRolePermissions(catalog);
        setSaved(current);
        setRole(current.role);
        setChecked(current.permissions);
      })
      .catch((err) => setLoadError(err.message));
  };

  useEffect(load, [user.id]);

  if (loadError) {
    return (
      <Panel user={user} onBack={onBack}>
        <Text style={[styles.status, styles.error]}>{loadError}</Text>
        <Pressable style={styles.secondaryButton} onPress={load} accessibilityRole="button">
          <Text style={styles.secondaryButtonText}>Try again</Text>
        </Pressable>
      </Panel>
    );
  }
  if (!saved) {
    return (
      <Panel user={user} onBack={onBack}>
        <ActivityIndicator style={styles.loading} />
      </Panel>
    );
  }

  const available = rolePermissions[role] ?? [];
  const changed = hasChanges(role, checked, saved);

  const handleRolePress = (newRole) => {
    setRole(newRole);
    setChecked(permissionsAfterRoleChange(newRole, saved, rolePermissions));
    setStatus(null);
  };

  const handlePermissionPress = (permission) => {
    setChecked((current) => togglePermission(current, permission));
    setStatus(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      // Send only permissions the chosen role can hold, in the catalog's order.
      const permissions = available.filter((p) => checked.includes(p));
      const result = await saveUserPermissions({ userId: user.id, role, permissions });
      setSaved(result);
      setRole(result.role);
      setChecked(result.permissions);
      setStatus({ type: 'success', text: "Permissions saved. They apply from the user's next action." });
      onSaved?.({ ...user, role: result.role });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Panel user={{ ...user, role: saved.role }} onBack={onBack}>
      <Text style={styles.sectionTitle}>Role</Text>
      <View style={styles.roleRow} accessibilityRole="radiogroup">
        {ROLE_OPTIONS.map((option) => {
          const selected = role === option.role;
          const disabled = isSelf && option.role !== saved.role;
          return (
            <Pressable
              key={option.role}
              style={[styles.roleOption, selected && styles.roleOptionSelected, disabled && styles.disabled]}
              onPress={() => handleRolePress(option.role)}
              disabled={disabled || saving}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected, disabled }}
              testID={`role-${option.role}`}
            >
              <Text style={[styles.roleText, selected && styles.roleTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sectionTitle}>Permissions</Text>
      {available.length === 0 ? (
        <Text style={styles.hint}>Regular users have no staff permissions.</Text>
      ) : (
        <View style={styles.permissionList}>
          {available.map((permission, index) => {
            const isChecked = checked.includes(permission);
            const locked = isSelf && permission === PERMISSIONS.EDIT_PERMISSIONS && isChecked;
            const info = PERMISSION_INFO[permission] ?? { label: permission, description: '' };
            return (
              <Pressable
                key={permission}
                style={[styles.permissionRow, index === available.length - 1 && styles.lastRow, locked && styles.disabled]}
                onPress={() => handlePermissionPress(permission)}
                disabled={locked || saving}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isChecked, disabled: locked }}
                accessibilityLabel={info.label}
                testID={`permission-${permission}`}
              >
                <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                  {isChecked && <Text style={styles.checkmark}>✓</Text>}
                </View>
                <View style={styles.permissionText}>
                  <Text style={styles.permissionLabel}>{info.label}</Text>
                  {!!info.description && <Text style={styles.permissionDescription}>{info.description}</Text>}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
      {isSelf && (
        <Text style={styles.hint}>
          You can't change your own role or remove your own "Edit permissions" permission.
        </Text>
      )}

      <Pressable
        style={[styles.saveButton, (!changed || saving) && styles.saveButtonDisabled]}
        onPress={handleSave}
        disabled={!changed || saving}
        accessibilityRole="button"
        accessibilityState={{ disabled: !changed || saving }}
      >
        {saving ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.saveButtonText}>Save changes</Text>}
      </Pressable>
      {status && (
        <Text style={[styles.status, status.type === 'error' ? styles.error : styles.success]}>
          {status.text}
        </Text>
      )}
    </Panel>
  );
}

function Panel({ user, onBack, children }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.back}>‹ Users</Text>
        </Pressable>
        <Text style={styles.title}>Edit permissions</Text>
      </View>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.userCard}>
          <View style={styles.userText}>
            <Text style={styles.userName} numberOfLines={1}>{user.displayName}</Text>
            <Text style={styles.userEmail} numberOfLines={1}>{user.email}</Text>
          </View>
          <RoleBadge role={user.role} />
        </View>
        {children}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#D0D5DD',
  },
  back: {
    color: '#475467',
    fontSize: 15,
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#101828',
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  loading: {
    marginTop: 32,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#F9FAFB',
    marginBottom: 20,
  },
  userText: {
    flex: 1,
    minWidth: 0,
    marginRight: 8,
  },
  userName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#101828',
  },
  userEmail: {
    color: '#475467',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#344054',
    marginBottom: 8,
  },
  roleRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 20,
  },
  roleOption: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 10,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    alignItems: 'center',
  },
  roleOptionSelected: {
    backgroundColor: '#222222',
    borderColor: '#222222',
  },
  roleText: {
    fontSize: 13,
    color: '#344054',
    textAlign: 'center',
  },
  roleTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  permissionList: {
    borderWidth: 1,
    borderColor: '#EAECF0',
    borderRadius: 10,
    marginBottom: 12,
  },
  permissionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EAECF0',
  },
  lastRow: {
    borderBottomWidth: 0,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: '#98A2B3',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  checkboxChecked: {
    backgroundColor: '#222222',
    borderColor: '#222222',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  permissionText: {
    flex: 1,
    minWidth: 0,
  },
  permissionLabel: {
    fontSize: 15,
    color: '#101828',
  },
  permissionDescription: {
    fontSize: 13,
    color: '#667085',
    marginTop: 2,
  },
  hint: {
    color: '#667085',
    marginBottom: 12,
  },
  disabled: {
    opacity: 0.5,
  },
  saveButton: {
    marginTop: 8,
    backgroundColor: '#222222',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#98A2B3',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D0D5DD',
  },
  secondaryButtonText: {
    color: '#344054',
    fontWeight: '600',
  },
  status: {
    marginTop: 12,
    textAlign: 'center',
  },
  success: {
    color: '#067647',
  },
  error: {
    color: '#B42318',
  },
});
