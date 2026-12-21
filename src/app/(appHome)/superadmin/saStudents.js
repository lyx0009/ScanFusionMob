import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { deactivateStudentAPI } from '../../../api/Archive/archive_students';
import StudentActionsSheet from '../../../components/StudentActionsSheet';
import StudentDeactivateDialog from '../../../components/StudentDeactivateDialog';
import StudentEditForm from '../../../components/StudentEditForm';
import { toDepartmentOptions } from '../../../components/StudentFormFields';
import StudentFiltersSheet from '../../../components/StudentFiltersSheet';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';
import { superAdminIcons, superAdminType } from '../../../theme/superadmin';

const initialFilters = {
  department: 'All departments',
  yearLevel: 'All year levels',
  section: 'All sections',
  status: 'All',
};

function toStudentList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function normalizeStudent(item, index) {
  const firstName = item?.first_name ?? item?.firstName ?? '';
  const middleName = item?.middle_name ?? item?.middleName ?? '';
  const lastName = item?.last_name ?? item?.lastName ?? '';
  const fullName =
    item?.name ||
    [firstName, middleName, lastName].filter(Boolean).join(' ') ||
    'Student';

  const rawStatus = String(item?.status ?? 'Active').toLowerCase();
  const status = rawStatus === 'inactive' ? 'Inactive' : 'Active';

  const deptObj =
    item?.department && typeof item.department === 'object'
      ? item.department
      : null;

  return {
    recordId: item?.id ?? null,
    id: item?.student_id ?? item?.studentId ?? String(item?.id ?? `STU-${index}`),
    name: fullName,
    firstName,
    middleName,
    lastName,
    email: item?.email ?? '',
    department:
      item?.department_code ??
      deptObj?.department_code ??
      deptObj?.code ??
      (typeof item?.department === 'string' ? item.department : ''),
    departmentId: item?.department_id ?? deptObj?.id ?? null,
    yearLevel: item?.year_level ?? item?.yearLevel ?? '',
    section: item?.section ?? '',
    status,
  };
}

function toPagination(payload) {
  const meta = payload?.meta;
  return {
    current: Number(meta?.current_page ?? 1),
    last: Number(meta?.last_page ?? 1),
    total: Number(meta?.total ?? 0),
  };
}

