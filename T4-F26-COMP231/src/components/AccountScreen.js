// US07 – Preferred styles (TSK01): style chips on the Account screen (Figure 4),
// saved through the API from TSK02.

import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Image
} from 'react-native';
import Logo from '../../assets/MyComboLogo.png';
import { getPreferredStyles, savePreferredStyles } from '../api/preferences';
import { PREFERRED_STYLE_OPTIONS } from '../constants/styles';

// TODO: use the signed-in user once Microsoft Entra External ID sign-in is configured.
// User 1 is Alex Morgan in the API's sample data.
const CURRENT_USER = {
  id: 1,
  displayName: 'Alex Morgan',
  email: 'alex@example.com',
  role: 'Regular User',
};

/** Adds the style if it is not selected, or removes it if it is. Several styles can be selected. */
export function toggleStyle(selected, style) {
  return selected.includes(style)
    ? selected.filter((s) => s !== style)
    : [...selected, style];
}

export default function AccountScreen({ user = CURRENT_USER }) {
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // { type: 'success' | 'error', text } shown under the Save button.
  const [status, setStatus] = useState(null);

  useEffect(() => {
    let active = true;
    getPreferredStyles({ userId: user.id })
      .then((styles) => active && setSelected(styles))
      .catch((err) => active && setStatus({ type: 'error', text: err.message }))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [user.id]);

  const handleChipPress = (style) => {
    setSelected((current) => toggleStyle(current, style));
    setStatus(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setStatus(null);
    try {
      const saved = await savePreferredStyles({ userId: user.id, styles: selected });
      setSelected(saved);
      setStatus({ type: 'success', text: 'Preferences saved.' });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Image source={Logo} style={styles.logoImg} />
        <Text style={styles.username}>{user.displayName}</Text>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>My account</Text>
        <View style={styles.accountBox}>
          <Text style={styles.accountText}>{user.displayName}</Text>
          <Text style={styles.accountText}>{user.email}</Text>
          <Text style={styles.accountText}>Private profile · {user.role}</Text>
        </View>

        <Text style={styles.sectionTitle}>Preferred styles</Text>
        <Text style={styles.caption}>
          Choose the styles you like. These are saved to your profile.
        </Text>

        {loading ? (
          <ActivityIndicator style={styles.loading} />
        ) : (
          <View accessibilityRole="list">
            {PREFERRED_STYLE_OPTIONS.map(({ value, label }) => {
              const isSelected = selected.includes(value);
              return (
                <Pressable
                  key={value}
                  testID={`style-chip-${value}`}
                  onPress={() => handleChipPress(value)}
                  disabled={saving}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: isSelected, disabled: saving }}
                  accessibilityLabel={label}
                  style={({ pressed }) => [
                    styles.chip,
                    isSelected && styles.chipSelected,
                    pressed && styles.chipPressed,
                  ]}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextSelected]}>
                    {isSelected ? '☑' : '☐'} {label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        <Pressable
          testID="save-preferences"
          onPress={handleSave}
          disabled={loading || saving}
          accessibilityRole="button"
          accessibilityState={{ disabled: loading || saving, busy: saving }}
          style={({ pressed }) => [
            styles.saveButton,
            (loading || saving) && styles.saveButtonDisabled,
            pressed && styles.chipPressed,
          ]}
        >
          {saving ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.saveText}>Save preferences</Text>
          )}
        </Pressable>

        {status ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.status, status.type === 'error' && styles.statusError]}
          >
            {status.text}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  logoImg: {
    width: 70,
    height: 70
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
  brand: {
    fontSize: 20,
    fontWeight: '700',
    color: '#222222',
  },
  username: {
    fontSize: 12,
    color: '#333333',
  },
  scroll: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 30,
  },
  sectionTitle: {
    fontSize: 15,
    color: '#555555',
    marginBottom: 12,
  },
  accountBox: {
    backgroundColor: '#F4F4F4',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    padding: 12,
    marginBottom: 20,
  },
  accountText: {
    fontSize: 13,
    color: '#333333',
    lineHeight: 19,
  },
  caption: {
    fontSize: 14,
    color: '#333333',
    marginBottom: 14,
  },
  loading: {
    marginVertical: 24,
  },
  chip: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#333333',
    borderRadius: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    backgroundColor: '#FFFFFF',
  },
  chipSelected: {
    borderWidth: 2,
    borderColor: '#222222',
    backgroundColor: '#F2F2F2',
  },
  chipPressed: {
    opacity: 0.7,
  },
  chipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
  },
  chipTextSelected: {
    color: '#111111',
  },
  saveButton: {
    height: 44,
    borderRadius: 6,
    backgroundColor: '#222222',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  saveButtonDisabled: {
    backgroundColor: '#888888',
  },
  saveText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  status: {
    fontSize: 13,
    color: '#333333',
    marginTop: 12,
  },
  statusError: {
    color: '#B42318',
  },
});
