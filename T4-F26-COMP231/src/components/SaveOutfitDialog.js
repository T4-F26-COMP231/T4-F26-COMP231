// US30 - TSK01: Build the Save outfit dialog with a required name (#53)
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

const MAX_NAME_LENGTH = 100;

export default function SaveOutfitDialog({
  visible = false,
  onClose,
  onSave,
  initialName = '',
}) {
  const [name, setName] = useState(initialName);
  const [error, setError] = useState(null);

  // Sync initialName when the dialog becomes visible or initialName changes
  useEffect(() => {
    if (visible) {
      setName(initialName);
      setError(null);
    }
  }, [visible, initialName]);

  const handleClose = () => {
    setError(null);
    setName('');
    onClose?.();
  };

  const handleNameChange = (text) => {
    setName(text);
    if (error && text.trim().length > 0) {
      setError(null);
    }
  };

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Outfit name is required');
      return;
    }

    onSave?.(trimmed);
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
    marginBottom: 20,
    lineHeight: 20,
  },
  inputContainer: {
    marginBottom: 24,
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
