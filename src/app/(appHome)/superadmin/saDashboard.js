import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import SuperAdminShell from '../../../components/SuperAdminShell';

const programChairs = [
  {
    name: 'Maria Santos',
    email: 'm.santos@scanfusion.edu',
    department: 'CCS · College of Computer Studies',
    instructors: '12 instructors',
    students: '386 students',
    updated: 'Aug 12, 2026',
  },
  {
    name: 'Daniel Reyes',
    email: 'd.reyes@scanfusion.edu',
    department: 'COE · College of Engineering',
    instructors: '9 instructors',
    students: '241 students',
    updated: 'Aug 19, 2026',
  },
];

function MetricCard({ icon, value, label }) {
  return (
    <View style={styles.metricCard}>
      <Ionicons name={icon} size={19} color={colors.blue} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function ProgramChairCard({ chair }) {
  return (
    <View style={styles.chairCard}>
      <View style={styles.chairMain}>
        <View style={styles.chairIcon}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.blue} />
        </View>
        <View style={styles.chairIdentity}>
          <Text style={styles.chairName}>{chair.name}</Text>
          <Text style={styles.chairEmail}>{chair.email}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.mutedBlue} />
      </View>
      <Text style={styles.chairDepartment}>{chair.department}</Text>
      <View style={styles.chairFooter}>
        <Text style={styles.chairStats}>
          {chair.instructors} · {chair.students}
        </Text>
        <Text style={styles.chairUpdated}>{chair.updated}</Text>
      </View>
    </View>
  );
}

const colors = {
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#68778C',
  muted: '#7C899A',
  mutedBlue: '#6E88B2',
  blue: '#2D63D8',
  border: '#E1E7EF',
  lightBlue: '#EAF1FF',
  white: '#FFFFFF',
};

export default function SuperAdminDashboard() {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 350);
  };

  return (
    <SuperAdminShell activeTab="dashboard">
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.blue]}
            tintColor={colors.blue}
          />
        }
      >
        <Text style={styles.eyebrow}>SYSTEM OVERVIEW</Text>
        <Text style={styles.title}>Dashboard</Text>
        <Text style={styles.date}>Monday, December 7, 2026</Text>

        <View style={styles.welcomeCard}>
          <View style={styles.welcomeCopy}>
            <Text style={styles.welcomeEyebrow}>ACADEMIC WORKSPACE</Text>
            <Text style={styles.welcomeTitle}>Welcome back, Admin</Text>
            <Text style={styles.semester}>2026–2027  /  1st Semester</Text>
          </View>
          <View style={styles.radar}>
            <View style={styles.radarRingOuter}>
              <View style={styles.radarRingMiddle}>
                <View style={styles.radarRingInner}>
                  <View style={styles.radarDot} />
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <MetricCard icon="shield-checkmark-outline" value="8" label="Program Chairs" />
          <MetricCard icon="people-outline" value="42" label="Active Instructors" />
          <MetricCard icon="business-outline" value="6" label="Departments" />
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Program Chairs</Text>
            <Text style={styles.sectionSubtitle}>Assignments across departments</Text>
          </View>
          <Text style={styles.sectionAction}>Manage chairs</Text>
        </View>

        {programChairs.map((chair) => (
          <ProgramChairCard key={chair.email} chair={chair} />
        ))}
      </ScrollView>
    </SuperAdminShell>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 20,
    paddingBottom: 22,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.45,
  },
  title: {
    color: colors.text,
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    marginTop: 4,
  },
  date: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  welcomeCard: {
    minHeight: 88,
    overflow: 'hidden',
    backgroundColor: colors.navy,
    borderRadius: 17,
    marginTop: 17,
    paddingHorizontal: 14,
    paddingVertical: 13,
    justifyContent: 'center',
  },
  welcomeCopy: {
    zIndex: 1,
  },
  welcomeEyebrow: {
    color: '#D5E4F9',
    fontSize: 8,
    fontWeight: '800',
    letterSpacing: 0.35,
  },
  welcomeTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '800',
    marginTop: 5,
  },
  semester: {
    color: '#E1EAF8',
    fontSize: 10,
    marginTop: 4,
  },
  radar: {
    position: 'absolute',
    right: 9,
    top: 8,
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRingOuter: {
    width: 70,
    height: 70,
    borderWidth: 1,
    borderColor: 'rgba(190, 211, 240, 0.35)',
    borderRadius: 35,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRingMiddle: {
    width: 48,
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(190, 211, 240, 0.45)',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarRingInner: {
    width: 24,
    height: 24,
    borderWidth: 1,
    borderColor: 'rgba(190, 211, 240, 0.55)',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radarDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#DCEBFF',
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  metricCard: {
    flex: 1,
    minHeight: 94,
    padding: 10,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  metricValue: {
    color: colors.text,
    fontSize: 21,
    lineHeight: 25,
    fontWeight: '800',
    marginTop: 5,
  },
  metricLabel: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 12,
    marginTop: 2,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 17,
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: colors.secondary,
    fontSize: 10,
    marginTop: 3,
  },
  sectionAction: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '700',
  },
  chairCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    paddingHorizontal: 11,
    paddingTop: 11,
    paddingBottom: 9,
    marginBottom: 10,
  },
  chairMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chairIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 9,
  },
  chairIdentity: {
    flex: 1,
  },
  chairName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  chairEmail: {
    color: colors.secondary,
    fontSize: 9,
    marginTop: 2,
  },
  chairDepartment: {
    color: colors.secondary,
    fontSize: 9,
    marginTop: 8,
  },
  chairFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#EDF0F4',
    marginTop: 8,
    paddingTop: 7,
  },
  chairStats: {
    color: colors.text,
    fontSize: 8,
    fontWeight: '600',
  },
  chairUpdated: {
    color: colors.secondary,
    fontSize: 8,
  },
});
