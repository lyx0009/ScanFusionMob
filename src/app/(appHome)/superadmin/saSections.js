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
  createSectionAPI,
  deleteSectionAPI,
  normalizeSection,
  toList,
  toPagination,
  updateSectionAPI,
} from '../../../api/Manage/manage_sections';
import SectionActionsSheet from '../../../components/SectionActionsSheet';
import SectionDeleteDialog from '../../../components/SectionDeleteDialog';
import SectionForm from '../../../components/SectionForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';
import { superAdminIcons, superAdminType } from '../../../theme/superadmin';

const SECTION_TEMPLATE_HEADERS = [
  'department_code',
  'year_level',
  'sections',
];
const SECTION_TEMPLATE_ROWS = [
  ['CCS', '1', 'A, B, C'],
  ['COE', '2', 'A, B'],
];

function apiErrorMessage(err, fallback) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const first = Object.values(errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return err?.response?.data?.message || err?.message || fallback;
}

function SectionCard({ section, onOpenActions }) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.cardHeading}>
        <View style={styles.sectionIcon}>
          <Ionicons name="grid-outline" size={superAdminIcons.card} color={colors.blue} />
        </View>
        <View style={styles.sectionCopy}>
          <Text style={styles.sectionTitle}>
            {section.departmentCode} · Year {section.yearLevel}
          </Text>
          <Text style={styles.sectionCount}>
            {section.sectionLetters.length}{' '}
            {section.sectionLetters.length === 1 ? 'section' : 'sections'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${section.departmentCode} Year ${section.yearLevel}`}
          onPress={() => onOpenActions(section)}
          style={styles.moreButton}
        >
          <Ionicons
            name="ellipsis-horizontal"
            size={superAdminIcons.more}
            color={colors.secondary}
          />
        </Pressable>
      </View>

      <View style={styles.letterList}>
        {section.sectionLetters.map((letter) => (
          <View key={letter} style={styles.letterChip}>
            <Text style={styles.letterText}>{letter}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.updatedText}>Updated {section.updatedAt}</Text>
    </View>
  );
}

export default function SuperAdminSections() {
  const [sections, setSections] = useState([]);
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
  const [formSection, setFormSection] = useState(null);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState(null);
  const [templateOpen, setTemplateOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const fetchSections = useCallback(async (isRefresh = false, page = 1) => {
    try {
      if (isRefresh) setRefreshing(true);
      else if (page > 1) setLoadingMore(true);
      else setLoading(true);
      setError('');

      const [sectionsRes, deptsRes] = await Promise.all([
        axiosInstance.get('/admin/department-sections', {
          params: { page, per_page: 100 },
        }),
        axiosInstance.get('/admin/departments', { params: { per_page: 100 } }),
      ]);

      const list = toList(sectionsRes.data).map((item, index) => normalizeSection(item, index));
      setSections((current) =>
        page === 1
          ? list
          : [
              ...current,
              ...list.filter(
                (section) => !current.some((item) => item.id === section.id),
              ),
            ],
      );
      setPagination(toPagination(sectionsRes.data));
      setDepartments(
        toList(deptsRes.data).map((item) => ({
          id: item?.id,
          code: String(item?.department_code ?? '').toUpperCase(),
          name: item?.department_name ?? '',
        })),
      );
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load sections.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchSections(false, 1);
    }, [fetchSections]),
  );

  const filteredSections = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return sections;

    return sections.filter((section) =>
      [
        section.departmentCode,
        section.departmentName,
        `year ${section.yearLevel}`,
        section.sectionLetters.join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [sections, search]);

  const beginAdd = () => {
    setFormMode('add');
    setFormSection({
      id: null,
      departmentId: null,
      departmentCode: '',
      departmentName: '',
      yearLevel: '',
      sectionLetters: [],
      isNew: true,
    });
    // Reset the local form state on every open so a previously failed or
    // cancelled attempt does not leak into the next add/edit session.
    setFormKey((key) => key + 1);
    setScreen('form');
  };

  const beginEdit = (section) => {
    setActionTarget(section);
    setFormSection(section);
    setFormMode('edit');
    setActionSheetOpen(false);
    setFormKey((key) => key + 1);
    setScreen('form');
  };

  const saveSection = async (updatedSection) => {
    if (saving) return;
    try {
      setSaving(true);
      if (formMode === 'add' || !updatedSection.id) {
        await createSectionAPI(updatedSection);
      } else {
        await updateSectionAPI(updatedSection);
      }
      setSaving(false);
      setFormSection(null);
      setScreen('list');
      await fetchSections(true, 1);
      Alert.alert(
        formMode === 'add' ? 'Section added' : 'Section updated',
        `${updatedSection.departmentCode} Year ${updatedSection.yearLevel} was ${formMode === 'add' ? 'created' : 'saved'}.`,
      );
    } catch (err) {
      setSaving(false);
      // Remount the form so the user can retry after a failed save.
      setFormKey((key) => key + 1);
      Alert.alert('Could not save section', apiErrorMessage(err, 'Try again.'));
    }
  };

  const removeSection = async (section) => {
    const targetId = section.targetId ?? section.id;
    try {
      setSaving(true);
      await deleteSectionAPI(targetId);
      setSaving(false);
      setActionSheetOpen(false);
      setDialogAction(null);
      setFormSection(null);
      setScreen('list');
      await fetchSections(true, 1);
      Alert.alert('Section deleted', `${section.departmentCode} Year ${section.yearLevel} was removed.`);
    } catch (err) {
      setSaving(false);
      const status = err?.response?.status;
      if (status === 409) {
        Alert.alert(
          'Still in use',
          'This section configuration is still assigned to students or subjects. Reassign them before deleting.',
        );
      } else if (status === 404) {
        setDialogAction(null);
        await fetchSections(true, 1);
        Alert.alert('Already deleted', 'This section configuration no longer exists.');
      } else {
        Alert.alert('Could not delete section', apiErrorMessage(err, 'Try again.'));
      }
    }
  };

  const openActionDialog = (section, action) => {
    setActionTarget(section);
    setActionSheetOpen(false);
    setDialogAction(action);
  };

  const resolveTarget = () => {
    if (!actionTarget) return null;
    return { ...actionTarget, targetId: formSection?.id ?? actionTarget.id };
  };

  const confirmAction = () => {
    const target = resolveTarget();
    if (!target || !dialogAction) return;

    if (dialogAction === 'delete') removeSection(target);
  };

  const onBackFromForm = () => {
    if (dialogAction) {
      setDialogAction(null);
      return;
    }
    setFormSection(null);
    setScreen('list');
  };

  if (screen === 'form' && formSection) {
    return (
      <StudentWorkflowShell onBack={onBackFromForm}>
        <View style={styles.formContainer}>
          <SectionForm
            key={formKey}
            departments={departments}
            existingSections={sections}
            onDelete={() => openActionDialog(formSection, 'delete')}
            onSave={saveSection}
            section={formSection}
            saving={saving}
          />
          {dialogAction && (
            <SectionDeleteDialog
              onCancel={() => setDialogAction(null)}
              onConfirm={confirmAction}
            />
          )}
        </View>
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
              onRefresh={() => fetchSections(true, 1)}
              colors={[colors.blue]}
              tintColor={colors.blue}
            />
          }
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
          <Text style={styles.title}>Sections</Text>
          <Text style={styles.subtitle}>
            {sections.length} of {Math.max(pagination.total, sections.length)} department and year-level configurations loaded.
          </Text>

          <View style={styles.searchBox}>
            <Ionicons name="search-outline" size={superAdminIcons.search} color={colors.secondary} />
            <TextInput
              onChangeText={setSearch}
              placeholder="Search sections"
              placeholderTextColor={colors.secondary}
              style={styles.searchInput}
              value={search}
            />
          </View>

          <View style={styles.toolbar}>
            <Pressable
              accessibilityRole="button"
              onPress={beginAdd}
              style={styles.addButton}
            >
              <Ionicons name="add" size={superAdminIcons.action} color={colors.white} />
              <Text style={styles.addButtonText}>Add</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/superadmin/saSectionImport')}
              style={styles.importButton}
            >
              <Text style={styles.importButtonText}>Import CSV</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTemplateOpen(true)}
              style={styles.templateButton}
            >
              <Text style={styles.templateButtonText}>Template</Text>
            </Pressable>
          </View>

          <View style={styles.sectionList}>
            {loading && !refreshing ? (
              <View style={styles.loaderBox}>
                <ActivityIndicator size="small" color={colors.blue} />
              </View>
            ) : error ? (
              <Text style={styles.errorState}>{error}</Text>
            ) : filteredSections.length ? (
              <>
                {filteredSections.map((section) => (
                  <SectionCard
                    key={String(section.recordKey)}
                    onOpenActions={(target) => {
                      setActionTarget(target);
                      setActionSheetOpen(true);
                    }}
                    section={section}
                  />
                ))}
                {pagination.current < pagination.last && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={loadingMore}
                    onPress={() => fetchSections(false, pagination.current + 1)}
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
                <Text style={styles.emptyTitle}>No sections found</Text>
                <Text style={styles.emptyDescription}>
                  {sections.length === 0
                    ? 'Add a section or import a CSV to get started.'
                    : 'Try another department, year level, or section letter.'}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>

        {actionSheetOpen && actionTarget && (
          <SectionActionsSheet
            onClose={() => setActionSheetOpen(false)}
            onDelete={() => openActionDialog(actionTarget, 'delete')}
            onEdit={() => beginEdit(actionTarget)}
            section={actionTarget}
          />
        )}
        {dialogAction && (
          <SectionDeleteDialog
            onCancel={() => setDialogAction(null)}
            onConfirm={confirmAction}
          />
        )}
        {templateOpen && (
          <StudentTemplateSheet
            description="Export a ready-to-fill CSV template for section imports."
            dialogTitle="Save sections template"
            filename="scanfusion_sections_template.csv"
            headers={SECTION_TEMPLATE_HEADERS}
            onClose={() => setTemplateOpen(false)}
            sampleRows={SECTION_TEMPLATE_ROWS}
            title="Save sections template"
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
  searchBox: {
    height: 46,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.white,
    marginTop: 17,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  addButton: {
    minHeight: 45,
    paddingHorizontal: 13,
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
  importButton: {
    minHeight: 45,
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
    minHeight: 45,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionList: {
    marginTop: 14,
  },
  sectionCard: {
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginBottom: 12,
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginRight: 10,
  },
  sectionCopy: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    color: colors.text,
    ...superAdminType.cardTitle,
  },
  sectionCount: {
    color: colors.secondary,
    ...superAdminType.cardMeta,
    marginTop: 2,
  },
  moreButton: {
    width: 34,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  letterList: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  letterChip: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.lightBlue,
  },
  letterText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '800',
  },
  updatedText: {
    color: colors.secondary,
    ...superAdminType.cardMeta,
    marginTop: 12,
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
  formContainer: {
    flex: 1,
  },
});