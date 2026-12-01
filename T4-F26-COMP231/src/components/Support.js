import React from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Logo from '../../assets/MyComboLogo.png';

export default function Support({ onNavigate }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Image source={Logo} style={styles.logo} />
        <Text style={styles.username}>Alex Morgan</Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.title}>Support</Text>
        <Text style={styles.description}>
          Find answers to common questions or contact our support team.
        </Text>

        <Pressable
          style={styles.primaryButton}
          onPress={() => onNavigate('helpdesk')}
          accessibilityRole="button"
          accessibilityLabel="FAQ"
        >
          <Text style={styles.primaryButtonText}>FAQ</Text>
        </Pressable>

        <Pressable
          style={styles.secondaryButton}
          onPress={() => onNavigate('ticketSubmission')}
          accessibilityRole="button"
          accessibilityLabel="Need help?"
        >
          <Text style={styles.secondaryButtonText}>Need help?</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
  logo: {
    height: 70,
    width: 70,
  },
  username: {
    fontSize: 12,
    color: '#333333',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#222222',
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    color: '#555555',
    marginBottom: 24,
  },
  primaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    backgroundColor: '#222222',
    marginBottom: 12,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#222222',
  },
  secondaryButtonText: {
    color: '#222222',
    fontSize: 15,
    fontWeight: '600',
  },
});
