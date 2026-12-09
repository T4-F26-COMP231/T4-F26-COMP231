// US53 – As a Wardrobe Optimizer, I want to see how many times each item has been worn so
// that I know which pieces I rely on.
// TSK02: the worn-count list, opened with the Usage button on the Wardrobe tab.
// Items are listed from least to most worn (the API sorts them).
// US61 – TSK01: Filter button and menu for most-worn items.
// US61 – TSK02: Most-worn lists the 10 most-worn items, most worn first.

import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { fetchWearCounts, fetchDaysSinceLastWorn } from '../api/usage';

// TODO: use the signed-in user once Microsoft Entra External ID sign-in is configured.
// User 1 is Alex Morgan in the API's sample data.
const CURRENT_USER_ID = 1;

const FILTER_OPTIONS = [
  { key: 'all', label: 'All items' },
  { key: 'most-worn', label: 'Most-worn (Top 10)' },
  { key: '30-days', label: 'Not worn in 30 days or more' },
];

// US61 – TSK02: the most-worn items, most worn first.
// Items never worn are left out.
// Items worn the same number of times are sorted by name.
function mostWornItems(rows, limit = 10) {
  return rows
    .filter((row) => row.wearCount > 0)
    .sort(
      (a, b) =>
        b.wearCount - a.wearCount ||
        (a.name ?? '').localeCompare(b.name ?? '', undefined, { sensitivity: 'base' }) ||
        a.itemId - b.itemId
    )
    .slice(0, limit);
}

/** "3 times", "1 time", "Never worn". */
export function formatWearCount(count) {
  if (!count) {
    return 'Never worn';
  }
  return `${count} ${count === 1 ? 'time' : 'times'}`;
}

/**
 * "Last worn Nov 24" (adds the year if it is not this year) from the API's "YYYY-MM-DD".
 * Parsed as a local date: new Date("2026-11-24") would be UTC and show Nov 23 in Canada.
 */
export function formatLastWorn(dateOnly, now = new Date()) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnly ?? '');
  if (!match) {
    return null;
  }
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  const options = { month: 'short', day: 'numeric' };
  if (date.getFullYear() !== now.getFullYear()) {
    options.year = 'numeric';
  }
  return `Last worn ${date.toLocaleDateString('en-CA', options)}`;
}

