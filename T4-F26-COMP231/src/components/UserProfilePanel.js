// US79 – View a user's profile (TSK01): read-only profile for the User Admin console,
// loaded from GET /api/admin/users/{id} (TSK02).

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { fetchUserProfile } from '../api/users';
import { PERMISSION_INFO } from '../constants/permissions';
import { STYLE_LABELS } from '../constants/styles';
import RoleBadge from './RoleBadge';

/** "1 Nov 2026" from an ISO date, or "Unknown" if it cannot be read. */
export function formatMemberSince(isoDate) {
  const date = new Date(isoDate);
  if (!isoDate || Number.isNaN(date.getTime())) {
    return 'Unknown';
  }
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** "None", "2 (1 open)" or "3 (none open)". */
export function ticketSummary(open, total) {
  if (!total) {
    return 'None';
  }
  return `${total} (${open ? `${open} open` : 'none open'})`;
}

/** "AM" for "Alex Morgan"; the first letter for a single name. */
export function initials(name) {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return '?';
  }
  const letters = parts.length === 1 ? parts[0][0] : parts[0][0] + parts[parts.length - 1][0];
  return letters.toUpperCase();
}

export default function UserProfilePanel({ user, onBack, onEditPermissions }) {
  const [profile, setProfile] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    setProfile(null);
    fetchUserProfile({ userId: user.id })
      .then(setProfile)
      .catch((err) => setError(err.message));
  };

  useEffect(load, [user.id]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8}>
          <Text style={styles.back}>‹ Users</Text>
        </Pressable>
        <Text style={styles.title}>User profile</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {/* Shown straight away from the directory row while the rest loads. */}
        <View style={styles.userCard} testID="profile-summary">
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials(profile?.displayName ?? user.displayName)}</Text>
          </View>
          <View style={styles.userText}>
            <Text style={styles.userName} numberOfLines={1}>{profile?.displayName ?? user.displayName}</Text>
            <Text style={styles.userEmail} numberOfLines={1}>{profile?.email ?? user.email}</Text>
          </View>
          <RoleBadge role={profile?.role ?? user.role} />
        </View>

        {error ? (
          <>
            <Text style={[styles.status, styles.error]}>{error}</Text>
            <Pressable style={styles.secondaryButton} onPress={load} accessibilityRole="button">
              <Text style={styles.secondaryButtonText}>Try again</Text>
            </Pressable>
          </>
        ) : !profile ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <ProfileDetails profile={profile} onEditPermissions={onEditPermissions} />
        )}
      </ScrollView>
    </View>
  );
}

function ProfileDetails({ profile, onEditPermissions }) {
  const styleNames = profile.preferredStyles.map((s) => STYLE_LABELS[s] ?? s);
  const permissionNames = profile.permissions.map((p) => PERMISSION_INFO[p]?.label ?? p);

  return (
    <>
      <Section title="Account">
        <Field label="User ID" value={String(profile.id)} />
        <Field label="Member since" value={formatMemberSince(profile.memberSince)} last />
      </Section>

      <Section title="Activity">
        <Field label="Wardrobe items" value={String(profile.totalItems)} testID="profile-total-items" />
        <Field label="Saved outfits" value={String(profile.savedOutfits)} testID="profile-saved-outfits" />
        <Field label="Support tickets" value={ticketSummary(profile.openTickets, profile.totalTickets)} last />
      </Section>

      <Section title="Preferred styles">
        <Text style={styles.listText}>{styleNames.length ? styleNames.join(', ') : 'None chosen'}</Text>
      </Section>

      <Section title="Staff permissions">
        {permissionNames.length ? (
          permissionNames.map((name) => (
            <Text key={name} style={styles.listText}>• {name}</Text>
          ))
        ) : (
          <Text style={styles.listText}>No staff permissions</Text>
        )}
      </Section>

      {onEditPermissions && (
        <Pressable
          style={({ pressed }) => [styles.secondaryButton, styles.fullWidth, pressed && styles.pressed]}
          onPress={onEditPermissions}
          accessibilityRole="button"
          testID="edit-permissions"
        >
          <Text style={styles.secondaryButtonText}>Edit role and permissions</Text>
        </Pressable>
      )}
    </>
  );
}

function Section({ title, children }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

function Field({ label, value, last, testID }) {
  return (
    <View style={[styles.field, last && styles.lastField]} testID={testID}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={styles.fieldValue} numberOfLines={1}>{value}</Text>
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
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#363636',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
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
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#344054',
    marginBottom: 8,
  },
  sectionBody: {
    borderWidth: 1,
    borderColor: '#EAECF0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  field: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#EAECF0',
  },
  lastField: {
    borderBottomWidth: 0,
  },
  fieldLabel: {
    color: '#475467',
    marginRight: 12,
  },
  fieldValue: {
    flexShrink: 1,
    color: '#101828',
    fontWeight: '600',
  },
  listText: {
    color: '#101828',
    paddingVertical: 8,
  },
  secondaryButton: {
    alignSelf: 'center',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D0D5DD',
  },
  fullWidth: {
    alignSelf: 'stretch',
    alignItems: 'center',
    paddingVertical: 14,
  },
  pressed: {
    backgroundColor: '#F2F4F7',
  },
  secondaryButtonText: {
    color: '#344054',
    fontWeight: '600',
  },
  status: {
    marginTop: 12,
    marginBottom: 12,
    textAlign: 'center',
  },
  error: {
    color: '#B42318',
  },
});
