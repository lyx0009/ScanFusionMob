import { useState } from 'react';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function InstructorDashboard() {
  const [error, setError] = useState('');

  const signOut = async () => {
    try {
      await AsyncStorage.multiRemove(['token', 'user']);
      router.replace('/');
    } catch (storageError) {
      console.error('Could not clear instructor session:', storageError);
      setError('Could not sign out. Please try again.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>Instructor Workspace</Text>
        <Text style={styles.message}>
          Password sign-in is ready. The instructor dashboard is not available yet.
        </Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" onPress={signOut} style={styles.button}>
          <Text style={styles.buttonText}>Sign out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: '#EAF1FF',
    padding: 24,
  },
  content: {
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
  },
  title: {
    color: '#172D66',
    fontSize: 24,
    fontWeight: '800',
  },
  message: {
    color: '#68728B',
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
  },
  error: {
    color: '#B42318',
    fontSize: 14,
    marginTop: 12,
  },
  button: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#172D66',
    marginTop: 20,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
