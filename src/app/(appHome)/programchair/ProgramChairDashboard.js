import { useCallback, useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { logoutAPI } from '../../../api/Login/login';
import {
  getAllPcStudentsAPI,
  getAllPcSubjectsAPI,
  getMeAPI,
  getSettingsAPI,
} from '../../../api/ProgramChair/programchair_api';

const colors = {
  background: '#F1F4F9',
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#68778C',
  blue: '#2D63D8',
  border: '#E1E7EF',
  white: '#FFFFFF',
};

const defaultSummary = {
  departmentName: 'Information Technology',
  semesterLabel: '1st semester · AY 2026–2027',
  activeStudents: '—',
  subjectsCount: '—',
};

const workspaceItems = [
  {
    icon: 'people-outline',
    title: 'Manage students',
    description: 'Profiles and subject enrollments',
    route: '/programchair/PcStudents',
  },
  {
    icon: 'book-outline',
    title: 'Manage subjects',
    description: 'Subjects and instructor assignments',
    route: '/programchair/PcSubjects',
  },
  {
    icon: 'archive-outline',
    title: 'View archive',
    description: 'Read-only student records',
    route: '/programchair/PcArchive',
  },
];

const navigationItems = [
  { label: 'Home', icon: 'home-outline', route: '/programchair/ProgramChairDashboard', active: true },
  { label: 'Students', icon: 'people-outline', route: '/programchair/PcStudents' },
  { label: 'Subjects', icon: 'book-outline', route: '/programchair/PcSubjects' },
  { label: 'Archive', icon: 'archive-outline', route: '/programchair/PcArchive' },
];

function formatTermLabel(semester, schoolYear) {
  const sem = String(semester ?? '').trim().toLowerCase();
  const sy = String(schoolYear ?? '').trim().replace(/[-–—]/g, '–');
  const semLabel =
    sem === '2nd semester' ? '2nd semester' : sem === 'summer' ? 'summer' : sem ? '1st semester' : '';
  if (!semLabel && !sy) return defaultSummary.semesterLabel;
  return [semLabel, sy ? `AY ${sy}` : ''].filter(Boolean).join(' · ');
}

function MetricCard({ value, label, loading }) {
  return (
    <View style={styles.metricCard}>
      {loading ? (
        <ActivityIndicator size="small" color={colors.blue} />
      ) : (
        <Text style={styles.metricValue}>{value}</Text>
      )}
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function WorkspaceItem({ item, isLast }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.title}
      onPress={() => router.push(item.route)}
      style={({ pressed }) => [
        styles.workspaceItem,
        !isLast && styles.workspaceItemBorder,
        pressed && styles.buttonPressed,
      ]}
    >
      <Ionicons name={item.icon} size={22} color={colors.blue} style={styles.workspaceIcon} />
      <View style={styles.workspaceCopy}>
        <Text style={styles.workspaceTitle}>{item.title}</Text>
        <Text style={styles.workspaceDescription}>{item.description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={19} color={colors.secondary} />
    </Pressable>
  );
}

function NavigationItem({ item }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: item.active }}
      disabled={item.active}
      onPress={() => router.replace(item.route)}
      style={styles.navigationItem}
    >
      <View style={[styles.navigationIconWrap, item.active && styles.activeNavigationIconWrap]}>
        <Ionicons
          name={item.icon}
          size={18}
          color={item.active ? colors.blue : colors.secondary}
        />
      </View>
      <Text style={[styles.navigationLabel, item.active && styles.activeNavigationLabel]}>
        {item.label}
      </Text>
    </Pressable>
  );
}

