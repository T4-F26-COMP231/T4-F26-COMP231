import { StyleSheet, Text, View } from 'react-native';

// US71 – Shown next to a locked account in the user directory and on its profile.
export default function LockedBadge() {
  return (
    <View style={styles.badge} accessibilityLabel="Account locked" testID="locked-badge">
      <Text style={styles.text}>Locked</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 3,
    backgroundColor: '#FEF3F2',
    borderWidth: 1,
    borderColor: '#FECDCA',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B42318',
  },
});
