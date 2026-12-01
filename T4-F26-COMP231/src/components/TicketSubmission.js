// US46 - TSK01: Create a form with a 500 character count limit
import React, { useState } from 'react';
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Logo from '../../assets/MyComboLogo.png';

const MESSAGE_LIMIT = 500;

export default function TicketSubmission({ onSubmit, onNavigate }) {
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = async () => {
    if (!subject.trim() || !message.trim()) {
      Alert.alert('Missing information', 'Enter a subject and message before submitting.');
      return;
    }

    if (!onSubmit) {
      Alert.alert('Submission unavailable', 'Ticket submission is not connected yet.');
      return;
    }

    await onSubmit({ subject: subject.trim(), message: message.trim() });
    setSubject('');
    setMessage('');
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Image source={Logo} style={styles.logoImg} />
        <Text style={styles.username}>Alex Morgan</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          onPress={() => onNavigate('support')}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          testID="back-to-support-button"
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
        >
          <Text style={styles.backText}>‹ Go back</Text>
        </Pressable>
        <Text style={styles.title}>Submit a support ticket</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Subject</Text>
          <TextInput
            value={subject}
            onChangeText={setSubject}
            style={styles.input}
            placeholder="What do you need help with?"
            placeholderTextColor="#888888"
            accessibilityLabel="Ticket subject"
            returnKeyType="next"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Message</Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            style={[styles.input, styles.messageInput]}
            placeholder="Describe the issue..."
            placeholderTextColor="#888888"
            accessibilityLabel="Ticket message"
            multiline
            maxLength={MESSAGE_LIMIT}
            textAlignVertical="top"
          />
          <Text style={styles.hint} accessibilityLiveRegion="polite">
            {message.length} / {MESSAGE_LIMIT} characters
          </Text>
        </View>

        <TouchableOpacity
          style={styles.submitButton}
          activeOpacity={0.7}
          onPress={handleSubmit}
          accessibilityRole="button"
          accessibilityLabel="Submit ticket"
        >
          <Text style={styles.submitText}>Submit ticket</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  logoImg: {
    height: 70,
    width: 70,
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
  pressed: {
    opacity: 0.7,
  },
  title: {
    fontSize: 15,
    color: '#555555',
    marginBottom: 12,
  },
  field: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 5,
  },
  input: {
    minHeight: 43,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#333333',
  },
  messageInput: {
    minHeight: 150,
  },
  hint: {
    fontSize: 11,
    color: '#888888',
    marginTop: 5,
    textAlign: 'right',
  },
  submitButton: {
    height: 48,
    backgroundColor: '#222222',
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 3,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
