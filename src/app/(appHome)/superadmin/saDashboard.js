import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ProgramChairDeleteDialog from '../../../components/ProgramChairDeleteDialog';
import ProgramChairForm from '../../../components/ProgramChairForm';
import SuperAdminShell from '../../../components/SuperAdminShell';
import axiosInstance from '../../../helpers/axiosInstance';

const colors = {
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#586F8C',
  muted: '#7C899A',
  mutedBlue: '#6E88B2',
  blue: '#2D63FF',
  border: '#DCE6F2',
  lightBlue: '#E8F0FF',
  white: '#FFFFFF',
  background: '#F7F9FC',
};

function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function splitName(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return { firstName: '', lastName: '' };
  if (parts.length === 1) return { firstName: parts[0], lastName: '' };
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
}

function formatChairItem(chair, index) {
  const deptObj =
    chair?.department && typeof chair.department === 'object'
      ? chair.department
      : null;

  const firstName =
    chair?.first_name ?? chair?.firstName ?? splitName(chair?.name).firstName;
  const lastName =
    chair?.last_name ?? chair?.lastName ?? splitName(chair?.name).lastName;
  const fullName =
    chair?.name ??
    [firstName, lastName].filter(Boolean).join(' ') ??
    'Program Chair';

  const deptCode =
    chair?.department_code ??
    chair?.departmentCode ??
    deptObj?.code ??
    deptObj?.department_code ??
    '';
  const deptName =
    (typeof chair?.department === 'string' ? chair.department : null) ??
    deptObj?.name ??
    deptObj?.department_name ??
    chair?.department_name ??
    chair?.departmentName ??
    'Unassigned Department';

  const instructorsRaw =
    chair?.instructors_count ??
    deptObj?.instructors_count ??
    chair?.instructors ??
    0;
  const studentsRaw =
    chair?.students_count ??
    deptObj?.students_count ??
    chair?.students ??
    0;

  const instructorsLabel =
    typeof instructorsRaw === 'number'
      ? `${instructorsRaw} instructors`
      : String(instructorsRaw);
  const studentsLabel =
    typeof studentsRaw === 'number'
      ? `${studentsRaw} students`
      : String(studentsRaw);

  const rawDate = chair?.updated_at ?? chair?.updated ?? '';
  const parsedDate = rawDate ? new Date(rawDate) : null;
  const updatedLabel =
    parsedDate && !Number.isNaN(parsedDate.getTime())
      ? parsedDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        })
      : String(rawDate);

  return {
    id: chair?.id ?? chair?.email ?? String(index),
    firstName,
    lastName,
    name: fullName,
    email: chair?.email ?? '',
    departmentId: chair?.department_id ?? deptObj?.id ?? null,
    departmentCode: deptCode,
    departmentName: deptName,
    department: deptCode ? `${deptCode} · ${deptName}` : deptName,
    instructors: instructorsLabel,
    students: studentsLabel,
    updated: updatedLabel,
    isNew: false,
  };
}

function MetricCard({ icon, value, label }) {
  return (
    <View style={styles.metricCard}>
      <Ionicons name={icon} size={21} color={colors.blue} />
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function ProgramChairCard({ chair, onPress }) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.chairCard,
        pressed && styles.cardPressed,
      ]}
      onPress={() => onPress?.(chair)}
    >
      <View style={styles.chairMain}>
        <View style={styles.chairIcon}>
          <Ionicons name="shield-checkmark-outline" size={21} color={colors.blue} />
        </View>
        <View style={styles.chairIdentity}>
          <Text style={styles.chairName}>{chair.name}</Text>
          <Text style={styles.chairEmail}>{chair.email}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.secondary} />
      </View>
      <Text style={styles.chairDepartment}>{chair.department}</Text>
      <View style={styles.chairFooter}>
        <Text style={styles.chairStats}>
          {chair.instructors} · {chair.students}
        </Text>
        <Text style={styles.chairUpdated}>{chair.updated}</Text>
      </View>
    </Pressable>
  );
}