export default function ProgramChairDashboard() {
  const [summary, setSummary] = useState({
    ...defaultSummary,
    activeStudents: String(defaultSummary.activeStudents),
    subjectsCount: String(defaultSummary.subjectsCount),
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setErrorMessage('');

    try {
      const [me, settings] = await Promise.all([
        getMeAPI().catch(() => null),
        getSettingsAPI().catch(() => ({})),
      ]);
      const [students, subjects] = await Promise.all([
        getAllPcStudentsAPI().catch(() => null),
        getAllPcSubjectsAPI().catch(() => null),
      ]);

      const department =
        me?.department && typeof me.department === 'object' ? me.department : {};
      const departmentName =
        department.department_name ??
        department.name ??
        me?.department_name ??
        (typeof me?.department === 'string' ? me.department : null) ??
        defaultSummary.departmentName;

      const activeStudents = Array.isArray(students)
        ? students.filter((student) => student.status === 'Active').length
        : defaultSummary.activeStudents;
      const subjectsCount = Array.isArray(subjects) ? subjects.length : defaultSummary.subjectsCount;

      setSummary({
        departmentName,
        semesterLabel: formatTermLabel(settings?.defaultSemester, settings?.defaultSchoolYear),
        activeStudents: String(activeStudents),
        subjectsCount: String(subjectsCount),
      });

      if (students === null && subjects === null) {
        setErrorMessage(
          'Could not load department data. Pull down to refresh, or check your connection.',
        );
      }
    } catch (error) {
      const serverMessage =
        error?.response?.data?.message ||
        error?.message ||
        'Could not sync department metrics from the server.';
      setErrorMessage(serverMessage);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [me, settings] = await Promise.all([
          getMeAPI().catch(() => null),
          getSettingsAPI().catch(() => ({})),
        ]);
        const [students, subjects] = await Promise.all([
          getAllPcStudentsAPI().catch(() => null),
          getAllPcSubjectsAPI().catch(() => null),
        ]);
        if (!active) return;

        const department =
          me?.department && typeof me.department === 'object' ? me.department : {};
        const departmentName =
          department.department_name ??
          department.name ??
          me?.department_name ??
          (typeof me?.department === 'string' ? me.department : null) ??
          defaultSummary.departmentName;
        const activeStudents = Array.isArray(students)
          ? students.filter((student) => student.status === 'Active').length
          : defaultSummary.activeStudents;
        const subjectsCount = Array.isArray(subjects)
          ? subjects.length
          : defaultSummary.subjectsCount;

        setSummary({
          departmentName,
          semesterLabel: formatTermLabel(settings?.defaultSemester, settings?.defaultSchoolYear),
          activeStudents: String(activeStudents),
          subjectsCount: String(subjectsCount),
        });
        if (students === null && subjects === null) {
          setErrorMessage(
            'Could not load department data. Pull down to refresh, or check your connection.',
          );
        }
      } catch (error) {
        if (!active) return;
        setErrorMessage(
          error?.response?.data?.message ||
            error?.message ||
            'Could not sync department metrics from the server.',
        );
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSignOut = async () => {
    setLoggingOut(true);
    try {
      await logoutAPI();
    } catch {
      // Proceed with local session cleanup even if the token was already invalid/expired.
    } finally {
      await AsyncStorage.multiRemove(['token', 'auth_token', 'user']);
      setLoggingOut(false);
      setLogoutVisible(false);
      router.replace('/(landing)/login');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.screen}>
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadDashboard(true)}
              tintColor={colors.blue}
            />
          }
        >
          <View style={styles.header}>
            <Text style={styles.brand}>ScanFusion</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Log out"
              onPress={() => setLogoutVisible(true)}
              style={({ pressed }) => [styles.logoutButton, pressed && styles.buttonPressed]}
            >
              <Ionicons name="log-out-outline" size={23} color={colors.navy} />
            </Pressable>
          </View>

          <View style={styles.departmentCard}>
            <Text style={styles.departmentEyebrow}>PROGRAM CHAIR</Text>
            <Text style={styles.departmentHeading}>
              Your department,{'\n'}at a glance.
            </Text>
            <Text style={styles.departmentName}>{summary.departmentName}</Text>
            <Text style={styles.semester}>{summary.semesterLabel}</Text>
          </View>

          {errorMessage ? (
            <View style={styles.noticeBanner}>
              <Text style={styles.noticeText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.metricsRow}>
            <MetricCard
              value={summary.activeStudents}
              label="Active students"
              loading={loading && !refreshing}
            />
            <MetricCard
              value={summary.subjectsCount}
              label="Subjects"
              loading={loading && !refreshing}
            />
          </View>

          <Text style={styles.sectionTitle}>Department workspace</Text>
          <View style={styles.workspaceCard}>
            {workspaceItems.map((item, index) => (
              <WorkspaceItem
                key={item.title}
                item={item}
                isLast={index === workspaceItems.length - 1}
              />
            ))}
          </View>
        </ScrollView>

        <SafeAreaView style={styles.bottomSafeArea} edges={['bottom']}>
          <View style={styles.bottomNavigation}>
            {navigationItems.map((item) => (
              <NavigationItem key={item.label} item={item} />
            ))}
          </View>
        </SafeAreaView>
      </View>

      <Modal
        animationType="fade"
        navigationBarTranslucent
        onRequestClose={() => !loggingOut && setLogoutVisible(false)}
        statusBarTranslucent
        transparent
        visible={logoutVisible}
      >
        <View style={styles.modalOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss sign out confirmation"
            onPress={() => !loggingOut && setLogoutVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.dialog}>
            <View style={styles.dialogIcon}>
              <Ionicons name="log-out-outline" size={23} color={colors.blue} />
            </View>
            <Text style={styles.dialogTitle}>Sign out of ScanFusion?</Text>
            <Text style={styles.dialogDescription}>
              You’ll need to sign in again to access your department. Any saved
              changes will be kept.
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleSignOut}
              style={({ pressed }) => [styles.signOutButton, pressed && styles.buttonPressed]}
            >
              {loggingOut ? (
                <ActivityIndicator size="small" color={colors.white} />
              ) : (
                <Text style={styles.signOutButtonText}>Sign out</Text>
              )}
            </Pressable>
            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={() => setLogoutVisible(false)}
              style={({ pressed }) => [styles.cancelButton, pressed && styles.buttonPressed]}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 28,
  },
  header: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  brand: {
    color: colors.navy,
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '800',
  },
  logoutButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  buttonPressed: {
    opacity: 0.78,
  },
  departmentCard: {
    minHeight: 192,
    backgroundColor: colors.navy,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  departmentEyebrow: {
    color: '#C8D7EA',
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    letterSpacing: 0.25,
  },
  departmentHeading: {
    color: colors.white,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '700',
    marginTop: 9,
  },
  departmentName: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 19,
    marginTop: 11,
  },
  semester: {
    color: '#D5E1F0',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 10,
  },
  noticeBanner: {
    marginTop: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#E8F0FF',
  },
  noticeText: {
    color: colors.navy,
    fontSize: 12,
    lineHeight: 17,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 14,
  },
  metricCard: {
    flex: 1,
    minHeight: 92,
    justifyContent: 'center',
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  metricValue: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
  },
  metricLabel: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
    marginTop: 18,
    marginBottom: 12,
  },
  workspaceCard: {
    backgroundColor: colors.white,
    borderRadius: 18,
    paddingHorizontal: 16,
  },
  workspaceItem: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
  },
  workspaceItemBorder: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  workspaceIcon: {
    marginRight: 13,
  },
  workspaceCopy: {
    flex: 1,
    paddingVertical: 12,
  },
  workspaceTitle: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
  },
  workspaceDescription: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: 'rgba(20, 35, 57, 0.4)',
  },
  dialog: {
    width: '100%',
    maxWidth: 380,
    padding: 16,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  dialogIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#EEF4FF',
  },
  dialogTitle: {
    color: colors.text,
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '800',
    marginTop: 12,
  },
  dialogDescription: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 12,
  },
  signOutButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 16,
  },
  signOutButtonText: {
    color: colors.white,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  cancelButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    marginTop: 8,
  },
  cancelButtonText: {
    color: colors.blue,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  bottomSafeArea: {
    backgroundColor: colors.white,
  },
  bottomNavigation: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.white,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: 8,
  },
  navigationItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  navigationIconWrap: {
    width: 48,
    height: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  activeNavigationIconWrap: {
    backgroundColor: '#EAF1FF',
  },
  navigationLabel: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 13,
    marginTop: 1,
  },
  activeNavigationLabel: {
    color: colors.blue,
    fontWeight: '700',
  },
});