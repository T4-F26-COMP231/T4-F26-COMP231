// US58 – Delete a saved outfit. TSK02: the Delete button. TSK03: deleting the outfit from the
// Outfits screen, after a confirmation popup. The outfit's items stay in the wardrobe.
import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

export default function EditOutfit({ outfit, onBack, onDelete }) {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  const handleConfirmDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onDelete?.(outfit);
      setShowDeleteConfirm(false);
    } catch (err) {
      setShowDeleteConfirm(false);
      setError(err.message || 'Could not delete outfit.');
    } finally {
      setDeleting(false);
    }
  };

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

      {error ? (
        <Text style={styles.error} testID="delete-outfit-error">{error}</Text>
      ) : null}

      <Pressable
        onPress={() => setShowDeleteConfirm(true)}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${outfit.name}`}
        testID="delete-outfit-button"
        style={({ pressed }) => [styles.deleteButton, pressed && styles.pressed]}
      >
        <Text style={styles.deleteText}>Delete</Text>
      </Pressable>

      <Modal
        visible={showDeleteConfirm}
        transparent
        animationType="fade"
        onRequestClose={() => setShowDeleteConfirm(false)}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => !deleting && setShowDeleteConfirm(false)}
            accessibilityRole="button"
            accessibilityLabel="Dismiss confirmation"
          />
          <View style={styles.modalContent} testID="delete-outfit-confirm-dialog">
            <Text style={styles.modalTitle}>Delete outfit?</Text>
            <Text style={styles.modalText}>
              {`"${outfit.name}" will be removed from your saved outfits. Its items stay in your wardrobe.`}
            </Text>
            <View style={styles.modalButtons}>
              <Pressable
                onPress={() => setShowDeleteConfirm(false)}
                disabled={deleting}
                accessibilityRole="button"
                accessibilityLabel="Cancel delete"
                testID="cancel-delete-outfit-button"
                style={({ pressed }) => [styles.modalCancel, pressed && styles.pressed]}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                onPress={handleConfirmDelete}
                disabled={deleting}
                accessibilityRole="button"
                accessibilityLabel="Confirm delete outfit"
                testID="confirm-delete-outfit-button"
                style={({ pressed }) => [styles.modalDelete, pressed && styles.pressed]}
              >
                {deleting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalDeleteText}>Delete</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
  error: {
    marginTop: 20,
    fontSize: 14,
    color: '#B42318',
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    padding: 20,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#222222',
    marginBottom: 10,
  },
  modalText: {
    fontSize: 14,
    lineHeight: 20,
    color: '#555555',
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  modalCancel: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 6,
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  modalDelete: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 6,
    backgroundColor: '#B42318',
  },
  modalDeleteText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});
