// US02 – Wardrobe summary and account shortcut on the Home Dashboard (TSK02).

import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { fetchDashboardSummary } from '../api/dashboard';

// TODO: use the signed-in user once Microsoft Entra External ID sign-in is configured.
// User 1 is Alex Morgan in the API's sample data.
const CURRENT_USER_ID = 1;

const CATEGORY_LABELS = {
  Top: 'Tops',
  Bottom: 'Bottoms',
  Footwear: 'Footwear',
  Accessory: 'Accessories',
};

/** "1 item", "7 items". */
export function countLabel(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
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

export default function WardrobeSummary({ onNavigate, userId = CURRENT_USER_ID }) {
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    fetchDashboardSummary({ userId })
      .then(setSummary)
      .catch((err) => setError(err.message));
  };

  useEffect(load, [userId]);

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>{error}</Text>
        <Pressable style={styles.retry} onPress={load} accessibilityRole="button">
          <Text style={styles.retryText}>Try again</Text>
        </Pressable>
      </View>
    );
  }
  if (!summary) {
    return (
      <View style={styles.container}>
        <ActivityIndicator style={styles.loading} />
      </View>
    );
  }

  const go = (tab) => () => onNavigate?.(tab);

  return (
    <View style={styles.container}>
      <Pressable
        style={({ pressed }) => [styles.card, pressed && styles.pressed]}
        onPress={go('wardrobe')}
        accessibilityRole="button"
        accessibilityLabel={`My wardrobe, ${countLabel(summary.totalItems, 'item')}. Opens your wardrobe.`}
        testID="wardrobe-summary"
      >
        <View style={styles.cardHeader}>
          <Text style={styles.cardTitle}>My wardrobe</Text>
          <Text style={styles.chevron}>›</Text>
        </View>
        <Text style={styles.total}>{countLabel(summary.totalItems, 'item')}</Text>
        {summary.totalItems === 0 ? (
          <Text style={styles.hint}>Add your first item to start getting outfit suggestions.</Text>
        ) : (
          <View style={styles.categories}>
            {summary.itemsByCategory.map(({ category, count }) => (
              <View key={category} style={styles.category}>
                <Text style={styles.categoryCount}>{count}</Text>
                <Text style={styles.categoryLabel} numberOfLines={1}>
                  {CATEGORY_LABELS[category] ?? category}
                </Text>
              </View>
            ))}
          </View>
        )}
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={go('outfits')}
        accessibilityRole="button"
        testID="saved-outfits-shortcut"
      >
        <Text style={styles.rowText}>Saved outfits</Text>
        <Text style={styles.rowValue}>{summary.savedOutfits}</Text>
        <Text style={styles.chevron}>›</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
        onPress={go('account')}
        accessibilityRole="button"
        accessibilityLabel={`My account, ${summary.displayName}, ${summary.email}`}
        testID="account-shortcut"
      >
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials(summary.displayName)}</Text>
        </View>
        <View style={styles.accountText}>
          <Text style={styles.accountName} numberOfLines={1}>{summary.displayName}</Text>
          <Text style={styles.accountEmail} numberOfLines={1}>{summary.email}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '90%',
    alignSelf: 'center',
    marginTop: 20,
    marginBottom: 24,
    gap: 10,
  },
  loading: {
    marginVertical: 24,
  },
  card: {
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 6,
    padding: 14,
    backgroundColor: '#FFFFFF',
  },
  pressed: {
    backgroundColor: '#F5F5F5',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#363636',
  },
  total: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#222222',
    marginTop: 4,
  },
  hint: {
    marginTop: 6,
    color: '#666666',
  },
  categories: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 6,
  },
  category: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 6,
    backgroundColor: '#F5F5F5',
  },
  categoryCount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#222222',
  },
  categoryLabel: {
    fontSize: 12,
    color: '#666666',
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DDDDDD',
    borderRadius: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: '#FFFFFF',
  },
  rowText: {
    flex: 1,
    fontSize: 14,
    fontWeight: 'bold',
    color: '#363636',
  },
  rowValue: {
    fontSize: 14,
    color: '#666666',
    marginRight: 8,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#363636',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  accountText: {
    flex: 1,
    minWidth: 0,
  },
  accountName: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#363636',
  },
  accountEmail: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
  },
  chevron: {
    fontSize: 22,
    color: '#999999',
    marginLeft: 4,
  },
  error: {
    color: '#B42318',
    textAlign: 'center',
  },
  retry: {
    alignSelf: 'center',
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#363636',
  },
  retryText: {
    fontWeight: 'bold',
    color: '#363636',
  },
});
