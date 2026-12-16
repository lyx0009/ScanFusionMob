import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { router } from 'expo-router';
import { useMutation } from '@tanstack/react-query';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loginAPI } from './../../api/Login/login';

const getDashboardRoute = (user) => {
  const role = typeof user?.role === 'string' ? user.role.trim().toLowerCase() : '';
  if (role === 'student') {
    return '/students/dashboard_student';
  }
  if (role === 'program_chair') {
    return '/programchair/dashboard';
  }
  if (role === 'instructor') {
    return '/instructor/dashboard';
  }
  if (role === 'superadmin') {
    return '/superadmin/saDashboard';
  }
  return null;
};

const getUnrecognizedRoleMessage = (user) => {
  const role = user?.role;
  const roleLabel =
    typeof role === 'string' || typeof role === 'number'
      ? String(role)
      : role == null
        ? 'missing'
        : 'not a text value';
  return `Account role "${roleLabel}" is not recognized.`;
};

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState('');

  const completeLogin = async (response) => {
    try {
      const token = response?.token ?? response?.data?.token;
      const user = response?.user ?? response?.data?.user;

      if (!token || !user) {
        throw new Error('The login response did not include a session.');
      }

      const dashboardRoute = getDashboardRoute(user);
      if (!dashboardRoute) {
        setFeedback(getUnrecognizedRoleMessage(user));
        return;
      }

      await AsyncStorage.setItem('token', token);
      await AsyncStorage.setItem('user', JSON.stringify(user));

      setFeedback('');
      router.replace(dashboardRoute);
    } catch (error) {
      console.error('Error saving session:', error);
      setFeedback('Login success, pero may error sa pag-save ng session.');
    }
  };

  const { mutateAsync: loginFunction, isPending: isPasswordPending } = useMutation({
    mutationKey: ['login-api'],
    mutationFn: (data) => loginAPI(data),
    onSuccess: completeLogin,
    onError: (error) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Invalid email or password.';
      setFeedback(message);
    },
  });

  const isPending = isPasswordPending;

  useEffect(() => {
    let isMounted = true;

    const checkToken = async () => {
      try {
        const token = await AsyncStorage.getItem('token');
        const storedUser = await AsyncStorage.getItem('user');
        if (token && isMounted) {
          let user = null;
          try {
            user = storedUser ? JSON.parse(storedUser) : null;
          } catch (error) {
            console.error('Error reading saved user:', error);
          }
          const dashboardRoute = getDashboardRoute(user);
          if (dashboardRoute) {
            router.replace(dashboardRoute);
          }
        }
      } catch (error) {
        console.error('Error checking token:', error);
      }
    };

    checkToken();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSignInPress = async () => {
    setFeedback('');
    const trimmedEmail = email.trim();

    if (!trimmedEmail || !password) {
      setFeedback('Email and password are required.');
      return;
    }

    try {
      await loginFunction({ email: trimmedEmail, password });
    } catch {
      // Handled by onError
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.loginCard}>
            <Text style={styles.brand}>ScanFusion</Text>
            <Text style={styles.campus}>BSU Meneses Campus</Text>

            <View style={styles.field}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                value={email}
                onChangeText={setEmail}
                placeholder="Enter your email"
                placeholderTextColor="#68728B"
                style={styles.input}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                returnKeyType="next"
                textContentType="emailAddress"
                editable={!isPending}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter your password"
                placeholderTextColor="#68728B"
                style={styles.input}
                secureTextEntry
                autoCapitalize="none"
                returnKeyType="done"
                textContentType="password"
                editable={!isPending}
                onSubmitEditing={handleSignInPress}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={isPending}
              onPress={handleSignInPress}
              style={({ pressed }) => [
                styles.signInButton,
                (pressed || isPending) && styles.buttonPressed,
              ]}
            >
              {isPending ? (
                <ActivityIndicator size="small" color="#172D66" />
              ) : (
                <Text style={styles.signInText}>Sign In</Text>
              )}
            </Pressable>

            {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#EAF1FF',
  },
  flex: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 28,
  },
  loginCard: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: '#172D66',
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 27,
    paddingBottom: 22,
  },
  brand: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 0.1,
  },
  campus: {
    color: '#E0E7F7',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 25,
  },
  field: {
    marginBottom: 14,
  },
  label: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    height: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingHorizontal: 13,
    color: '#1E2A44',
    fontSize: 13,
  },
  signInButton: {
    minHeight: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  buttonPressed: {
    opacity: 0.82,
  },
  signInText: {
    color: '#172D66',
    fontSize: 15,
    fontWeight: '800',
  },
  feedback: {
    color: '#E0E7F7',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
  },
});