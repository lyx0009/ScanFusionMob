import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logoutAPI } from '../../api/Login/login';
import { getCurrentUser } from '../../api/Users/users';
import { superAdminIcons } from '../../theme/superadmin';

const getProfileDisplayName = (user) => {
  const fullName = user?.name ?? user?.full_name ?? user?.fullName;
  if (typeof fullName === 'string' && fullName.trim()) {
    return fullName.trim();
  }

  const firstName = user?.first_name ?? user?.firstName;
  const lastName = user?.last_name ?? user?.lastName;
  const combinedName = [firstName, lastName]
    .filter((part) => typeof part === 'string')
    .map((part) => part.trim())
    .filter(Boolean)
    .join(' ');

  if (combinedName) {
    return combinedName;
  }

  return typeof user?.username === 'string' ? user.username.trim() : '';
};

export default function ProfileSuperadmin() {
  const [profile, setProfile] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState('');

  // 'idle' | 'confirm' | 'signed_out'
  const [signOutStep, setSignOutStep] = useState('idle');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const loadCurrentUser = async () => {
      setIsLoadingProfile(true);
      setProfileError('');

      try {
        const response = await getCurrentUser();
        const userData = response?.user ?? response?.data ?? response;

        if (!isMounted) {
          return;
        }

        if (!userData || typeof userData !== 'object') {
          setProfileError('Unable to load user profile details.');
          setProfile(null);
        } else {
          const displayName = getProfileDisplayName(userData);
          if (!displayName) {
            console.warn('Profile API response does not include a recognized name field.');
          }
          setProfile({ ...userData, displayName });
        }
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setProfileError(
          error?.message || 'Failed to load profile information. Please try again.'
        );
        setProfile(null);
      } finally {
        if (isMounted) {
          setIsLoadingProfile(false);
        }
      }
    };

    loadCurrentUser();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleBack = () => {
    if (signOutStep === 'signed_out') {
      router.replace('/');
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/superadmin/saDashboard');
    }
  };

  const handleConfirmSignOut = async () => {
    if (isSigningOut) {
      return;
    }

    setIsSigningOut(true);
    setSignOutError('');

    try {
      let serverLogoutFailed = false;

      try {
        await logoutAPI();
      } catch (error) {
        console.error('Server logout request failed:', error?.message);
        serverLogoutFailed = true;
      }

      try {
        await AsyncStorage.multiRemove(['token', 'user']);
      } catch (error) {
        console.error('Could not clear local session:', error?.message);
        setSignOutError('Could not clear the saved session. Please try again.');
        return;
      }

      if (serverLogoutFailed) {
        setSignOutError(
          'You are signed out on this device, but the server could not confirm ending your session.'
        );
      }
      setSignOutStep('signed_out');
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleGoToSignIn = () => {
    router.replace('/');
  };

  // --- SIGNED OUT SCREEN ---
  if (signOutStep === 'signed_out') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              activeOpacity={0.75}
              onPress={handleBack}
            >
              <Ionicons name="chevron-back" size={superAdminIcons.back} color="#0F172A" />
            </TouchableOpacity>

            <View>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandWorkspace}>SUPERADMIN WORKSPACE</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.signedOutEyebrow}>SCANFUSION</Text>
          <Text style={styles.title}>Signed out</Text>

          <View style={[styles.card, { marginTop: 18 }]}>
            <View style={styles.checkIconBox}>
              <Ionicons
                name="checkmark-circle-outline"
                size={24}
                color="#15803D"
              />
            </View>
            <Text style={styles.signedOutCardTitle}>Your session ended</Text>
            <Text style={styles.signedOutCardDesc}>
              Sign in again to access the Superadmin workspace.
            </Text>
            {signOutError ? (
              <Text style={styles.signOutError}>{signOutError}</Text>
            ) : null}
          </View>

          <TouchableOpacity
            style={styles.signInAgainBtn}
            activeOpacity={0.85}
            onPress={handleGoToSignIn}
          >
            <Text style={styles.signInAgainText}>Sign in again</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={handleBack}
          >
            <Ionicons name="chevron-back" size={superAdminIcons.back} color="#0F172A" />
          </TouchableOpacity>

          <View>
            <Text style={styles.brandName}>ScanFusion</Text>
            <Text style={styles.brandWorkspace}>SUPERADMIN WORKSPACE</Text>
          </View>
        </View>
      </View>

      {/* Main Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>ACCOUNT</Text>
        <Text style={styles.title}>Your profile</Text>
        <Text style={styles.subtitle}>
          Manage your current ScanFusion session.
        </Text>

        {/* Profile Info Card */}
        <View style={styles.card}>
          {isLoadingProfile ? (
            <Text style={styles.profileStatusText}>Loading profile...</Text>
          ) : profileError ? (
            <Text style={styles.profileErrorText}>{profileError}</Text>
          ) : profile ? (
            <>
              <Text style={styles.profileName}>
                {profile.displayName || 'Name not provided by API'}
              </Text>
              <Text style={styles.profileRole}>{profile.role}</Text>
              <Text style={styles.profileEmail}>{profile.email}</Text>
            </>
          ) : (
            <Text style={styles.profileStatusText}>No profile data available.</Text>
          )}
        </View>

        {/* Sign Out Action */}
        <TouchableOpacity
          style={styles.signOutBtn}
          activeOpacity={0.85}
          onPress={() => setSignOutStep('confirm')}
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Sign Out Confirmation Modal */}
      <Modal
        visible={signOutStep === 'confirm'}
        transparent
        animationType="fade"
        onRequestClose={() => setSignOutStep('idle')}
      >
        <View style={styles.confirmBackdrop}>
          <View style={styles.confirmCard}>
            <Text style={styles.destructiveEyebrow}>DESTRUCTIVE ACTION</Text>
            <Text style={styles.confirmTitle}>Sign out of ScanFusion?</Text>
            <Text style={styles.confirmSubtitle}>
              You’ll need to sign back in to access the Superadmin workspace.
            </Text>
            {signOutError ? (
              <Text style={styles.signOutError}>{signOutError}</Text>
            ) : null}

            <TouchableOpacity
              style={styles.modalSignOutBtn}
              activeOpacity={0.85}
              onPress={handleConfirmSignOut}
              disabled={isSigningOut}
            >
              <Text style={styles.modalSignOutText}>
                {isSigningOut ? 'Signing out...' : 'Sign out'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.modalCancelBtn}
              activeOpacity={0.8}
              onPress={() => setSignOutStep('idle')}
              disabled={isSigningOut}
            >
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F4F7FB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: '#EEF2F8',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  brandName: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 20,
  },
  brandWorkspace: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
    letterSpacing: 0.9,
    marginTop: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 24,
  },
  eyebrow: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1D5CE5',
    letterSpacing: 1,
    marginBottom: 4,
  },
  signedOutEyebrow: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1D5CE5',
    letterSpacing: 0.9,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
    lineHeight: 36,
  },
  subtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
    marginBottom: 18,
    lineHeight: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#DCE6F2',
  },
  profileName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 24,
  },
  profileRole: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1D5CE5',
    marginTop: 4,
  },
  profileEmail: {
    fontSize: 14,
    fontWeight: '400',
    color: '#64748B',
    marginTop: 6,
  },
  profileStatusText: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  profileErrorText: {
    fontSize: 14,
    color: '#B91C1C',
    lineHeight: 20,
  },
  signOutBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  signOutText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  confirmCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
  },
  destructiveEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#B91C1C',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  confirmTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    lineHeight: 30,
    marginBottom: 8,
  },
  confirmSubtitle: {
    fontSize: 14.5,
    color: '#475569',
    lineHeight: 21,
    marginBottom: 20,
  },
  modalSignOutBtn: {
    backgroundColor: '#B91C1C',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  modalSignOutText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalCancelBtn: {
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  modalCancelText: {
    color: '#1D5CE5',
    fontSize: 15,
    fontWeight: '700',
  },
  checkIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  signedOutCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  signedOutCardDesc: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  signOutError: {
    color: '#B91C1C',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 10,
  },
  signInAgainBtn: {
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  signInAgainText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});