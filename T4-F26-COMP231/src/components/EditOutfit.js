import React from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function EditOutfit({ outfit, onBack }) {
  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Pressable
        onPress={onBack}
        accessibilityRole="button"
        accessibilityLabel="Back to saved outfits"
        testID="back-to-outfits-button"
        style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
      >
        <Text style={styles.backText}>‹ Back to outfits</Text>
      </Pressable>

      <Text style={styles.title}>Edit outfit</Text>

      <View style={styles.field}>
        <Text style={styles.label}>Name</Text>
        <Text style={styles.value}>{outfit.name}</Text>
      </View>

      {outfit.tag ? (
        <View style={styles.field}>
          <Text style={styles.label}>Tag</Text>
          <Text style={styles.value}>{outfit.tag}</Text>
        </View>
      ) : null}

      <Text style={styles.label}>Items</Text>
      {outfit.items.map((item) => (
        <View key={item.id} style={styles.itemRow}>
          <View style={styles.itemImage}>
            {item.photoUrl ? (
              <Image source={{ uri: item.photoUrl }} style={styles.image} />
            ) : (
              <Text style={styles.itemCategory}>{item.category}</Text>
            )}
          </View>
          <View style={styles.itemDetails}>
            <Text style={styles.itemName}>{item.name ?? 'Unnamed item'}</Text>
            <Text style={styles.itemCategory}>{item.category}</Text>
          </View>
        </View>
      ))}

      {/* This button should delete this outfit from the "Outfits" screen. */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Delete ${outfit.name}`}
        testID="delete-outfit-button"
        style={styles.deleteButton}
      >
        <Text style={styles.deleteText}>Delete</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 30,
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
    marginBottom: 8,
  },
  backText: {
    fontSize: 15,
    color: '#333333',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#222222',
    marginBottom: 20,
  },
  field: {
    marginBottom: 18,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#666666',
    marginBottom: 6,
  },
  value: {
    fontSize: 16,
    color: '#222222',
  },
  itemRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#EEEEEE',
  },
  itemImage: {
    width: 56,
    height: 56,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#E8E8E8',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222222',
    marginBottom: 3,
  },
  itemCategory: {
    fontSize: 12,
    color: '#666666',
  },
  deleteButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 28,
    borderWidth: 1,
    borderColor: '#B42318',
    borderRadius: 6,
  },
  deleteText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#B42318',
  },
  pressed: {
    opacity: 0.7,
  },
});
