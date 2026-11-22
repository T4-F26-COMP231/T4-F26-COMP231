// US30 - TSK01: Build the Save outfit dialog with a required name (#53)
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const MAX_NAME_LENGTH = 100;
const MAX_TAG_LENGTH = 20;

export default function SaveOutfitDialog({
  visible = false,
  onClose,
  onSave,
  items = [],
  existingNames = [],
  initialName = '',
  initialTag = '',
}) {
  const [name, setName] = useState(initialName);
  const [tag, setTag] = useState(initialTag);
  const [selectedItemIds, setSelectedItemIds] = useState([]);
  const [error, setError] = useState(null);

  // Sync initial values and select everything by default when visible
  useEffect(() => {
    if (visible) {
      setName(initialName);
      setTag(initialTag);
      setSelectedItemIds(items.map((i) => i.id));
      setError(null);
    }
  }, [visible, initialName, initialTag, items]);

  const handleClose = () => {
    setError(null);
    setName('');
    setTag('');
    setSelectedItemIds(items.map((i) => i.id));
    onClose?.();
  };

  const handleNameChange = (text) => {
    setName(text);
    if (error) {
      if (!text.trim()) {
        setError('Outfit name is required');
      } else if (existingNames.some((n) => n.trim().toLowerCase() === text.trim().toLowerCase())) {
        setError('An outfit with this name already exists');
      } else {
        setError(null);
      }
    }
  };

  const toggleItem = (itemId) => {
    setSelectedItemIds((prev) => {
      const next = prev.includes(itemId)
        ? prev.filter((id) => id !== itemId)
        : [...prev, itemId];
      if (error && next.length > 0) {
        setError(null);
      }
      return next;
    });
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Outfit name is required');
      return;
    }

    // Disallow duplicate names (case-insensitive)
    if (existingNames.some((n) => n.trim().toLowerCase() === trimmed.toLowerCase())) {
      setError('An outfit with this name already exists');
      return;
    }

    if (items.length > 0 && selectedItemIds.length === 0) {
      setError('Select at least one item to include in the outfit');
      return;
    }

    const trimmedTag = tag.trim() || null;
    const selectedItems = items.filter((i) => selectedItemIds.includes(i.id));

    onSave?.({
      name: trimmed,
      tag: trimmedTag,
      itemIds: selectedItemIds,
      items: selectedItems,
    }, trimmedTag);
    handleClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
      testID="save-outfit-modal"
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.overlay}
      >
        {/* Backdrop press to dismiss */}
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handleClose}
          accessibilityRole="button"
          accessibilityLabel="Close dialog"
        />

        <View
          style={styles.dialogContainer}
          accessibilityRole="dialog"
          accessibilityLabel="Save outfit dialog"
          testID="save-outfit-dialog"
        >
          <Text style={styles.title}>Save outfit</Text>
          <Text style={styles.description}>
            Enter a name for this combination to save it to your outfits.
          </Text>

          <View style={styles.inputContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Outfit name</Text>
              <Text style={styles.requiredIndicator}>*</Text>
            </View>

            <TextInput
              style={[styles.input, error ? styles.inputError : null]}
              value={name}
              onChangeText={handleNameChange}
              placeholder="e.g. Work Monday, Casual Weekend"
              placeholderTextColor="#888888"
              maxLength={MAX_NAME_LENGTH}
              accessibilityLabel="Outfit name"
              testID="save-outfit-name-input"
              returnKeyType="done"
              onSubmitEditing={handleSave}
              autoFocus
            />

            {error ? (
              <Text
                style={styles.errorText}
                accessibilityRole="alert"
                testID="save-outfit-error-text"
              >
                {error}
              </Text>
            ) : (
              <Text style={styles.charCount}>
                {name.length} / {MAX_NAME_LENGTH}
              </Text>
            )}
          </View>

          <View style={styles.inputContainer}>
            <View style={styles.labelRow}>
              <Text style={styles.label}>Tag (optional)</Text>
            </View>

            <TextInput
              style={styles.input}
              value={tag}
              onChangeText={setTag}
              placeholder="e.g. work, weekend, formal"
              placeholderTextColor="#888888"
              maxLength={MAX_TAG_LENGTH}
              accessibilityLabel="Outfit tag"
              testID="save-outfit-tag-input"
              returnKeyType="done"
              onSubmitEditing={handleSave}
            />

            <Text style={styles.charCount}>
              {tag.length} / {MAX_TAG_LENGTH}
            </Text>
          </View>

          {/* Included Items with checkboxes - all selected by default, click to uncheck */}
          {items && items.length > 0 && (
            <View style={styles.itemsSection}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Include in outfit</Text>
                <Text style={styles.itemsHint}>(uncheck to exclude)</Text>
              </View>

              <ScrollView style={styles.itemsScroll} nestedScrollEnabled>
                <View style={styles.itemsList}>
                  {items.map((item) => {
                    const isChecked = selectedItemIds.includes(item.id);
                    return (
                      <Pressable
                        key={item.id}
                        style={[styles.itemRow, isChecked && styles.itemRowChecked]}
                        onPress={() => toggleItem(item.id)}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: isChecked }}
                        accessibilityLabel={`${item.name || item.category}, ${isChecked ? 'included' : 'excluded'}`}
                        testID={`item-checkbox-${item.id}`}
                      >
                        <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                          {isChecked && <Text style={styles.checkmarkIcon}>✓</Text>}
                        </View>
                        <View style={styles.itemInfo}>
                          <Text
                            style={[styles.itemName, !isChecked && styles.itemTextUnchecked]}
                            numberOfLines={1}
                          >
                            {item.name || item.category}
                          </Text>
                          <Text style={styles.itemCategory}>{item.category}</Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>
            </View>
          )}

          <View style={styles.buttonsRow}>
            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.cancelButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleClose}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
              testID="save-outfit-cancel-button"
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                styles.saveButton,
                !name.trim() && styles.saveButtonDisabled,
                pressed && styles.buttonPressed,
              ]}
              onPress={handleSave}
              accessibilityRole="button"
              accessibilityLabel="Save outfit"
              testID="save-outfit-submit-button"
            >
              <Text style={styles.saveButtonText}>Save</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  dialogContainer: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#666666',
    marginBottom: 16,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 16,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  requiredIndicator: {
    fontSize: 14,
    fontWeight: '600',
    color: '#DC2626',
    marginLeft: 4,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 8,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#222222',
    backgroundColor: '#FAFAFA',
  },
  inputError: {
    borderColor: '#DC2626',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 6,
    fontWeight: '500',
  },
  charCount: {
    fontSize: 12,
    color: '#888888',
    marginTop: 6,
    textAlign: 'right',
  },
  itemsSection: {
    marginBottom: 20,
  },
  itemsHint: {
    fontSize: 12,
    color: '#888888',
    marginLeft: 6,
  },
  itemsScroll: {
    maxHeight: 180,
  },
  itemsList: {
    gap: 8,
    paddingVertical: 2,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5E5',
    backgroundColor: '#FAFAFA',
  },
  itemRowChecked: {
    borderColor: '#363636',
    backgroundColor: '#F8F8F8',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#CCCCCC',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  checkboxChecked: {
    backgroundColor: '#363636',
    borderColor: '#363636',
  },
  checkmarkIcon: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  itemInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#222222',
    flex: 1,
  },
  itemTextUnchecked: {
    color: '#999999',
    textDecorationLine: 'line-through',
  },
  itemCategory: {
    fontSize: 11,
    fontWeight: '600',
    color: '#666666',
    backgroundColor: '#EEEEEE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginLeft: 8,
  },
  buttonsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  button: {
    minHeight: 44,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#444444',
  },
  saveButton: {
    backgroundColor: '#363636',
  },
  saveButtonDisabled: {
    backgroundColor: '#888888',
    opacity: 0.7,
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  buttonPressed: {
    opacity: 0.8,
  },
});