export default function WornCountList({ userId = CURRENT_USER_ID, onBack }) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [filter, setFilter] = useState('all');
  const [showFilterMenu, setShowFilterMenu] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      if (filter === '30-days') {
            setRows(await fetchDaysSinceLastWorn({ userId }));
        } else if (filter === 'most-worn') {
            setRows(mostWornItems(await fetchWearCounts({ userId })));
        } else {
            setRows(await fetchWearCounts({ userId }));
        }
    } catch (err) {
      setError(err.message);
    }
  }, [userId, filter]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleRetry = async () => {
    setLoading(true);
    await load();
    setLoading(false);
  };

  return (
    <View style={styles.container} testID="worn-count-screen">
      <View style={styles.topRow}>
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel="Back to wardrobe"
          testID="usage-back-button"
          style={({ pressed }) => pressed && styles.pressed}
        >
          <Text style={styles.backText}>‹ Back to wardrobe</Text>
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator style={styles.centered} />
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.error}>{error}</Text>
          <Pressable
            onPress={handleRetry}
            accessibilityRole="button"
            style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={rows}
          keyExtractor={(row) => String(row.itemId)}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListHeaderComponent={
            <View style={styles.titleRow}>
              <View style={styles.titleBox}>
                <Text style={styles.title} accessibilityRole="header">Wardrobe usage</Text>
                <Text style={styles.subtitle}>
                  {filter === 'most-worn'
                    ? 'Top 10 by wear count, most worn first'
                    : 'Times each item has been worn, least worn first'}
                </Text>
              </View>

              <Pressable
                onPress={() => setShowFilterMenu(true)}
                accessibilityRole="button"
                accessibilityLabel={`Filter: ${FILTER_OPTIONS.find((o) => o.key === filter)?.label ?? 'All items'}`}
                testID="usage-filter-button"
                style={({ pressed }) => [
                  styles.filterButton,
                  filter !== 'all' && styles.filterButtonActive,
                  pressed && styles.pressed,
                ]}
              >
                <Text
                  style={[
                    styles.filterButtonText,
                    filter !== 'all' && styles.filterButtonTextActive,
                  ]}
                >
                  {filter === 'most-worn' ? 'Most-worn ▾' : filter === '30-days' ? 'Not worn in 30 days or more ▾' : 'Filter ▾'}
                </Text>
              </Pressable>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>
                {filter === 'most-worn' ? 'No worn items yet' : 'No items yet'}
              </Text>
              <Text style={styles.emptyText}>
                {filter === 'most-worn'
                  ? 'Mark an outfit as worn to see your most-worn items here.'
                  : 'Add items to your wardrobe and log what you wear to see how often you wear each one.'}
              </Text>
            </View>
          }
          renderItem={({ item }) => <WornCountRow row={item} />}
        />
      )}

      <Modal
        visible={showFilterMenu}
        transparent
        animationType="fade"
        onRequestClose={() => setShowFilterMenu(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setShowFilterMenu(false)}
            accessibilityRole="button"
            accessibilityLabel="Close filter menu"
          />

          <View style={styles.modalContent} testID="usage-filter-menu">
            <Text style={styles.modalTitle}>Filter usage</Text>

            {FILTER_OPTIONS.map((option) => {
              const selected = filter === option.key;
              return (
                <Pressable
                  key={option.key}
                  style={({ pressed }) => [styles.option, pressed && styles.pressed]}
                  onPress={() => {
                    setFilter(option.key);
                    setShowFilterMenu(false);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  testID={`filter-option-${option.key}`}
                >
                  <Text style={styles.optionText}>{option.label}</Text>
                  {selected ? <Text style={styles.checkmark}>✓</Text> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function WornCountRow({ row }) {
  const name = row.name || 'Unnamed item';
  const details = [row.category, row.colour].filter(Boolean).join(' · ');
  const lastWorn = formatLastWorn(row.lastWornOn);
  const count = formatWearCount(row.wearCount);

  return (
    <View
      style={styles.row}
      testID={`worn-count-row-${row.itemId}`}
      accessible
      accessibilityLabel={[name, details, count, lastWorn].filter(Boolean).join(', ')}
    >
      <View style={styles.tile}>
        {row.photoUrl ? (
          <Image source={{ uri: row.photoUrl }} style={styles.tilePhoto} />
        ) : (
          <Text style={styles.tileText} numberOfLines={2}>{row.category}</Text>
        )}
      </View>

      <View style={styles.rowText}>
        <Text style={styles.name} numberOfLines={1}>{name}</Text>
        {details ? <Text style={styles.meta} numberOfLines={1}>{details}</Text> : null}
        {lastWorn ? <Text style={styles.meta}>{lastWorn}</Text> : null}
      </View>

      <View style={[styles.countBadge, !row.wearCount && styles.countBadgeNever]}>
        {row.wearCount ? (
          <>
            <Text style={styles.countNumber} testID={`worn-count-${row.itemId}`}>{row.wearCount}</Text>
            <Text style={styles.countLabel}>{row.wearCount === 1 ? 'time' : 'times'}</Text>
          </>
        ) : (
          <Text style={styles.neverText} testID={`worn-count-${row.itemId}`}>Never worn</Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topRow: {
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  backText: {
    fontSize: 14,
    color: '#333333',
    paddingVertical: 6,
  },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  error: {
    color: '#B42318',
    textAlign: 'center',
    marginBottom: 12,
  },
  retryButton: {
    height: 44,
    paddingHorizontal: 24,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#222222',
    justifyContent: 'center',
  },
  retryText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222222',
  },
  pressed: {
    opacity: 0.7,
  },
  list: {
    paddingHorizontal: 20,
    paddingBottom: 30,
    flexGrow: 1,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 6,
    paddingBottom: 12,
  },
  titleBox: {
    flex: 1,
    minWidth: 180,
  },
  filterButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#222222',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#222222',
  },
  filterButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#222222',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
  },
  subtitle: {
    fontSize: 13,
    color: '#666666',
    marginTop: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  tile: {
    width: 48,
    height: 48,
    backgroundColor: '#E8E8E8',
    borderWidth: 1,
    borderColor: '#999999',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  tilePhoto: {
    width: '100%',
    height: '100%',
  },
  tileText: {
    fontSize: 10,
    color: '#666666',
    textAlign: 'center',
  },
  // minWidth 0 lets long names shrink and truncate instead of pushing the count off screen.
  rowText: {
    flex: 1,
    minWidth: 0,
  },
  name: {
    fontSize: 14,
    fontWeight: '700',
    color: '#222222',
  },
  meta: {
    fontSize: 12,
    color: '#777777',
    marginTop: 1,
  },
  countBadge: {
    minWidth: 56,
    alignItems: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: '#F4F4F4',
  },
  countBadgeNever: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDDDDD',
  },
  countNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222222',
  },
  countLabel: {
    fontSize: 11,
    color: '#666666',
  },
  neverText: {
    fontSize: 11,
    color: '#777777',
    textAlign: 'center',
  },
  emptyBox: {
    backgroundColor: '#F4F4F4',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    padding: 16,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#333333',
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 13,
    color: '#555555',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    paddingHorizontal: 30,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 20,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    marginBottom: 12,
    color: '#222222',
  },
  option: {
    minHeight: 44,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionText: {
    fontSize: 15,
    color: '#333333',
  },
  checkmark: {
    fontSize: 17,
    color: '#222222',
    fontWeight: '700',
  },
});
