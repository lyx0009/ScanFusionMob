import { Ionicons } from '@expo/vector-icons';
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
import DepartmentActionsSheet from '../../../components/DepartmentActionsSheet';
import DepartmentDeleteRulesDialog from '../../../components/DepartmentDeleteRulesDialog';
import DepartmentForm from '../../../components/DepartmentForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';
import { superAdminIcons, superAdminType } from '../../../theme/superadmin';

const DEPARTMENT_TEMPLATE_HEADERS = ['department_code', 'department_name'];
const DEPARTMENT_TEMPLATE_ROWS = [
  ['BSED', 'Bachelor of Secondary Education'],
  ['BEED', 'Bachelor of Elementary Education'],
];

function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function toPagination(payload) {
  const meta = payload?.meta;
  return {
    current: Number(meta?.current_page ?? 1),
    last: Number(meta?.last_page ?? 1),
    total: Number(meta?.total ?? 0),
  };
}

function normalizeDepartment(item, index) {
  return {
    id: item?.id ?? null,
    recordKey: item?.id ?? item?.department_code ?? `dept-${index}`,
    code: String(item?.department_code ?? item?.code ?? '').toUpperCase(),
    name: item?.department_name ?? item?.name ?? '',
    programChairs: 0,
    instructors: 0,
    students: 0,
    sections: 0,
    countsLoaded: false,
  };
}

function errorMessage(err, fallback) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const first = Object.values(errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return err?.response?.data?.message || err?.message || fallback;
}

/** Turn the server's { students, instructors, program_chairs, sections } into text. */
function describeLinks(links) {
  if (!links || typeof links !== 'object') return '';
  const labels = {
    students: ['student', 'students'],
    instructors: ['instructor', 'instructors'],
    program_chairs: ['program chair', 'program chairs'],
    sections: ['section', 'sections'],
  };
  return Object.entries(labels)
    .filter(([key]) => Number(links[key]) > 0)
    .map(([key, [one, many]]) => {
      const count = Number(links[key]);
      return `${count} ${count === 1 ? one : many}`;
    })
    .join(', ');
}

/** Iterate every page of a paginated admin endpoint. */
async function fetchAllPages(path) {
  const first = await axiosInstance.get(path, { params: { per_page: 100 } });
  const rows = [...toList(first.data)];
  const { last } = toPagination(first.data);
  for (let page = 2; page <= last; page += 1) {
    const res = await axiosInstance.get(path, { params: { per_page: 100, page } });
    rows.push(...toList(res.data));
  }
  return rows;
}

