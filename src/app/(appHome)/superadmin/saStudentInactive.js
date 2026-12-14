import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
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
import {
  archiveStudentAPI,
  getInactiveStudentsAPI,
} from '../../../api/Archive/archive_students';
import StudentReviewDialog from '../../../components/StudentReviewDialog';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function normalizeInactiveStudent(item, index) {
  const firstName = item?.first_name ?? '';
  const middleName = item?.middle_name ?? '';
  const lastName = item?.last_name ?? '';
  const deptObj =
    item?.department && typeof item.department === 'object'
      ? item.department
      : null;

  return {
    recordId: item?.id ?? null,
    id: item?.student_id ?? String(item?.id ?? `STU-${index}`),
    name:
      [firstName, middleName, lastName].filter(Boolean).join(' ') || 'Student',
    email: item?.email ?? '',
    department:
      deptObj?.department_code ??
      item?.department_code ??
      (typeof item?.department === 'string' ? item.department : ''),
    yearLevel: item?.year_level ?? '',
    section: item?.section ?? '',
    schoolYear: item?.school_year ?? '',
  };
}

function InactiveStudentCard({ student, selected, onToggle }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${student.name}, ${student.id}`}
      accessibilityState={{ checked: selected }}
      onPress={onToggle}
      style={[styles.studentCard, selected && styles.studentCardSelected]}
    >
      <View style={[styles.checkbox, !selected && styles.checkboxUnselected]}>
        {selected && <Ionicons name="checkmark" size={22} color={colors.blue} />}
      </View>
      <View style={styles.studentDetails}>
        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentId}>{student.id}</Text>
        <Text style={styles.studentPlacement}>
          {[student.department, student.yearLevel, student.section]
            .filter(Boolean)
            .join(' · ')}
          {student.schoolYear ? ` · SY ${student.schoolYear}` : ''} · Inactive
        </Text>
      </View>
    </Pressable>
  );
}

export default function SuperAdminInactiveStudents() {
  const [students, setStudents] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [reviewOpen, setReviewOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  const fetchInactive = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      const res = await getInactiveStudentsAPI({ per_page: 100 });
      const list = toList(res).map(normalizeInactiveStudent);
      setStudents(list);
      setSelectedIds((current) =>
        current.filter((id) => list.some((student) => student.id === id)),
      );
    } catch (err) {
      setError(
        err?.response?.data?.message ||
        err?.message ||
        'Unable to load inactive students.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchInactive(false);
    }, [fetchInactive]),
  );

  const selectedStudents = useMemo(
    () => students.filter((student) => selectedIds.includes(student.id)),
    [students, selectedIds],
  );

  const toggleStudent = (studentId) => {
    setSelectedIds((currentIds) =>
      currentIds.includes(studentId)
        ? currentIds.filter((id) => id !== studentId)
        : [...currentIds, studentId],
    );
  };

  const allSelected = students.length > 0 && selectedIds.length === students.length;

  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : students.map((student) => student.id));
  };

  const handleArchive = async ({ reason = 'inactive' } = {}) => {
    if (archiving || selectedStudents.length === 0) return;

    const failures = [];
    let archived = 0;

    try {
      setArchiving(true);
      for (const student of selectedStudents) {
        try {
          await archiveStudentAPI(student.recordId ?? student.id, reason);
          archived += 1;
        } catch {
          failures.push(student.name);
        }
      }
    } finally {
      setArchiving(false);
    }

    setReviewOpen(false);
    setSelectedIds([]);
    await fetchInactive(true);

    if (failures.length) {
      Alert.alert(
        'Partially completed',
        `${archived} archived. ${failures.length} could not be archived:\n${failures
          .slice(0, 5)
          .join(', ')}${failures.length > 5 ? '…' : ''}`,
      );
    } else {
      Alert.alert(
        'Archived',
        `${archived} ${archived === 1 ? 'student' : 'students'} moved to the archive.`,
      );
    }
  };

  const count = selectedIds.length;

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchInactive(true)}
              colors={[colors.blue]}
              tintColor={colors.blue}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>STUDENT MANAGEMENT</Text>
          <Text style={styles.title}>Select inactive students</Text>
          <Text style={styles.subtitle}>
            Only inactive records can be archived or permanently removed.
          </Text>

          {students.length > 0 ? (
            <View style={styles.toolbar}>
              <Pressable
                accessibilityRole="button"
                onPress={toggleAll}
                style={styles.toggleAllButton}
              >
                <Text style={styles.toggleAllText}>
                  {allSelected ? 'Clear selection' : 'Select all'}
                </Text>
              </Pressable>
              <Text style={styles.toolbarCount}>{students.length} inactive</Text>
            </View>
          ) : null}

          <View style={styles.studentList}>
            {loading && !refreshing ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="small" color={colors.blue} />
              </View>
            ) : error ? (
              <Text style={styles.errorState}>{error}</Text>
            ) : students.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="checkmark-done-circle-outline"
                  size={26}
                  color={colors.blue}
                />
                <Text style={styles.emptyTitle}>No inactive students</Text>
                <Text style={styles.emptyText}>
                  Deactivate a student from the Students page to review them here.
                </Text>
              </View>
            ) : (
              students.map((student) => (
                <InactiveStudentCard
                  key={student.id}
                  onToggle={() => toggleStudent(student.id)}
                  selected={selectedIds.includes(student.id)}
                  student={student}
                />
              ))
            )}
          </View>

          <Text style={styles.selectedCount}>{count} selected</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: count === 0 }}
            disabled={count === 0}
            onPress={() => setReviewOpen(true)}
            style={[styles.reviewButton, count === 0 && styles.reviewButtonDisabled]}
          >
            <Text style={styles.reviewButtonText}>
              Review {count} {count === 1 ? 'student' : 'students'}
            </Text>
          </Pressable>
        </ScrollView>

        {reviewOpen && (
          <StudentReviewDialog
            archiving={archiving}
            onCancel={() => setReviewOpen(false)}
            onConfirm={handleArchive}
            students={selectedStudents}
          />
        )}
      </View>
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: 19,
    paddingTop: 31,
    paddingBottom: 24,
    backgroundColor: colors.background,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 17,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
  },
  toggleAllButton: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.lightBlue,
  },
  toggleAllText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '700',
  },
  toolbarCount: {
    color: colors.secondary,
    fontSize: 12,
    fontWeight: '700',
  },
  studentList: {
    gap: 13,
    marginTop: 14,
  },
  studentCard: {
    minHeight: 88,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  studentCardSelected: {
    borderColor: colors.blue,
  },
  checkbox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
  },
  checkboxUnselected: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
  },
  studentId: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  studentPlacement: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  loaderBox: {
    paddingVertical: 30,
    alignItems: 'center',
  },
  errorState: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 20,
    textAlign: 'center',
  },
  emptyCard: {
    padding: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
    marginTop: 8,
  },
  emptyText: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
    textAlign: 'center',
  },
  selectedCount: {
    color: colors.secondary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 16,
  },
  reviewButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#B91F35',
    marginTop: 16,
  },
  reviewButtonDisabled: {
    opacity: 0.55,
  },
  reviewButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
});