function StudentCard({ student, onMore }) {
  const isActive = student.status === 'Active';

  return (
    <View style={styles.studentCard}>
      <View style={styles.studentTopRow}>
        <View style={styles.studentIcon}>
          <MaterialCommunityIcons name="school-outline" size={superAdminIcons.card} color={colors.blue} />
        </View>
        <View style={styles.studentIdentity}>
          <Text style={styles.studentName}>{student.name}</Text>
          <Text style={styles.studentId}>{student.id}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${student.name}`}
          onPress={onMore}
          style={styles.moreButton}
        >
          <Ionicons name="ellipsis-horizontal" size={superAdminIcons.more} color={colors.secondary} />
        </Pressable>
      </View>
      <View style={[styles.statusBadge, isActive ? styles.activeBadge : styles.inactiveBadge]}>
        <Text style={[styles.statusText, isActive ? styles.activeText : styles.inactiveText]}>
          {student.status}
        </Text>
      </View>
      <View style={styles.studentDivider} />
      <Text style={styles.studentEmail}>{student.email}</Text>
      <Text style={styles.studentPlacement}>
        {student.department} · {student.yearLevel} / {student.section}
      </Text>
    </View>
  );
}

export default function SuperAdminStudents() {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [templateVisible, setTemplateVisible] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [deactivatingStudent, setDeactivatingStudent] = useState(null);
  const [pagination, setPagination] = useState({ current: 1, last: 1, total: 0 });
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchStudents = useCallback(async (isRefresh = false, targetPage = 1) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else if (targetPage > 1) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }
      setError('');

      const [studentsRes, deptsRes] = await Promise.all([
        axiosInstance.get('/admin/students', { params: { page: targetPage } }),
        axiosInstance.get('/admin/departments'),
      ]);
      const list = toStudentList(studentsRes.data).map(normalizeStudent);
      setStudents((current) => {
        if (targetPage === 1) return list;
        const seen = new Set(current.map((student) => student.recordId));
        return [...current, ...list.filter((student) => !seen.has(student.recordId))];
      });
      setPagination(toPagination(studentsRes.data));
      setDepartments(toStudentList(deptsRes.data));
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Unable to load students.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  const loadMore = () => {
    if (loading || refreshing || loadingMore) return;
    if (pagination.current >= pagination.last) return;
    fetchStudents(false, pagination.current + 1);
  };

  useFocusEffect(
    useCallback(() => {
      fetchStudents(false, 1);
    }, [fetchStudents]),
  );

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        !query ||
        [student.name, student.id, student.email].some((value) =>
          String(value || '').toLowerCase().includes(query),
        );
      const matchesDepartment =
        appliedFilters.department === 'All departments' ||
        student.department === appliedFilters.department;
      const matchesYear =
        appliedFilters.yearLevel === 'All year levels' ||
        student.yearLevel === appliedFilters.yearLevel;
      const matchesSection =
        appliedFilters.section === 'All sections' ||
        student.section === appliedFilters.section;
      const matchesStatus =
        appliedFilters.status === 'All' || student.status === appliedFilters.status;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesYear &&
        matchesSection &&
        matchesStatus
      );
    });
  }, [appliedFilters, search, students]);

  const handleSaveEdit = async (updatedStudent) => {
    if (saving) return;

    const targetId = editingStudent?.recordId ?? editingStudent?.id;
    const matchedDepartment = departments.find(
      (dept) =>
        String(dept?.department_code ?? dept?.code ?? '')
          .trim()
          .toUpperCase() ===
        String(updatedStudent.department ?? '').trim().toUpperCase(),
    );
    const departmentId =
      matchedDepartment?.id ?? editingStudent?.departmentId ?? null;

    if (!departmentId) {
      Alert.alert(
        'Department unavailable',
        'Re-select the department from the list before saving.',
      );
      return;
    }

    try {
      setSaving(true);
      await axiosInstance.put(`/admin/students/${encodeURIComponent(targetId)}`, {
        student_id: updatedStudent.id ?? editingStudent?.id,
        first_name: updatedStudent.firstName,
        middle_name: updatedStudent.middleName || null,
        last_name: updatedStudent.lastName,
        email: updatedStudent.email,
        department_id: departmentId,
        year_level: updatedStudent.yearLevel,
        section: updatedStudent.section,
      });

      setEditingStudent(null);
      await fetchStudents(true, 1);
    } catch (err) {
      Alert.alert(
        'Update Failed',
        err?.response?.data?.message ||
          err?.message ||
          'Unable to update student record.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    if (!deactivatingStudent || saving) return;

    const targetId = deactivatingStudent.recordId ?? deactivatingStudent.id;
    try {
      setSaving(true);
      await deactivateStudentAPI(targetId);
      setDeactivatingStudent(null);
      await fetchStudents(true, 1);
    } catch (err) {
      Alert.alert(
        'Deactivate Failed',
        err?.response?.data?.message ||
          err?.message ||
          'Unable to deactivate student.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <StudentWorkflowShell
      onBack={editingStudent ? () => setEditingStudent(null) : undefined}
    >
      {editingStudent ? (
        <StudentEditForm
          departmentOptions={toDepartmentOptions(departments)}
          onSave={handleSaveEdit}
          student={editingStudent}
        />
      ) : (
        <View style={styles.body}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchStudents(true, 1)}
                colors={[colors.blue]}
                tintColor={colors.blue}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
            <Text style={styles.title}>Students</Text>
            <Text style={styles.subtitle}>
              {students.length} of {Math.max(pagination.total, students.length)}{' '}
              {pagination.total === 1 ? 'student' : 'students'} loaded.
            </Text>

            <View style={styles.searchRow}>
              <View style={styles.searchField}>
                <Ionicons name="search-outline" size={superAdminIcons.search} color={colors.secondary} />
                <TextInput
                  accessibilityLabel="Search students"
                  autoCapitalize="none"
                  onChangeText={setSearch}
                  placeholder="Search students"
                  placeholderTextColor={colors.secondary}
                  style={styles.searchInput}
                  value={search}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setFilters(appliedFilters);
                  setFiltersVisible(true);
                }}
                style={styles.filterButton}
              >
                <Text style={styles.filterButtonText}>Filters</Text>
                <Ionicons name="options-outline" size={superAdminIcons.tool} color={colors.blue} />
              </Pressable>
            </View>

            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saStudentAdd')}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>+ Add</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saStudentImport')}
                style={styles.importButton}
              >
                <Text style={styles.importButtonText}>Import CSV</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setTemplateVisible(true)}
                style={styles.templateButton}
              >
                <Text style={styles.templateButtonText}>Template</Text>
              </Pressable>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/superadmin/saStudentInactive')}
              style={styles.inactiveButton}
            >
              <Text style={styles.inactiveButtonText}>Select inactive students</Text>
            </Pressable>

            <View style={styles.studentList}>
              {loading && !refreshing ? (
                <View style={styles.loaderBox}>
                  <ActivityIndicator size="small" color={colors.blue} />
                </View>
              ) : error ? (
                <Text style={styles.errorState}>{error}</Text>
              ) : (
                <>
                  {visibleStudents.map((student) => (
                    <StudentCard
                      key={String(student.recordId ?? student.id)}
                      onMore={() => setSelectedStudent(student)}
                      student={student}
                    />
                  ))}
                  {visibleStudents.length === 0 && (
                    <Text style={styles.emptyState}>No students match these filters.</Text>
                  )}
                  {pagination.current < pagination.last && (
                    <Pressable
                      accessibilityRole="button"
                      disabled={loadingMore}
                      onPress={loadMore}
                      style={styles.loadMoreButton}
                    >
                      {loadingMore ? (
                        <ActivityIndicator size="small" color={colors.blue} />
                      ) : (
                        <Text style={styles.loadMoreText}>
                          Load more ({pagination.current}/{pagination.last})
                        </Text>
                      )}
                    </Pressable>
                  )}
                </>
              )}
            </View>
          </ScrollView>

          {filtersVisible && (
            <StudentFiltersSheet
              departments={departments}
              filters={filters}
              onApply={() => {
                setAppliedFilters(filters);
                setFiltersVisible(false);
              }}
              onCancel={() => {
                setFilters(appliedFilters);
                setFiltersVisible(false);
              }}
              onChange={(key, value) => {
                setFilters((current) => ({ ...current, [key]: value }));
              }}
              onReset={() => setFilters(initialFilters)}
            />
          )}
          {templateVisible && (
            <StudentTemplateSheet onClose={() => setTemplateVisible(false)} />
          )}
          {selectedStudent && (
            <StudentActionsSheet
              onClose={() => setSelectedStudent(null)}
              onDeactivate={() => {
                setDeactivatingStudent(selectedStudent);
                setSelectedStudent(null);
              }}
              onEdit={() => {
                setEditingStudent(selectedStudent);
                setSelectedStudent(null);
              }}
              student={selectedStudent}
            />
          )}
          {deactivatingStudent && (
            <StudentDeactivateDialog
              onCancel={() => setDeactivatingStudent(null)}
              onConfirm={handleConfirmDeactivate}
            />
          )}
        </View>
      )}
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 22,
  },
  eyebrow: {
    color: colors.blue,
    ...superAdminType.eyebrow,
  },
  title: {
    color: colors.text,
    ...superAdminType.title,
    marginTop: 5,
  },
  subtitle: {
    color: colors.secondary,
    ...superAdminType.subtitle,
    marginTop: 3,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  searchField: {
    height: 44,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    color: colors.text,
    fontSize: 13,
  },
  filterButton: {
    height: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
  },
  filterButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 13,
  },
  addButton: {
    height: 44,
    minWidth: 58,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  importButton: {
    height: 44,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
  },
  importButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  templateButton: {
    height: 44,
    paddingHorizontal: 3,
    justifyContent: 'center',
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  inactiveButton: {
    height: 42,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 12,
  },
  inactiveButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  studentList: {
    gap: 12,
    marginTop: 13,
  },
  studentCard: {
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
  },
  studentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  studentIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  studentIdentity: {
    flex: 1,
  },
  studentName: {
    color: colors.text,
    ...superAdminType.cardTitle,
  },
  studentId: {
    color: colors.secondary,
    ...superAdminType.cardMeta,
    marginTop: 2,
  },
  moreButton: {
    width: 32,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9,
    marginTop: 10,
  },
  activeBadge: {
    backgroundColor: colors.activeBackground,
  },
  inactiveBadge: {
    backgroundColor: colors.inactiveBackground,
  },
  statusText: {
    ...superAdminType.pill,
  },
  activeText: {
    color: colors.activeText,
  },
  inactiveText: {
    color: colors.secondary,
  },
  studentDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 8,
    marginBottom: 8,
  },
  studentEmail: {
    color: colors.secondary,
    ...superAdminType.cardMeta,
  },
  studentPlacement: {
    color: colors.secondary,
    ...superAdminType.cardMeta,
    marginTop: 8,
  },
  loaderBox: {
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorState: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 20,
    textAlign: 'center',
  },
  emptyState: {
    color: colors.secondary,
    fontSize: 13,
    paddingVertical: 20,
    textAlign: 'center',
  },
  loadMoreButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 4,
  },
  loadMoreText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
});