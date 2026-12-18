import { useState } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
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
  AppButton,
  BrandBar,
  Card,
  EmptyState,
  IconPlate,
  InstructorTabBar,
  LoadingCard,
  NoticeBanner,
  SectionHeader,
  colors,
} from '../../../components/InstructorUI';
import {
  dateLabelForNow,
  greetingForNow,
  useInstructor,
} from '../../../components/InstructorContext';

function subjectMeta(subject) {
  const parts = [];
  if (subject.code) parts.push(subject.code);
  if (subject.yearLevel) parts.push(subject.yearLevel);
  if (subject.section) parts.push(`Section ${subject.section}`);
  if (subject.students > 0) parts.push(`${subject.students} students`);
  return parts.join('  ·  ');
}

function WelcomeHighlight({ consultation, weekCount }) {
  const hasConsultation = Boolean(consultation);
  let subtitle;
  if (hasConsultation) {
    subtitle =
      weekCount > 0
        ? `${weekCount} consultation${weekCount === 1 ? '' : 's'} scheduled this week`
        : 'A consultation is scheduled';
  } else {
    subtitle = 'No consultations scheduled this week';
  }

  return (
    <LinearGradient
      colors={[colors.gradientStart, colors.gradientEnd]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.welcomeCard}
    >
      <View style={styles.scanWave} pointerEvents="none">
        <View style={[styles.scanRing, styles.scanRingOuter]} />
        <View style={[styles.scanRing, styles.scanRingMid]} />
        <View style={[styles.scanRing, styles.scanRingInner]} />
      </View>
      <Text style={styles.welcomeEyebrow}>INSTRUCTOR BRIEF</Text>
      <Text style={styles.welcomeTitle}>Your week at a glance</Text>
      <Text style={styles.welcomeSubtitle}>{subtitle}</Text>
    </LinearGradient>
  );
}

function UpcomingConsultationCard({ consultation, onManage }) {
  return (
    <Card style={styles.consultationCard}>
      <IconPlate name="time-outline" size={36} />
      <View style={styles.consultationCopy}>
        <Text style={styles.consultationTitle}>Upcoming Consultation</Text>
        <Text style={styles.consultationMeta} numberOfLines={1}>
          {consultation
            ? [consultation.dateLabel, consultation.timeLabel].filter(Boolean).join(' · ')
            : 'Nothing scheduled yet'}
        </Text>
      </View>
      <AppButton label="Manage" variant="secondary" onPress={onManage} compact />
    </Card>
  );
}

function MetricCard({ icon, tone, value, label, loading }) {
  return (
    <Card style={styles.metricCard}>
      <View style={styles.metricHeader}>
        <IconPlate name={icon} size={32} tone={tone} />
        {loading ? (
          <ActivityIndicator size="small" color={colors.blue} />
        ) : (
          <Text style={styles.metricValue}>{value}</Text>
        )}
      </View>
      <Text style={styles.metricLabel}>{label}</Text>
    </Card>
  );
}

function SubjectRow({ subject, onOpen }) {
  return (
    <Card style={styles.subjectRowCard}>
      <IconPlate name="book-outline" size={36} />
      <View style={styles.subjectRowCopy}>
        <Text style={styles.subjectRowTitle} numberOfLines={2}>
          {subject.title || 'Untitled subject'}
        </Text>
        <Text style={styles.subjectRowMeta} numberOfLines={1}>
          {subjectMeta(subject)}
        </Text>
      </View>
      <AppButton label="Open" variant="secondary" onPress={onOpen} compact />
    </Card>
  );
}

function ActivityRow({ item, isLast }) {
  const isCompleted = item.status === 'completed' || String(item.action).toLowerCase().includes('complete');
  const icon = isCompleted ? 'checkmark-outline' : 'eye-outline';
  const actionLabel = isCompleted ? 'Completed' : 'Viewed';
  const sentence = [actionLabel, item.topicTitle].filter(Boolean).join(' ');
  const parts = [sentence, item.subjectCode || item.subjectName, item.score != null ? `${item.score}%` : '', item.timeLabel].filter(Boolean);
  return (
    <View style={[styles.activityRow, !isLast && styles.activityRowBorder]}>
      <IconPlate name={icon} size={32} />
      <View style={styles.activityCopy}>
        <Text style={styles.activityName} numberOfLines={1}>
          {item.studentName}
        </Text>
        <Text style={styles.activityMeta} numberOfLines={2}>
          {parts.join('  ·  ')}
        </Text>
      </View>
    </View>
  );
}

