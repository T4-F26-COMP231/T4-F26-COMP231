// US31 – View saved outfits (TSK01): the Saved Outfits grid.
// Shows every saved outfit as a card with its items, name, tag and saved date.
// US58 – Delete a saved outfit (TSK01): Edit button on each saved outfit card opens EditOutfit.
// US58 – TSK03: deleting an outfit from EditOutfit removes it from this list.

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View, } from 'react-native';
import Logo from '../../assets/MyComboLogo.png';
import { deleteOutfit, fetchSavedOutfits } from '../api/outfits';
import EditOutfit from './EditOutfit';
import NewOutfit from './NewOutfit';
import generateOutfit from '../GenerateOutfit';

// TODO: use the signed-in user once Microsoft Entra External ID sign-in is configured.
// User 1 is Alex Morgan in the API's sample data.

const CURRENT_USER = { id: 1, displayName: 'Alex Morgan' };

const NUM_COLUMNS = 2;

/** Pads the list with empty cells so the last row's cards keep the same width as the others. */
export function fillLastRow(outfits, columns = NUM_COLUMNS) {
  const missing = (columns - (outfits.length % columns)) % columns;
  return [
    ...outfits,
    ...Array.from({ length: missing }, (_, i) => ({ id: `spacer-${i}`, spacer: true })),
  ];
}

/** "Saved Nov 14" (adds the year if it is not this year). */
export function formatSavedDate(isoDate, now = new Date()) {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const options = { month: 'short', day: 'numeric' };
  if (date.getFullYear() !== now.getFullYear()) {
    options.year = 'numeric';
  }
  return `Saved ${date.toLocaleDateString('en-CA', options)}`;
}

export default function SavedOutfits({ user = CURRENT_USER }) {
  const [outfits, setOutfits] = useState([]);
  const [selectedOutfit, setSelectedOutfit] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [newOutfit, setNewOutfit] = useState(false); 
  const [deletedMessage, setDeletedMessage] = useState(null);
  const deletedTimeoutRef = useRef(null);

  useEffect(() => () => clearTimeout(deletedTimeoutRef.current), []);

  const load = useCallback(async () => {
    try {
      setError(null);
      setOutfits(await fetchSavedOutfits({ userId: user.id }));
    } catch (err) {
      setError(err.message);
    }
  }, [user.id]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  // US58 – delete the outfit, go back to the list and say it was deleted.
  const handleDelete = async (outfit) => {
    await deleteOutfit(outfit.id, { userId: user.id });
    setOutfits((prev) => prev.filter((o) => o.id !== outfit.id));
    setSelectedOutfit(null);
    setDeletedMessage(`"${outfit.name}" deleted.`);
    clearTimeout(deletedTimeoutRef.current);
    deletedTimeoutRef.current = setTimeout(() => setDeletedMessage(null), 4000);
  };

  const handleRetry = async () => {
    setLoading(true);
    await load();
    setLoading(false);
  };

  const initiateNewOutfit = () => {

  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
         <Image source={Logo} style={styles.logoImg} />
        <Text style={styles.username}>{user.displayName}</Text>
      </View>
    
      {selectedOutfit ? (
        <EditOutfit
          outfit={selectedOutfit}
          onBack={() => setSelectedOutfit(null)}
          onDelete={handleDelete}
        />
      ) : loading ? (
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
      ) : newOutfit ? (
        <NewOutfit
          onBack={() => setNewOutfit(false)}
          onSaved={async () => {
            setNewOutfit(false);
            await load();
          }}
        />
      ) : (
        <>
        <FlatList
          data={fillLastRow(outfits)}
          keyExtractor={(outfit) => String(outfit.id)}
          numColumns={NUM_COLUMNS}
          columnWrapperStyle={styles.columns}
          contentContainerStyle={styles.list}
          refreshing={refreshing}
          onRefresh={handleRefresh}
          ListHeaderComponent={
            <>
              <Text style={styles.title}>
                Saved outfits{outfits.length > 0 ? ` (${outfits.length})` : ''}
              </Text>
              {deletedMessage ? (
                <Text style={styles.deletedMessage} testID="outfit-deleted-status">
                  {deletedMessage}
                </Text>
              ) : null}
            </>
          }
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Text style={styles.emptyTitle}>No saved outfits yet</Text>
              <Text style={styles.emptyText}>
                Outfits you save from a suggestion will appear here.
              </Text>
            </View>
          }
          renderItem={({ item }) =>
            item.spacer ? (
              <View style={styles.spacer} />
            ) : (
              <OutfitCard outfit={item} onPress={() => setSelectedOutfit(item)} />
            )
          }
        />
        <Pressable style={styles.newOutfitButton} onPress={() => setNewOutfit(true)}>
          <Text> New Outfit </Text>  
        </Pressable> 
        </>
      )}
    </View>
  );
}

