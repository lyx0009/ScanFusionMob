import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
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
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  createProgramChairAPI,
  deleteProgramChairAPI,
  normalizeProgramChair,
  toList,
  toPagination,
  updateProgramChairAPI,
} from '../../../api/Manage/manage_program_chairs';
import ProgramChairDeleteDialog from '../../../components/ProgramChairDeleteDialog';
import ProgramChairForm from '../../../components/ProgramChairForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import axiosInstance from '../../../helpers/axiosInstance';

const PROGRAM_CHAIR_TEMPLATE_HEADERS = [
  'first_name',
  'middle_name',
  'last_name',
  'email',
  'phone',
  'department_code',
];
const PROGRAM_CHAIR_TEMPLATE_ROWS = [
  ['Ana', 'B.', 'Reyes', 'a.reyes@scanfusion.edu', '09175550101', 'BSIT'],
  ['Luis', '', 'Mendoza', 'l.mendoza@scanfusion.edu', '09175550102', 'BIT'],
];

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
  activeBackground: '#DCFCE7',
  activeText: '#15803D',
};

function apiErrorMessage(err, fallback) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const first = Object.values(errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return err?.response?.data?.message || err?.message || fallback;
}

function ProgramChairCard({ chair, onEdit }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${chair.name}`}
      onPress={onEdit}
      style={({ pressed }) => [styles.chairCard, pressed && styles.cardPressed]}
    >
      <View style={styles.cardHeading}>
        <View style={styles.chairIcon}>
          <Ionicons name="shield-checkmark-outline" size={20} color={colors.blue} />
        </View>
        <View style={styles.chairCopy}>
          <Text style={styles.chairName}>{chair.name}</Text>
          <Text numberOfLines={1} style={styles.chairEmail}>
            {chair.email}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={19} color={colors.secondary} />
      </View>

      <Text style={styles.departmentText}>
        {[chair.departmentCode, chair.departmentName].filter(Boolean).join(' · ') ||
          'Unassigned Department'}
      </Text>

      <View style={styles.cardFooter}>
        <Text style={styles.metricsText}>{chair.phone || 'No phone on file'}</Text>
        <View
          style={[
            styles.statusPill,
            chair.status === 'Active' ? styles.activePill : styles.inactivePill,
          ]}
        >
          <Text
            style={[
              styles.statusText,
              chair.status === 'Active' ? styles.activeText : styles.inactiveText,
            ]}
          >
            {chair.status}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

export default function SuperAdminProgramChairs() {
  const { chairId, chairEmail } = useLocalSearchParams();
  const [chairs, setChairs] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [pagination, setPagination] = useState({ current: 1, last: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [formChair, setFormChair] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);

  const fetchChairs = useCallback(async (isRefresh = false, page = 1) => {
    try {
      if (isRefresh) setRefreshing(true);
      else if (page > 1) setLoadingMore(true);
      else setLoading(true);
      setError('');

      const [chairsRes, deptsRes] = await Promise.all([
        axiosInstance.get('/admin/program-chairs', { params: { page } }),
        axiosInstance.get('/admin/departments', { params: { per_page: 100 } }),
      ]);

      const list = toList(chairsRes.data).map(normalizeProgramChair);
      setChairs((current) =>
        page === 1
          ? list
          : [
            ...current,
            ...list.filter((chair) => !current.some((item) => item.id === chair.id)),
          ],
      );
      setPagination(toPagination(chairsRes.data));
      setDepartments(
        toList(deptsRes.data).map((item) => ({
          id: item?.id,
          code: String(item?.department_code ?? '').toUpperCase(),
          name: item?.department_name ?? '',
        })),
      );
    } catch (err) {
      setError(apiErrorMessage(err, 'Unable to load program chairs.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchChairs(false, 1);
    }, [fetchChairs]),
  );

  // Deep links from other screens can target a specific chair.
  useFocusEffect(
    useCallback(() => {
      if (!chairs.length || formChair) return;
      if (!chairId && !chairEmail) return;
      const matched = chairs.find(
        (item) =>
          (chairId && String(item.id) === String(chairId)) ||
          (chairEmail &&
            String(item.email).toLowerCase() === String(chairEmail).toLowerCase()),
      );
      if (matched) setFormChair(matched);
    }, [chairs, chairId, chairEmail, formChair]),
  );

  const visibleChairs = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return chairs;
    return chairs.filter((chair) =>
      `${chair.name} ${chair.email} ${chair.phone} ${chair.departmentCode} ${chair.departmentName}`
        .toLowerCase()
        .includes(query),
    );
  }, [chairs, search]);

  const beginAdd = () => {
    setFormChair({
      id: null,
      firstName: '',
      middleName: '',
      lastName: '',
      email: '',
      phone: '',
      departmentId: null,
      isNew: true,
    });
  };

  const saveChair = async (updatedChair) => {
    if (saving) return;
    try {
      setSaving(true);
      if (formChair?.isNew || !formChair?.id) {
        await createProgramChairAPI(updatedChair);
      } else {
        await updateProgramChairAPI({ ...updatedChair, id: formChair.id });
      }
      setSaving(false);
      setFormChair(null);
      await fetchChairs(true, 1);
    } catch (err) {
      setSaving(false);
      Alert.alert('Could not save program chair', apiErrorMessage(err, 'Try again.'));
    }
  };

  const confirmDelete = async () => {
    const targetId = formChair?.id;
    if (!targetId) {
      setDeleteOpen(false);
      return;
    }
    try {
      setSaving(true);
      await deleteProgramChairAPI(targetId);
      setSaving(false);
      setDeleteOpen(false);
      setFormChair(null);
      await fetchChairs(true, 1);
      Alert.alert('Program chair deleted', 'The record was removed.');
    } catch (err) {
      setSaving(false);
      setDeleteOpen(false);
      if (err?.response?.status === 404) {
        setFormChair(null);
        await fetchChairs(true, 1);
        Alert.alert('Already deleted', 'This program chair no longer exists.');
      } else {
        Alert.alert(
          'Could not delete program chair',
          apiErrorMessage(err, 'Try again.'),
        );
      }
    }
  };

  const closeForm = () => {
    setFormChair(null);
    setDeleteOpen(false);
  };

  const handleBackPress = () => {
    if (formChair) {
      closeForm();
      return;
    }
    if (router.canGoBack()) router.back();
    else router.replace('/superadmin/saDashboard');
  };

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={handleBackPress}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={19} color={colors.text} />
        </Pressable>
        <View style={styles.headerCopy}>
          <Text style={styles.brandTitle}>ScanFusion</Text>
          <Text style={styles.workspaceSubtitle}>SUPERADMIN WORKSPACE</Text>
        </View>
      </View>

      {formChair ? (
        <View style={styles.formContainer}>
          <ProgramChairForm
            chair={formChair}
            departments={departments}
            onDelete={() => setDeleteOpen(true)}
            onSave={saveChair}
            saving={saving}
          />
          {deleteOpen && (
            <ProgramChairDeleteDialog
              chair={formChair}
              onCancel={() => setDeleteOpen(false)}
              onConfirm={confirmDelete}
            />
          )}
        </View>
      ) : (
        <View style={styles.listBody}>
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => fetchChairs(true, 1)}
                colors={[colors.blue]}
                tintColor={colors.blue}
              />
            }
          >
            <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
            <Text style={styles.title}>Program Chairs</Text>
            <Text style={styles.subtitle}>
              {chairs.length} of {Math.max(pagination.total, chairs.length)}{' '}
              {pagination.total === 1 ? 'program chair' : 'program chairs'} loaded.
            </Text>

            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={19} color={colors.secondary} />
              <TextInput
                onChangeText={setSearch}
                placeholder="Search program chairs"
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
                <Ionicons name="add" size={17} color={colors.white} />
                <Text style={styles.addButtonText}>Add</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saProgramChairImport')}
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

            <View style={styles.chairList}>
              {loading && !refreshing ? (
                <ActivityIndicator
                  size="small"
                  color={colors.blue}
                  style={styles.loader}
                />
              ) : error ? (
                <View style={styles.emptyState}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : visibleChairs.length ? (
                <>
                  {visibleChairs.map((chair) => (
                    <ProgramChairCard
                      key={String(chair.recordKey)}
                      chair={chair}
                      onEdit={() => setFormChair(chair)}
                    />
                  ))}
                  {pagination.current < pagination.last && (
                    <Pressable
                      accessibilityRole="button"
                      disabled={loadingMore}
                      onPress={() => fetchChairs(false, pagination.current + 1)}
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
                  <Text style={styles.emptyTitle}>No program chairs found</Text>
                  <Text style={styles.emptyDescription}>
                    {chairs.length === 0
                      ? 'Add a program chair or import a CSV to get started.'
                      : 'Try another name, email, phone, or department.'}
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {templateOpen && (
            <StudentTemplateSheet
              description="Export a ready-to-fill CSV template for program chair imports."
              dialogTitle="Save program chairs template"
              filename="scanfusion_program_chairs_template.csv"
              headers={PROGRAM_CHAIR_TEMPLATE_HEADERS}
              onClose={() => setTemplateOpen(false)}
              sampleRows={PROGRAM_CHAIR_TEMPLATE_ROWS}
              title="Save program chairs template"
            />
          )}
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 19,
    paddingVertical: 10,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  headerCopy: {
    flex: 1,
  },
  brandTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 20,
  },
  workspaceSubtitle: {
    color: colors.secondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 1,
  },
  listBody: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 19,
    paddingTop: 16,
    paddingBottom: 22,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '800',
    marginTop: 4,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
  },
  searchBox: {
    height: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.white,
    marginTop: 13,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 11,
  },
  addButton: {
    minHeight: 40,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  importButton: {
    minHeight: 40,
    paddingHorizontal: 12,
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
    minHeight: 40,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  chairList: {
    marginTop: 12,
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
  cardHeading: {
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
  chairCopy: {
    flex: 1,
    minWidth: 0,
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
  departmentText: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 10,
    paddingTop: 8,
    gap: 6,
  },
  metricsText: {
    flex: 1,
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9,
  },
  activePill: {
    backgroundColor: colors.activeBackground,
  },
  inactivePill: {
    backgroundColor: '#F1F5F9',
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  activeText: {
    color: colors.activeText,
  },
  inactiveText: {
    color: colors.secondary,
  },
  loader: {
    paddingVertical: 20,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  loadMoreButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginBottom: 12,
  },
  loadMoreText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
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
  },
  emptyDescription: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 4,
    textAlign: 'center',
  },
  formContainer: {
    flex: 1,
  },
});
