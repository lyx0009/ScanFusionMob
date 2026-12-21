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
import {
  createInstructorAPI,
  deactivateInstructorAPI,
  deleteInstructorAPI,
  normalizeInstructor,
  reactivateInstructorAPI,
  toList,
  toPagination,
  updateInstructorAPI,
} from '../../../api/Manage/manage_instructors';
import InstructorActionDialog from '../../../components/InstructorActionDialog';
import InstructorActionsSheet from '../../../components/InstructorActionsSheet';
import InstructorForm from '../../../components/InstructorForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';
import { superAdminIcons, superAdminType } from '../../../theme/superadmin';

const INSTRUCTOR_TEMPLATE_HEADERS = [
  'first_name',
  'middle_name',
  'last_name',
  'email',
  'phone',
  'department_codes',
];
const INSTRUCTOR_TEMPLATE_ROWS = [
  ['Joaquin', 'R.', 'Dela Cruz', 'j.delacruz@scanfusion.edu', '09175550168', 'BSIT'],
  ['Nina', '', 'Garcia', 'n.garcia@scanfusion.edu', '09175550181', 'BIT,BSIT'],
];

function apiErrorMessage(err, fallback) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const first = Object.values(errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return err?.response?.data?.message || err?.message || fallback;
}

function InstructorCard({ instructor, onOpenActions }) {
  const isActive = instructor.status === 'Active';

  return (
    <View style={styles.instructorCard}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Ionicons name="person-outline" size={superAdminIcons.card} color={colors.blue} />
        </View>
        <View style={styles.instructorCopy}>
          <Text style={styles.instructorName}>{instructor.name}</Text>
          <Text numberOfLines={1} style={styles.instructorEmail}>
            {instructor.email}
          </Text>
        </View>
        <View style={[styles.statusPill, isActive ? styles.activePill : styles.inactivePill]}>
          <Text style={[styles.statusText, isActive ? styles.activeText : styles.inactiveText]}>
            {instructor.status}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${instructor.name}`}
          onPress={() => onOpenActions(instructor)}
          style={styles.moreButton}
        >
          <Ionicons name="ellipsis-horizontal" size={superAdminIcons.more} color={colors.secondary} />
        </Pressable>
      </View>

      <View style={styles.detailRow}>
        <Ionicons name="call-outline" size={15} color={colors.secondary} />
        <Text style={styles.detailText}>{instructor.phone || 'Phone not provided'}</Text>
      </View>
      <View style={styles.assignmentRow}>
        <View style={styles.assignmentTextGroup}>
          <Ionicons name="business-outline" size={15} color={colors.secondary} />
          <Text style={styles.detailText}>
            {instructor.departments.length
              ? instructor.departments.join(', ')
              : 'No department assigned'}
            {instructor.subjects ? ` · ${instructor.subjects} subjects` : ''}
          </Text>
        </View>
      </View>
    </View>
  );
}

export default function SuperAdminInstructors() {
  const [instructors, setInstructors] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ current: 1, last: 1, total: 0 });
  const [loadingMore, setLoadingMore] = useState(false);

  const [screen, setScreen] = useState('list');
  const [formMode, setFormMode] = useState('edit');
  const [formInstructor, setFormInstructor] = useState(null);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState(null);
  const [templateOpen, setTemplateOpen] = useState(false);

  const fetchInstructors = useCallback(async (isRefresh = false, page = 1) => {
    try {
      if (isRefresh) setRefreshing(true);
      else if (page > 1) setLoadingMore(true);
      else setLoading(true);
      setError('');

      const [instructorsRes, deptsRes] = await Promise.all([
        axiosInstance.get('/admin/instructors', { params: { page } }),
        axiosInstance.get('/admin/departments', { params: { per_page: 100 } }),
      ]);

      const list = toList(instructorsRes.data).map(normalizeInstructor);
      setInstructors((current) =>
        page === 1
          ? list
          : [
            ...current,
            ...list.filter(
              (instructor) => !current.some((item) => item.id === instructor.id),
            ),
          ],
      );
      setPagination(toPagination(instructorsRes.data));
      setDepartments(
        toList(deptsRes.data).map((item) => ({
          id: item?.id,
          code: String(item?.department_code ?? '').toUpperCase(),
          name: item?.department_name ?? '',
        })),
      );
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load instructors.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchInstructors(false, 1);
    }, [fetchInstructors]),
  );

  const filteredInstructors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return instructors;

    return instructors.filter((instructor) =>
      [
        instructor.name,
        instructor.email,
        instructor.phone,
        instructor.departments.join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [instructors, search]);

  const beginAdd = () => {
    setFormMode('add');
    setFormInstructor({
      id: null,
      firstName: '',
      middleName: '',
      lastName: '',
      name: '',
      email: '',
      phone: '',
      departments: [],
      departmentIds: [],
      subjects: 0,
      status: 'Active',
    });
    setScreen('form');
  };

  const beginEdit = (instructor) => {
    setActionTarget(instructor);
    setFormInstructor(instructor);
    setFormMode('edit');
    setActionSheetOpen(false);
    setScreen('form');
  };

  const saveInstructor = async (updatedInstructor) => {
    if (saving) return;
    try {
      setSaving(true);
      if (formMode === 'add' || !updatedInstructor.id) {
        await createInstructorAPI(updatedInstructor);
      } else {
        await updateInstructorAPI(updatedInstructor);
      }
      setSaving(false);
      setFormInstructor(null);
      setScreen('list');
      await fetchInstructors(true, 1);
    } catch (err) {
      setSaving(false);
      Alert.alert('Could not save instructor', apiErrorMessage(err, 'Try again.'));
    }
  };

  const changeStatus = async (instructor, nextStatus) => {
    const targetId = instructor.targetId ?? instructor.id;
    try {
      setSaving(true);
      if (nextStatus === 'Active') await reactivateInstructorAPI(targetId);
      else await deactivateInstructorAPI(targetId);
      setSaving(false);
      setActionSheetOpen(false);
      setDialogAction(null);
      setFormInstructor(null);
      setScreen('list');
      await fetchInstructors(true, 1);
      Alert.alert(
        nextStatus === 'Active' ? 'Instructor reactivated' : 'Instructor deactivated',
        `${instructor.name} is now ${nextStatus.toLowerCase()}.`,
      );
    } catch (err) {
      setSaving(false);
      Alert.alert('Could not update status', apiErrorMessage(err, 'Try again.'));
    }
  };

  const removeInstructor = async (instructor) => {
    const targetId = instructor.targetId ?? instructor.id;
    try {
      setSaving(true);
      await deleteInstructorAPI(targetId);
      setSaving(false);
      setActionSheetOpen(false);
      setDialogAction(null);
      setFormInstructor(null);
      setScreen('list');
      await fetchInstructors(true, 1);
      Alert.alert('Instructor deleted', `${instructor.name} was removed.`);
    } catch (err) {
      setSaving(false);
      const status = err?.response?.status;
      const subjects = Number(err?.response?.data?.links?.subjects ?? 0);

      if (status === 409) {
        Alert.alert(
          'Still assigned',
          subjects
            ? `${instructor.name} is still assigned to ${subjects} ${subjects === 1 ? 'subject' : 'subjects'
            }. Reassign those subjects before deleting.`
            : apiErrorMessage(err, 'This instructor is still in use.'),
        );
      } else if (status === 404) {
        setDialogAction(null);
        await fetchInstructors(true, 1);
        Alert.alert('Already deleted', `${instructor.name} no longer exists.`);
      } else {
        Alert.alert('Could not delete instructor', apiErrorMessage(err, 'Try again.'));
      }
    }
  };

  const openActionDialog = (instructor, action) => {
    setActionTarget(instructor);
    setActionSheetOpen(false);
    setDialogAction(action);
  };

  const resolveTarget = () => {
    if (!actionTarget) return null;
    // When opened from the edit form the unsaved record has no database id.
    return { ...actionTarget, targetId: formInstructor?.id ?? actionTarget.id };
  };

  const confirmAction = () => {
    const target = resolveTarget();
    if (!target || !dialogAction) return;

    if (dialogAction === 'deactivate') changeStatus(target, 'Inactive');
    else if (dialogAction === 'reactivate') changeStatus(target, 'Active');
    else if (dialogAction === 'delete') removeInstructor(target);
  };

  const onBackFromForm = () => {
    if (dialogAction) {
      setDialogAction(null);
      return;
    }
    setFormInstructor(null);
    setScreen('list');
  };

  if (screen === 'form' && formInstructor) {
    return (
      <StudentWorkflowShell onBack={onBackFromForm}>
        <InstructorForm
          departments={departments}
          instructor={formInstructor}
          mode={formMode}
          onDeactivate={() => openActionDialog(formInstructor, 'deactivate')}
          onDelete={() => openActionDialog(formInstructor, 'delete')}
          onReactivate={() => openActionDialog(formInstructor, 'reactivate')}
          onSave={saveInstructor}
          saving={saving}
        />
        {dialogAction && (
          <InstructorActionDialog
            action={dialogAction}
            instructor={formInstructor}
            onCancel={() => setDialogAction(null)}
            onConfirm={confirmAction}
          />
        )}
      </StudentWorkflowShell>
    );
  }

  return (
    <StudentWorkflowShell>
      <View style={styles.listBody}>
        <ScrollView
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchInstructors(true, 1)}
              colors={[colors.blue]}
              tintColor={colors.blue}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>INSTRUCTOR DIRECTORY</Text>
          <Text style={styles.title}>Instructors</Text>
          <Text style={styles.subtitle}>
            {instructors.length} of {Math.max(pagination.total, instructors.length)}{' '}
            {pagination.total === 1 ? 'instructor' : 'instructors'} loaded.
          </Text>

          <View style={styles.toolbar}>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={superAdminIcons.search} color={colors.secondary} />
              <TextInput
                onChangeText={setSearch}
                placeholder="Search instructors"
                placeholderTextColor={colors.secondary}
                style={styles.searchInput}
                value={search}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={beginAdd}
              style={styles.addButton}
            >
              <Ionicons name="add" size={superAdminIcons.action} color={colors.white} />
              <Text style={styles.addButtonText}>Add</Text>
            </Pressable>
          </View>

          <View style={styles.importTools}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/superadmin/saInstructorImport')}
              style={styles.toolButton}
            >
              <Ionicons name="cloud-upload-outline" size={superAdminIcons.tool} color={colors.blue} />
              <Text style={styles.toolButtonText}>Import CSV</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTemplateOpen(true)}
              style={styles.toolButton}
            >
              <Ionicons name="download-outline" size={superAdminIcons.tool} color={colors.blue} />
              <Text style={styles.toolButtonText}>Template</Text>
            </Pressable>
          </View>

          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>All instructors</Text>
            <Text style={styles.resultsCount}>{filteredInstructors.length} shown</Text>
          </View>

          {loading && !refreshing ? (
            <View style={styles.loaderBox}>
              <ActivityIndicator size="small" color={colors.blue} />
            </View>
          ) : error ? (
            <Text style={styles.errorState}>{error}</Text>
          ) : filteredInstructors.length ? (
            <>
              {filteredInstructors.map((instructor) => (
                <InstructorCard
                  key={String(instructor.recordKey)}
                  instructor={instructor}
                  onOpenActions={(target) => {
                    setActionTarget(target);
                    setActionSheetOpen(true);
                  }}
                />
              ))}
              {pagination.current < pagination.last && (
                <Pressable
                  accessibilityRole="button"
                  disabled={loadingMore}
                  onPress={() => fetchInstructors(false, pagination.current + 1)}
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
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No instructors found</Text>
              <Text style={styles.emptyDescription}>
                {instructors.length === 0
                  ? 'Add an instructor or import a CSV to get started.'
                  : 'Try another name, email, phone number, or department.'}
              </Text>
            </View>
          )}
        </ScrollView>

        {actionSheetOpen && actionTarget && (
          <InstructorActionsSheet
            instructor={actionTarget}
            onClose={() => setActionSheetOpen(false)}
            onDeactivate={() => openActionDialog(actionTarget, 'deactivate')}
            onDelete={() => openActionDialog(actionTarget, 'delete')}
            onEdit={() => beginEdit(actionTarget)}
            onReactivate={() => openActionDialog(actionTarget, 'reactivate')}
          />
        )}
        {dialogAction && (
          <InstructorActionDialog
            action={dialogAction}
            instructor={actionTarget}
            onCancel={() => setDialogAction(null)}
            onConfirm={confirmAction}
          />
        )}
        {templateOpen && (
          <StudentTemplateSheet
            description="Export a ready-to-fill CSV template for instructor imports."
            dialogTitle="Save instructors template"
            filename="scanfusion_instructor_template.csv"
            headers={INSTRUCTOR_TEMPLATE_HEADERS}
            onClose={() => setTemplateOpen(false)}
            sampleRows={INSTRUCTOR_TEMPLATE_ROWS}
            title="Save instructors template"
          />
        )}
      </View>
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  listBody: {
    flex: 1,
  },
  listContent: {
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
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 17,
  },
  searchBox: {
    height: 46,
    flex: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  addButton: {
    height: 46,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  importTools: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 10,
  },
  toolButton: {
    minHeight: 42,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
  },
  toolButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 21,
    marginBottom: 10,
  },
  resultsTitle: {
    color: colors.text,
    ...superAdminType.sectionTitle,
  },
  resultsCount: {
    color: colors.secondary,
    fontSize: 12,
  },
  instructorCard: {
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.white,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  instructorCopy: {
    flex: 1,
    minWidth: 0,
  },
  instructorName: {
    color: colors.text,
    ...superAdminType.cardTitle,
  },
  instructorEmail: {
    color: colors.secondary,
    ...superAdminType.cardMeta,
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    marginLeft: 5,
  },
  activePill: {
    backgroundColor: colors.activeBackground,
  },
  inactivePill: {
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
  moreButton: {
    width: 31,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
  },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  assignmentTextGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  detailText: {
    color: colors.secondary,
    fontSize: 12,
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
  emptyState: {
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDescription: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
  },
});
