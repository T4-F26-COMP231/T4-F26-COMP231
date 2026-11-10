import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

import UserDirectory from './src/components/UserDirectory';

// Temporary entry point: shows the admin user directory until app navigation is set up.
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>User Directory</Text>
      <UserDirectory />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 48,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    padding: 16,
  },
});