export default function SuperAdminDashboard() {
  const router = useRouter();
  const [metrics, setMetrics] = useState({
    program_chairs: 0,
    active_instructors: 0,
    departments: 0,
  });
  const [programChairs, setProgramChairs] = useState([]);
  const [selectedChair, setSelectedChair] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      const [chairsRes, instructorsRes, departmentsRes] = await Promise.all([
        axiosInstance.get('/admin/program-chairs'),
        axiosInstance.get('/admin/instructors'),
        axiosInstance.get('/admin/departments'),
      ]);

      const chairsJson = chairsRes.data;
      const instructorsJson = instructorsRes.data;
      const departmentsJson = departmentsRes.data;

      const chairsList = toList(chairsJson);
      const instructorsList = toList(instructorsJson);
      const departmentsList = toList(departmentsJson);

      const activeInstructorsCount = instructorsList.filter((item) => {
        if (!item?.status) return true;
        return String(item.status).toLowerCase() === 'active';
      }).length;

      setMetrics({
        program_chairs: chairsJson?.meta?.total ?? chairsList.length,
        active_instructors:
          instructorsJson?.meta?.total ?? activeInstructorsCount,
        departments: departmentsJson?.meta?.total ?? departmentsList.length,
      });

      setProgramChairs(chairsList.slice(0, 5).map(formatChairItem));
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401) {
        setError('Unauthenticated (401). Mag-login muna bago i-access ang dashboard.');
      } else {
        setError(
          err?.response?.data?.message ||
            err?.message ||
            'Hindi ma-load ang dashboard data.'
        );
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard(false);
  }, [fetchDashboard]);

  const handleRefresh = () => {
    fetchDashboard(true);
  };

  const handleManageChairs = () => {
    router.push('/superadmin/saProgramChairs');
  };

  const handleChairPress = (chair) => {
    setDeleteOpen(false);
    setSelectedChair(chair);
  };

  const closeChairForm = () => {
    setDeleteOpen(false);
    setSelectedChair(null);
  };

  const handleSaveChair = async (updatedChair) => {
    try {
      const combinedName =
        updatedChair.name ||
        [updatedChair.firstName, updatedChair.lastName]
          .filter(Boolean)
          .join(' ')
          .trim();

      const payload = {
        name: combinedName,
        first_name: updatedChair.firstName ?? '',
        last_name: updatedChair.lastName ?? '',
        email: updatedChair.email,
        department_id: updatedChair.departmentId ?? null,
        department_code: updatedChair.departmentCode ?? '',
        department_name: updatedChair.departmentName ?? '',
      };

      await axiosInstance.put(
        `/admin/program-chairs/${updatedChair.id}`,
        payload,
      );

      setSelectedChair(null);
      await fetchDashboard(true);
    } catch (err) {
      Alert.alert(
        'Error',
        err?.response?.data?.message ||
          err?.message ||
          'Hindi na-save ang pagbabago sa program chair.',
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedChair?.id) {
      closeChairForm();
      return;
    }

    try {
      await axiosInstance.delete(`/admin/program-chairs/${selectedChair.id}`);
      closeChairForm();
      await fetchDashboard(true);
    } catch (err) {
      Alert.alert(
        'Error',
        err?.response?.data?.message ||
          err?.message ||
          'Hindi na-delete ang program chair.',
      );
    }
  };

  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  if (selectedChair) {
    return (
      <SafeAreaView style={styles.editScreen} edges={['top', 'bottom']}>
        <View style={styles.editHeader}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Back to dashboard"
            onPress={closeChairForm}
            style={styles.backButton}
          >
            <Ionicons name="chevron-back" size={20} color={colors.text} />
          </Pressable>
          <View style={styles.editHeaderCopy}>
            <Text style={styles.editBrand}>ScanFusion</Text>
            <Text style={styles.editWorkspace}>SUPERADMIN WORKSPACE</Text>
          </View>
        </View>

        <View style={styles.formWrapper}>
          <ProgramChairForm
            chair={selectedChair}
            onDelete={() => setDeleteOpen(true)}
            onSave={handleSaveChair}
          />
          {deleteOpen && (
            <ProgramChairDeleteDialog
              onCancel={() => setDeleteOpen(false)}
              onConfirm={handleConfirmDelete}
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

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
        <Text style={styles.date}>{formattedDate}</Text>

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
          <MetricCard
            icon="shield-checkmark-outline"
            value={loading ? '—' : String(metrics.program_chairs)}
            label="Program Chairs"
          />
          <MetricCard
            icon="people-outline"
            value={loading ? '—' : String(metrics.active_instructors)}
            label="Active Instructors"
          />
          <MetricCard
            icon="business-outline"
            value={loading ? '—' : String(metrics.departments)}
            label="Departments"
          />
        </View>

        <View style={styles.sectionHeading}>
          <View>
            <Text style={styles.sectionTitle}>Program Chairs</Text>
            <Text style={styles.sectionSubtitle}>Assignments across departments</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={handleManageChairs}
            hitSlop={8}
          >
            <Text style={styles.sectionAction}>Manage chairs</Text>
          </Pressable>
        </View>

        {loading && !refreshing ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="small" color={colors.blue} />
          </View>
        ) : error ? (
          <View style={styles.stateBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : programChairs.length === 0 ? (
          <View style={styles.stateBox}>
            <Text style={styles.emptyText}>No program chairs found yet.</Text>
          </View>
        ) : (
          programChairs.map((chair) => (
            <ProgramChairCard
              key={chair.id}
              chair={chair}
              onPress={handleChairPress}
            />
          ))
        )}
      </ScrollView>
    </SuperAdminShell>
  );
}

const styles = StyleSheet.create({
  editScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  editHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 19,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  editHeaderCopy: {
    flex: 1,
  },
  editBrand: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
  },
  editWorkspace: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 2,
  },
  formWrapper: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 22,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 5,
  },
  date: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  welcomeCard: {
    minHeight: 96,
    overflow: 'hidden',
    backgroundColor: colors.navy,
    borderRadius: 17,
    marginTop: 15,
    paddingHorizontal: 15,
    paddingVertical: 14,
    justifyContent: 'center',
  },
  welcomeCopy: {
    zIndex: 1,
  },
  welcomeEyebrow: {
    color: '#D5E4F9',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.35,
  },
  welcomeTitle: {
    color: colors.white,
    fontSize: 19,
    fontWeight: '800',
    marginTop: 5,
  },
  semester: {
    color: '#E1EAF8',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  radar: {
    position: 'absolute',
    right: 10,
    top: 11,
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
    gap: 10,
    marginTop: 12,
  },
  metricCard: {
    flex: 1,
    minHeight: 104,
    padding: 12,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  metricValue: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '800',
    marginTop: 6,
  },
  metricLabel: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 16,
    marginTop: 3,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 12,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionSubtitle: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  sectionAction: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  chairCard: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    marginBottom: 12,
  },
  cardPressed: {
    opacity: 0.85,
  },
  chairMain: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chairIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  chairIdentity: {
    flex: 1,
  },
  chairName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  chairEmail: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  chairDepartment: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
  },
  chairFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 10,
    paddingTop: 8,
  },
  chairStats: {
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  chairUpdated: {
    color: colors.secondary,
    fontSize: 12,
  },
  stateBox: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    padding: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  emptyText: {
    color: colors.secondary,
    fontSize: 13,
    textAlign: 'center',
  },
});