export default function InstructorDashboard() {
  const {
    loading,
    refreshing,
    errorMessage,
    profile,
    subjects,
    metrics,
    consultations,
    activity,
    refresh,
  } = useInstructor();

  const [logoutVisible, setLogoutVisible] = useState(false);
  const [dismissedError, setDismissedError] = useState(false);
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

  const isInitialLoading = loading && !refreshing;
  const hasSubjects = subjects.length > 0;
  const hasActivity = activity.length > 0;
  const hasConsultation = Boolean(consultations?.next);

  return (
    <View style={styles.screen}>
      <BrandBar onNotifications={() => router.push('/instructor/notifications')} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setDismissedError(false);
              refresh();
            }}
            tintColor={colors.blue}
          />
        }
      >
        <View style={styles.greeting}>
          <Text style={styles.greetingDate}>{dateLabelForNow()}</Text>
          <Text style={styles.greetingTitle}>
            {greetingForNow()}, {profile.displayName}
          </Text>
        </View>

        {errorMessage && !dismissedError ? (
          <NoticeBanner
            tone="red"
            message={errorMessage}
            actionLabel="Dismiss"
            onAction={() => setDismissedError(true)}
          />
        ) : null}

        <WelcomeHighlight consultation={consultations?.next} weekCount={consultations?.weekCount} />

        {isInitialLoading ? (
          <LoadingCard lines={3} />
        ) : (
          <>
            {hasConsultation ? (
              <UpcomingConsultationCard
                consultation={consultations.next}
                onManage={() => router.push('/instructor/consultations')}
              />
            ) : (
              <Card style={styles.consultationCard}>
                <IconPlate name="calendar-outline" size={36} />
                <View style={styles.consultationCopy}>
                  <Text style={styles.consultationTitle}>No upcoming consultation</Text>
                  <Text style={styles.consultationMeta} numberOfLines={1}>
                    Add availability to start meeting students.
                  </Text>
                </View>
                <AppButton
                  label="Manage"
                  variant="secondary"
                  onPress={() => router.push('/instructor/consultations')}
                  compact
                />
              </Card>
            )}

            {hasSubjects ? (
              <>
                <View style={styles.metricRow}>
                  <MetricCard
                    icon="book-outline"
                    tone="blue"
                    value={String(metrics.subjects)}
                    label="Subjects"
                    loading={isInitialLoading}
                  />
                  <MetricCard
                    icon="people-outline"
                    tone="purple"
                    value={String(metrics.students)}
                    label="Students"
                    loading={isInitialLoading}
                  />
                </View>
                <View style={styles.metricRow}>
                  <MetricCard
                    icon="layers-outline"
                    tone="green"
                    value={String(metrics.topics)}
                    label="Topics"
                    loading={isInitialLoading}
                  />
                  <MetricCard
                    icon="document-text-outline"
                    tone="orange"
                    value={String(metrics.materials)}
                    label="Learning Materials"
                    loading={isInitialLoading}
                  />
                </View>
              </>
            ) : null}

            {hasSubjects ? (
              <>
                <SectionHeader
                  title="My Subjects"
                  actionLabel="See all"
                  onAction={() => router.push('/instructor/mySubjects')}
                />
                {subjects.slice(0, 2).map((subject, index) => (
                  <SubjectRow
                    key={subject.recordKey ?? subject.id ?? `subject-${index}`}
                    subject={subject}
                    onOpen={() => router.push('/instructor/mySubjects')}
                  />
                ))}
              </>
            ) : (
              <EmptyState
                icon="book-outline"
                title="No subjects assigned"
                description="Your subjects will appear when your department adds them."
                actionLabel="My Subjects"
                onAction={() => router.push('/instructor/mySubjects')}
              />
            )}

            {hasActivity ? (
              <>
                <Text style={styles.sectionTitleStandalone}>Recent Student Activity</Text>
                <Card style={styles.activityCard}>
                  {activity.slice(0, 3).map((item, index) => (
                    <ActivityRow
                      key={item.id ?? `activity-${index}`}
                      item={item}
                      isLast={index === Math.min(activity.length, 3) - 1}
                    />
                  ))}
                </Card>
              </>
            ) : (
              <EmptyState
                icon="pulse-outline"
                title="No student activity"
                description="Topic views and completions will appear here."
              />
            )}
          </>
        )}
      </ScrollView>

      <InstructorTabBar activeKey="home" />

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
            accessibilityLabel="Dismiss log out dialog"
            onPress={() => !loggingOut && setLogoutVisible(false)}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.dialog}>
            <Text style={styles.dialogTitle}>Log out of ScanFusion?</Text>
            <Text style={styles.dialogDescription}>
              You’ll need to sign back in to manage your courses.
            </Text>
            <AppButton
              label="Log out"
              variant="destructive"
              fullWidth
              loading={loggingOut}
              onPress={handleLogOut}
              style={styles.dialogButton}
            />
            <AppButton
              label="Cancel"
              variant="secondary"
              fullWidth
              disabled={loggingOut}
              onPress={() => setLogoutVisible(false)}
              style={styles.dialogButton}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    gap: 16,
  },

  greeting: { gap: 4 },
  greetingDate: {
    color: colors.blueDark,
    fontSize: 11,
    fontWeight: '700',
    lineHeight: 14,
    letterSpacing: 0.3,
  },
  greetingTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 34,
    letterSpacing: -0.65,
  },

  welcomeCard: {
    minHeight: 94,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 16,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  scanWave: {
    position: 'absolute',
    right: -36,
    top: -6,
    width: 140,
    height: 140,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanRing: {
    position: 'absolute',
    borderRadius: 999,
    borderWidth: 2,
    borderColor: 'rgba(191, 216, 255, 0.28)',
  },
  scanRingOuter: { width: 140, height: 140 },
  scanRingMid: { width: 104, height: 104 },
  scanRingInner: { width: 68, height: 68 },
  welcomeEyebrow: {
    color: '#DBEAFE',
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 13,
    letterSpacing: 0.4,
  },
  welcomeTitle: {
    color: colors.surface,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 23,
    marginTop: 5,
  },
  welcomeSubtitle: {
    color: '#E0EAFF',
    fontSize: 12,
    lineHeight: 16,
    marginTop: 5,
    maxWidth: '75%',
  },

  consultationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 8,
  },
  consultationCopy: { flex: 1, marginLeft: 8, gap: 4 },
  consultationTitle: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 18 },
  consultationMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  metricRow: { flexDirection: 'row', gap: 10 },
  metricCard: {
    flex: 1,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 5,
  },
  metricHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  metricValue: { color: colors.text, fontSize: 22, fontWeight: '700', lineHeight: 28 },
  metricLabel: { color: colors.muted, fontSize: 12, fontWeight: '500', lineHeight: 16 },

  subjectRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 8,
  },
  subjectRowCopy: { flex: 1, marginLeft: 8, gap: 4 },
  subjectRowTitle: { color: colors.text, fontSize: 16, fontWeight: '700', lineHeight: 21 },
  subjectRowMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  sectionTitleStandalone: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 23,
    marginBottom: -4,
  },

  activityCard: { paddingVertical: 14, paddingHorizontal: 16, gap: 12 },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingBottom: 12 },
  activityRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  activityCopy: { flex: 1, marginLeft: 8, gap: 4 },
  activityName: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 18 },
  activityMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: colors.overlay,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 20,
    backgroundColor: colors.surface,
    padding: 20,
  },
  dialogTitle: { color: colors.text, fontSize: 22, fontWeight: '700', lineHeight: 28 },
  dialogDescription: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 18,
    marginTop: 12,
  },
  dialogButton: { marginTop: 16 },
});