function DepartmentCard({ department, onMore }) {
  return (
    <View style={styles.departmentCard}>
      <View style={styles.departmentTopRow}>
        <View style={styles.departmentIcon}>
          <Ionicons name="business-outline" size={superAdminIcons.card} color={colors.blue} />
        </View>
        <View style={styles.departmentCopy}>
          <Text style={styles.departmentName}>{department.name}</Text>
          <Text style={styles.departmentCode}>{department.code}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${department.name}`}
          onPress={onMore}
          style={styles.moreButton}
        >
          <Ionicons name="ellipsis-horizontal" size={superAdminIcons.more} color={colors.secondary} />
        </Pressable>
      </View>
      <View style={styles.divider} />
      {department.countsLoaded ? (
        <>
          <Text style={styles.metricText}>
            {department.programChairs} Program{' '}
            {department.programChairs === 1 ? 'Chair' : 'Chairs'}
            {'  ·  '}
            {department.instructors} instructors
          </Text>
          <Text style={styles.metricText}>
            {department.students} students
            {'  ·  '}
            {department.sections} {department.sections === 1 ? 'section' : 'sections'}
          </Text>
        </>
      ) : (
        <Text style={styles.metricTextMuted}>Loading linked records…</Text>
      )}
    </View>
  );
}

export default function SuperAdminDepartments() {
  const [departments, setDepartments] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [departmentForm, setDepartmentForm] = useState(null);
  const [deletionDepartment, setDeletionDepartment] = useState(null);
  const [templateVisible, setTemplateVisible] = useState(false);

  const fetchDepartments = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');

      const deptsRes = await axiosInstance.get('/admin/departments', {
        params: { per_page: 100 },
      });
      const list = toList(deptsRes.data).map(normalizeDepartment);
      setDepartments(list);
      setTotal(toPagination(deptsRes.data).total || list.length);

      // Linked-record counts (best effort; a failure must not break the list).
      const [chairs, instructors, sections, students] = await Promise.allSettled([
        fetchAllPages('/admin/program-chairs'),
        fetchAllPages('/admin/instructors'),
        fetchAllPages('/admin/department-sections'),
        fetchAllPages('/admin/students'),
      ]);

      if (
        chairs.status !== 'fulfilled' &&
        instructors.status !== 'fulfilled' &&
        sections.status !== 'fulfilled' &&
        students.status !== 'fulfilled'
      ) {
        return;
      }

      const chairRows = chairs.status === 'fulfilled' ? chairs.value : [];
      const instructorRows = instructors.status === 'fulfilled' ? instructors.value : [];
      const sectionRows = sections.status === 'fulfilled' ? sections.value : [];
      const studentRows = students.status === 'fulfilled' ? students.value : [];

      const countBy = (rows, getIds) => {
        const map = new Map();
        rows.forEach((row) => {
          const ids = getIds(row);
          new Set(
            (Array.isArray(ids) ? ids : [ids])
              .map((value) => Number(value))
              .filter((value) => Number.isFinite(value)),
          ).forEach((id) => map.set(id, (map.get(id) || 0) + 1));
        });
        return map;
      };

      const chairCounts = countBy(chairRows, (row) => row?.department_id);
      const sectionCounts = countBy(sectionRows, (row) => row?.department_id);
      const studentCounts = countBy(studentRows, (row) => row?.department_id);
      const instructorCounts = countBy(instructorRows, (row) =>
        Array.isArray(row?.departments)
          ? row.departments.map((dept) => dept?.id ?? dept?.department_id)
          : [],
      );

      setDepartments((current) =>
        current.map((department) => {
          const id = Number(department.id);
          return {
            ...department,
            programChairs: chairCounts.get(id) ?? 0,
            instructors: instructorCounts.get(id) ?? 0,
            students: studentCounts.get(id) ?? 0,
            sections: sectionCounts.get(id) ?? 0,
            countsLoaded: true,
          };
        }),
      );
    } catch (err) {
      setError(errorMessage(err, 'Unable to load departments.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchDepartments(false);
    }, [fetchDepartments]),
  );

  const visibleDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return departments.filter((department) =>
      `${department.name} ${department.code}`.toLowerCase().includes(query),
    );
  }, [departments, search]);

  const beginAdd = () => {
    setDepartmentForm({ id: null, code: '', name: '', isNew: true });
  };

  const saveDepartment = async (updatedDepartment) => {
    if (saving) return;

    const payload = {
      department_code: updatedDepartment.code.trim().toUpperCase(),
      department_name: updatedDepartment.name.trim(),
    };

    try {
      setSaving(true);
      if (departmentForm?.isNew || !departmentForm?.id) {
        await axiosInstance.post('/admin/departments', payload);
        setDepartmentForm(null);
        await fetchDepartments(true);
        Alert.alert('Department added', `${payload.department_code} was created.`);
      } else {
        await axiosInstance.put(`/admin/departments/${departmentForm.id}`, payload);
        // Update in place so the list does not lose its loaded counts.
        setDepartments((current) =>
          current.map((department) =>
            department.id === departmentForm.id
              ? { ...department, ...payload, code: payload.department_code, name: payload.department_name }
              : department,
          ),
        );
        setDepartmentForm(null);
        Alert.alert('Department updated', `${payload.department_code} was saved.`);
      }
    } catch (err) {
      Alert.alert('Could not save department', errorMessage(err, 'Try again.'));
    } finally {
      setSaving(false);
    }
  };

  const hasLinkedRecords = (department) =>
    department.programChairs > 0 ||
    department.instructors > 0 ||
    department.students > 0 ||
    department.sections > 0;

  const deleteDepartment = async (department) => {
    if (!department?.id) {
      setDeletionDepartment(null);
      return;
    }
    try {
      setSaving(true);
      await axiosInstance.delete(`/admin/departments/${department.id}`);
      setDepartments((current) =>
        current.filter((item) => item.id !== department.id),
      );
      setTotal((current) => Math.max(0, current - 1));
      setDepartmentForm(null);
      setDeletionDepartment(null);
      setSelectedDepartment(null);
      Alert.alert('Department deleted', `${department.code} was removed.`);
    } catch (err) {
      setDeletionDepartment(null);
      const status = err?.response?.status;
      const breakdown = describeLinks(err?.response?.data?.links);

      if (status === 409) {
        Alert.alert(
          'Still in use',
          breakdown
            ? `${department.code} still has ${breakdown}. Reassign or remove them before deleting.`
            : errorMessage(err, `${department.code} is still linked to other records.`),
        );
      } else if (status === 404) {
        // Already gone - drop it from the list so the UI matches the server.
        setDepartments((current) =>
          current.filter((item) => item.id !== department.id),
        );
        Alert.alert('Already deleted', `${department.code} no longer exists.`);
      } else {
        Alert.alert('Could not delete department', errorMessage(err, 'Try again.'));
      }
    } finally {
      setSaving(false);
    }
  };

  const requestDelete = (department) => {
    if (!department) return;

    if (!department.countsLoaded) {
      Alert.alert(
        'Still loading',
        'Linked records for this department are still loading. Try again in a moment.',
      );
      return;
    }

    if (hasLinkedRecords(department)) {
      setDeletionDepartment(department);
      return;
    }

    Alert.alert(
      'Delete department?',
      `${department.code} · ${department.name} has no linked records and will be removed permanently.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteDepartment(department),
        },
      ],
    );
  };

  // From the list, a linked department's delete attempt goes straight to the dialog.
  return (
    <StudentWorkflowShell
      onBack={departmentForm ? () => setDepartmentForm(null) : undefined}
    >
      {departmentForm ? (
        <View style={styles.formContainer}>
          <DepartmentForm
            department={departmentForm}
            saving={saving}
            onDelete={() => requestDelete(departmentForm)}
            onSave={saveDepartment}
          />
          {deletionDepartment && (
            <DepartmentDeleteRulesDialog
              deleting={saving}
              department={deletionDepartment}
              onClose={() => setDeletionDepartment(null)}
            />
          )}
        </View>
      ) : (
        <View style={styles.body}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchDepartments(true)}
                colors={[colors.blue]}
                tintColor={colors.blue}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
            <Text style={styles.title}>Departments</Text>
            <Text style={styles.subtitle}>
              {total} {total === 1 ? 'department' : 'departments'} in your workspace.
            </Text>

            <View style={styles.searchField}>
              <Ionicons name="search-outline" size={superAdminIcons.search} color={colors.secondary} />
              <TextInput
                accessibilityLabel="Search departments"
                autoCapitalize="none"
                onChangeText={setSearch}
                placeholder="Search departments"
                placeholderTextColor={colors.secondary}
                style={styles.searchInput}
                value={search}
              />
            </View>

            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                onPress={beginAdd}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>+ Add</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saDepartmentImport')}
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

            <View style={styles.departmentList}>
              {loading && !refreshing ? (
                <View style={styles.loaderBox}>
                  <ActivityIndicator size="small" color={colors.blue} />
                </View>
              ) : error ? (
                <Text style={styles.errorState}>{error}</Text>
              ) : visibleDepartments.length === 0 ? (
                <Text style={styles.emptyState}>
                  {departments.length === 0
                    ? 'No departments yet. Add one or import a CSV.'
                    : 'No departments match your search.'}
                </Text>
              ) : (
                visibleDepartments.map((department) => (
                  <DepartmentCard
                    key={String(department.recordKey)}
                    department={department}
                    onMore={() => setSelectedDepartment(department)}
                  />
                ))
              )}
            </View>
          </ScrollView>

          {selectedDepartment && (
            <DepartmentActionsSheet
              department={selectedDepartment}
              onClose={() => setSelectedDepartment(null)}
              onDelete={() => {
                requestDelete(selectedDepartment);
                setSelectedDepartment(null);
              }}
              onEdit={() => {
                setDepartmentForm({ ...selectedDepartment, isNew: false });
                setSelectedDepartment(null);
              }}
            />
          )}
          {deletionDepartment && (
            <DepartmentDeleteRulesDialog
              deleting={saving}
              department={deletionDepartment}
              onCancel={() => setDeletionDepartment(null)}
              onClose={() => setDeletionDepartment(null)}
              onConfirm={() => deleteDepartment(deletionDepartment)}
            />
          )}
          {templateVisible && (
            <StudentTemplateSheet
              description="Export a ready-to-fill CSV template for department imports."
              dialogTitle="Save departments template"
              filename="scanfusion_departments_template.csv"
              headers={DEPARTMENT_TEMPLATE_HEADERS}
              onClose={() => setTemplateVisible(false)}
              sampleRows={DEPARTMENT_TEMPLATE_ROWS}
              title="Save departments template"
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
  formContainer: {
    flex: 1,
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
  searchField: {
    height: 45,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    color: colors.text,
    fontSize: 14,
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
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  departmentList: {
    gap: 12,
    marginTop: 13,
  },
  departmentCard: {
    paddingHorizontal: 13,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  departmentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  departmentIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  departmentCopy: {
    flex: 1,
  },
  departmentName: {
    color: colors.text,
    ...superAdminType.cardTitle,
  },
  departmentCode: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  moreButton: {
    width: 34,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 10,
    marginBottom: 8,
  },
  metricText: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 3,
  },
  metricTextMuted: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 3,
    fontStyle: 'italic',
  },
  loaderBox: {
    paddingVertical: 24,
    alignItems: 'center',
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
});
