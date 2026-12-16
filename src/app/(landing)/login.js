import { useEffect, useState } from 'react';
import { FontAwesome } from '@expo/vector-icons';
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
import { googleLoginAPI, loginAPI } from './../../api/Login/login';
import { signInWithGoogle } from './../../helpers/googleSignIn';

const ROLE_ROUTES = {
  student: '/students/dashboard_student',
  program_chair: '/programchair/ProgramChairDashboard',
  instructor: '/instructor/dashboard',
  superadmin: '/superadmin/saDashboard',
  admin: '/superadmin/saDashboard',
  super_admin: '/superadmin/saDashboard',
};

const normalizeRole = (role) =>
  typeof role === 'string' ? role.trim().toLowerCase().replace(/[\s-]+/g, '_') : '';

const getDashboardRoute = (user) => {
<<<<<<< Updated upstream
  const role = typeof user?.role === 'string' ? user.role.trim().toLowerCase() : '';
  return role === 'student'
    ? '/students/dashboard_student'
    : '/superadmin/saDashboard';
=======
  const role = normalizeRole(user?.role);
  return ROLE_ROUTES[role] || '/superadmin/saDashboard';
};

const extractMessage = (error) => {
  const data = error?.response?.data;
  const status = error?.response?.status;
  const validation = data?.errors && typeof data.errors === 'object'
    ? Object.values(data.errors).flat().find(Boolean)
    : null;
  if (validation) return String(validation);
  if (status === 0 || !error?.response) {
    return 'Cannot reach the server. Check your connection and try again.';
  }
  if (status === 401) {
    return data?.message || 'Invalid email or password.';
  }
  if (status === 403) {
    return data?.message || 'This account does not have access to this sign-in.';
  }
  if (status === 429) {
    return 'Too many sign-in attempts. Wait a minute and try again.';
  }
  return data?.message || error?.message || 'Sign-in failed. Please try again.';
};

const persistSession = async (response) => {
  const payload = response?.data ?? response;
  const token = payload?.token ?? payload?.access_token ?? payload?.data?.token;
  const user =
    payload?.user ??
    payload?.data?.user ??
    (payload?.role ? payload : null);

  if (!token || !user) {
    throw new Error('The sign-in response did not include a session.');
  }

  await AsyncStorage.setItem('token', token);
  await AsyncStorage.setItem('user', JSON.stringify(user));
  return user;
>>>>>>> Stashed changes
};

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [feedback, setFeedback] = useState('');
  const [isGooglePending, setIsGooglePending] = useState(false);

<<<<<<< Updated upstream
  const { mutateAsync: loginFunction, isPending } = useMutation({
    mutationKey: ['login-api'],
    mutationFn: (data) => loginAPI(data),
    onSuccess: async (response) => {
      try {
        const token = response?.token ?? response?.data?.token;
        const user = response?.user ?? response?.data?.user;

        if (token) {
          await AsyncStorage.setItem('token', token);
        }
        if (user) {
          await AsyncStorage.setItem('user', JSON.stringify(user));
        }

        setFeedback('');
        router.replace(getDashboardRoute(user));
      } catch (error) {
        console.error('Error saving session:', error);
        setFeedback('Login success, pero may error sa pag-save ng session.');
      }
    },
    onError: (error) => {
      const message =
        error?.response?.data?.message ||
        error?.message ||
        'Invalid email or password.';
      setFeedback(message);
    },
  });

=======
  const completeLogin = async (response) => {
    try {
      const user = await persistSession(response);
      setFeedback('');
      router.replace(getDashboardRoute(user));
    } catch (error) {
      console.error('Error saving session:', error);
      setFeedback(error?.message || 'Signed in, but the session could not be saved.');
    }
  };

  const { mutateAsync: loginFunction, isPending: isPasswordPending } = useMutation({
    mutationKey: ['login-api'],
    mutationFn: (data) => loginAPI(data),
    onSuccess: completeLogin,
    onError: (error) => setFeedback(extractMessage(error)),
  });

  const isPending = isPasswordPending || isGooglePending;

>>>>>>> Stashed changes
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
          router.replace(getDashboardRoute(user));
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
    if (!trimmedEmail.includes('@')) {
      setFeedback('Enter a valid email address.');
      return;
    }

    try {
      await loginFunction({ email: trimmedEmail, password });
    } catch {
      // Handled by onError
    }
  };

<<<<<<< Updated upstream
  const handleGoogleSignInPress = () => {
    setFeedback('Google sign-in is not connected yet.');
=======
  const handleGooglePress = async () => {
    if (isPending) return;
    setFeedback('');
    setIsGooglePending(true);
    try {
      const idToken = await signInWithGoogle();
      if (!idToken) return; // user cancelled the Google sheet
      await completeLogin(await googleLoginAPI(idToken));
    } catch (error) {
      setFeedback(
        error?.response
          ? extractMessage(error)
          : error?.message || 'Google sign-in failed. Please try again.',
      );
    } finally {
      setIsGooglePending(false);
    }
>>>>>>> Stashed changes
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

            <View style={styles.separator}>
              <View style={styles.separatorLine} />
              <Text style={styles.separatorText}>or</Text>
              <View style={styles.separatorLine} />
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={isPending}
              onPress={handleGoogleSignInPress}
              style={({ pressed }) => [
                styles.googleButton,
                (pressed || isPending) && styles.buttonPressed,
              ]}
            >
              <FontAwesome name="google" size={17} color="#4285F4" />
              <Text style={styles.googleButtonText}>Sign in with Google Account</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={isPending}
              onPress={handleSignInPress}
              style={({ pressed }) => [
                styles.signInButton,
                (pressed || isPending) && styles.buttonPressed,
              ]}
            >
              {isPasswordPending ? (
                <ActivityIndicator size="small" color="#172D66" />
              ) : (
                <Text style={styles.signInText}>Sign In</Text>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or</Text>
              <View style={styles.dividerLine} />
            </View>

            <Pressable
              accessibilityRole="button"
              disabled={isPending}
              onPress={handleGooglePress}
              style={({ pressed }) => [
                styles.googleButton,
                (pressed || isPending) && styles.buttonPressed,
              ]}
            >
              {isGooglePending ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              )}
            </Pressable>
            <Text style={styles.googleHint}>Program Chair accounts sign in with Google.</Text>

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
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 1,
    marginBottom: 13,
  },
  separatorLine: {
    height: 1,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.42)',
  },
  separatorText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  googleButton: {
    minHeight: 44,
    backgroundColor: '#FFFFFF',
    borderRadius: 9,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    paddingHorizontal: 10,
  },
  googleButtonText: {
    color: '#263248',
    fontSize: 12,
    fontWeight: '500',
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
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 18,
    marginBottom: 14,
  },
  dividerLine: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#4A6298',
  },
  dividerText: {
    color: '#C8D7EA',
    fontSize: 11,
  },
  googleButton: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#C8D7EA',
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  googleHint: {
    color: '#C8D7EA',
    fontSize: 11,
    textAlign: 'center',
    marginTop: 8,
  },
  feedback: {
    color: '#FFD7DC',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
  },
});
