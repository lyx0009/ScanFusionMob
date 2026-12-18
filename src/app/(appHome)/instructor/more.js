import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { logoutAPI } from '../../../api/Login/login';
import {
  Card,
  IconPlate,
  InstructorTabBar,
  NoticeBanner,
  colors,
} from '../../../components/InstructorUI';
import { InstructorScreenHeader } from '../../../components/InstructorScreens';
import { ConfirmDialog } from '../../../components/InstructorControls';
import { useInstructor } from '../../../components/InstructorContext';

function initialsOf(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function MenuRow({ icon, tone, title, description, onPress, isLast, danger }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.menuRow,
        !isLast && styles.menuRowBorder,
        pressed && styles.pressed,
      ]}
    >
      <IconPlate name={icon} size={36} tone={tone} />
      <View style={styles.menuCopy}>
        <Text style={[styles.menuTitle, danger && { color: colors.red }]}>{title}</Text>
        {description ? <Text style={styles.menuDescription}>{description}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.mutedStrong} />
    </Pressable>
  );
}

export default function More() {
  const { profile, termLabel } = useInstructor();
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogOut = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      // The server logout is best-effort. Local credentials must be removed even
      // when the network is unavailable or the request takes too long.
      await logoutAPI();
    } catch (error) {
      console.warn('Remote instructor logout did not complete:', error?.message);
    }

    try {
      await AsyncStorage.multiRemove(['token', 'auth_token', 'user']);
    } catch (error) {
      console.error('Could not clear instructor session:', error);
    } finally {
      setLogoutVisible(false);
      router.replace('/(landing)/login');
      setLoggingOut(false);
    }
  };

  const avatarInitials = initialsOf(profile.fullName || profile.displayName);
  const roleLabel = profile.roleLabel
    ? profile.roleLabel.replace(/\b\w/g, (letter) => letter.toUpperCase())
    : 'Instructor';

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="ACCOUNT"
        title="More"
        subtitle="Your profile, records and preferences"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{avatarInitials}</Text>
          </View>
          <View style={styles.profileCopy}>
            <Text style={styles.profileName} numberOfLines={2}>
              {profile.fullName || profile.displayName}
            </Text>
            {profile.email ? (
              <Text style={styles.profileMeta} numberOfLines={1}>
                {profile.email}
              </Text>
            ) : null}
            <Text style={styles.profileMeta} numberOfLines={1}>
              {[roleLabel, profile.departmentName].filter(Boolean).join('  ·  ')}
            </Text>
          </View>
        </Card>

        {termLabel ? (
          <NoticeBanner tone="blue" message={`Active term · ${termLabel}`} />
        ) : null}

        <Text style={styles.sectionTitle}>Workspace</Text>
        <Card padded={false} style={styles.menuCard}>
          <View style={styles.menuInner}>
            <MenuRow
              icon="notifications-outline"
              title="Notifications"
              description="Consultation and course activity"
              onPress={() => router.push('/instructor/notifications')}
            />
            <MenuRow
              icon="archive-outline"
              tone="purple"
              title="Archived syllabi"
              description="Subjects from previous terms"
              onPress={() => router.push('/instructor/archivedSyllabi')}
            />
            <MenuRow
              icon="calendar-outline"
              tone="green"
              title="Consultation hours"
              description="Manage your availability"
              onPress={() => router.push('/instructor/consultations')}
            />
            <MenuRow
              icon="stats-chart-outline"
              tone="orange"
              title="Analytics"
              description="Student progress and quiz scores"
              onPress={() => router.push('/instructor/analytics')}
            />
            <MenuRow
              icon="person-circle-outline"
              title="Profile"
              description="Your account details"
              onPress={() => router.push('/instructor/profile')}
              isLast
            />
          </View>
        </Card>

        <Text style={styles.sectionTitle}>Preferences</Text>
        <Card padded={false} style={styles.menuCard}>
          <View style={styles.menuInner}>
            <MenuRow
              icon="settings-outline"
              title="Settings"
              description="Theme, account and app options"
              onPress={() => router.push('/instructor/settings')}
            />
            <MenuRow
              icon="log-out-outline"
              tone="red"
              title="Log out"
              description="Sign out of ScanFusion"
              onPress={() => setLogoutVisible(true)}
              danger
              isLast
            />
          </View>
        </Card>

        <Text style={styles.footer}>ScanFusion Instructor · BSU Meneses Campus</Text>
      </ScrollView>

      <InstructorTabBar activeKey="more" />

      <ConfirmDialog
        visible={logoutVisible}
        title="Log out of ScanFusion?"
        description="You’ll need to sign back in to manage your courses."
        confirmLabel="Log out"
        destructive
        loading={loggingOut}
        onConfirm={handleLogOut}
        onCancel={() => !loggingOut && setLogoutVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 14 },
  pressed: { opacity: 0.78 },

  profileCard: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 17, fontWeight: '700' },
  profileCopy: { flex: 1, gap: 3 },
  profileName: { color: colors.text, fontSize: 17, fontWeight: '700', lineHeight: 22 },
  profileMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700', lineHeight: 23 },
  menuCard: { paddingVertical: 6, paddingHorizontal: 16 },
  menuInner: { gap: 0 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  menuRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  menuCopy: { flex: 1, gap: 2 },
  menuTitle: { color: colors.text, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  menuDescription: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  footer: {
    color: colors.mutedStrong,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
  },
});