function OutfitCard({ outfit, onPress }) {
  const itemCount = outfit.items.length;
  const label = [
    outfit.name,
    outfit.tag ? `tag ${outfit.tag}` : null,
    `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`,
    ...outfit.items.map((item) => `${item.category}: ${item.name ?? 'unnamed'}`),
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View
      style={styles.card}
      testID={`outfit-card-${outfit.id}`}
    >
      <Pressable
        style={({ pressed }) => [pressed && styles.cardPressed]}
        onPress={onPress}
        accessibilityRole="button"
        accessible
        accessibilityLabel={label}
      >
        <View style={styles.tiles}>
          {outfit.items.map((item) => (
            <ItemTile key={item.id} item={item} />
          ))}
        </View>

        <Text style={styles.outfitName} numberOfLines={1}>{outfit.name}</Text>

        <View style={styles.metaRow}>
          {outfit.tag ? (
            <View style={styles.tag}>
              <Text style={styles.tagText} numberOfLines={1}>{outfit.tag}</Text>
            </View>
          ) : null}
          <Text style={styles.meta}>
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </Text>
        </View>

        <Text style={styles.meta}>{formatSavedDate(outfit.createdAt)}</Text>
      </Pressable>

      <Pressable
        style={({ pressed }) => [styles.editButton, pressed && styles.pressed]}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${outfit.name}`}
        testID={`edit-outfit-button-${outfit.id}`}
      >
        <Text style={styles.editButtonText}>Edit</Text>
      </Pressable>
    </View>
  );
}

function ItemTile({ item }) {
  return (
    <View style={styles.tile}>
      {item.photoUrl ? (
        <Image source={{ uri: item.photoUrl }} style={styles.tilePhoto} />
      ) : (
        <Text style={styles.tileText} numberOfLines={2}>{item.category}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  deletedMessage: {
    marginBottom: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#E7F6EC',
    color: '#1E6B3A',
    fontSize: 14,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    height: 65,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#DDDDDD',
  },
  logoImg: {
    width: 70,
    height: 70
  },
  brand: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
  },
  username: {
    fontSize: 12,
    color: '#333333',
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
    padding: 20,
    paddingBottom: 30,
    flexGrow: 1,
  },
  title: {
    fontSize: 15,
    color: '#555555',
    marginBottom: 12,
  },
  columns: {
    gap: 12,
  },
  // flexBasis 0 + minWidth 0: columns share the row equally instead of growing to fit content.
  card: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
    justifyContent: 'space-between',
  },
  cardPressed: {
    opacity: 0.75,
  },
  editButton: {
    minHeight: 44,
    marginTop: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#222222',
    justifyContent: 'center',
    alignItems: 'center',
  },
  editButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#222222',
  },
  newOutfitButton: {
    minHeight: 44,
    marginTop: 8,
    borderRadius: 6,
    borderWidth: 0,
    backgroundColor: '#E8175D',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    width: '90%',
    marginBottom: 15,
    margin: 'auto'
  },
  spacer: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  tiles: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginBottom: 8,
  },
  tile: {
    width: '48%',
    aspectRatio: 1,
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
    fontSize: 11,
    color: '#666666',
    textAlign: 'center',
  },
  outfitName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#222222',
    marginBottom: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 2,
  },
  tag: {
    maxWidth: '60%',
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 1,
  },
  tagText: {
    fontSize: 11,
    color: '#333333',
  },
  meta: {
    fontSize: 12,
    color: '#777777',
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
});
