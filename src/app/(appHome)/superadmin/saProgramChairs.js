import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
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
import ProgramChairDeleteDialog from '../../../components/ProgramChairDeleteDialog';
import ProgramChairForm from '../../../components/ProgramChairForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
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

function formatDateLabel(rawDate) {
  if (!rawDate) return '';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return String(rawDate);
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function normalizeChair(item, index) {
  const deptObj =
    item?.department && typeof item.department === 'object'
      ? item.department
      : null;

  const firstName =
    item?.first_name ?? item?.firstName ?? splitName(item?.name).firstName;
  const lastName =
    item?.last_name ?? item?.lastName ?? splitName(item?.name).lastName;
  const fullName =
    item?.name ??
    [firstName, lastName].filter(Boolean).join(' ') ??
    'Program Chair';

  const departmentCode =
    item?.department_code ??
    item?.departmentCode ??
    deptObj?.code ??
    deptObj?.department_code ??
    '';
  const departmentName =
    item?.department_name ??
    item?.departmentName ??
    (typeof item?.department === 'string' ? item.department : null) ??
    deptObj?.name ??
    deptObj?.department_name ??
    '';

  return {
    id: item?.id ?? item?.email ?? `chair-${index}`,
    firstName,
    lastName,
    name: fullName,
    email: item?.email ?? '',
    departmentId: item?.department_id ?? deptObj?.id ?? null,
    departmentCode,
    departmentName,
    instructors: Number(
      item?.instructors_count ??
        deptObj?.instructors_count ??
        item?.instructors ??
        0,
    ),
    students: Number(
      item?.students_count ??
        deptObj?.students_count ??
        item?.students ??
        0,
    ),
    lastUpdated: formatDateLabel(
      item?.updated_at ?? item?.lastUpdated ?? item?.updated ?? '',
    ),
    isNew: false,
  };
}

function ProgramChairCard({ chair, onEdit }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Edit ${chair.name}`}
      onPress={onEdit}
      style={({ pressed }) => [
        styles.chairCard,
        pressed && styles.cardPressed,
      ]}
    >
      <View style={styles.cardHeading}>
        <View style={styles.chairIcon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={20}
            color={colors.blue}
          />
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
        <Text style={styles.metricsText}>
          {chair.instructors} instructors · {chair.students} students
        </Text>
        <Text style={styles.updatedText}>{chair.lastUpdated}</Text>
      </View>
    </Pressable>
  );
}

export default function SuperAdminProgramChairs() {
  const { chairId, chairEmail } = useLocalSearchParams();
  const [chairs, setChairs] = useState([]);
  const [departmentsCount, setDepartmentsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [formChair, setFormChair] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);

  const fetchChairs = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError('');

      const [chairsRes, deptsRes] = await Promise.all([
        axiosInstance.get('/admin/program-chairs'),
        axiosInstance.get('/admin/departments'),
      ]);

      const list = toList(chairsRes.data).map(normalizeChair);
      const deptsList = toList(deptsRes.data);

      setChairs(list);
      setDepartmentsCount(deptsRes.data?.meta?.total ?? deptsList.length);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          'Hindi ma-load ang program chairs.',
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchChairs(false);
  }, [fetchChairs]);

  useEffect(() => {
    if (!chairs.length || formChair) return;
    if (!chairId && !chairEmail) return;

    const matched = chairs.find(
      (item) =>
        (chairId && String(item.id) === String(chairId)) ||
        (chairEmail &&
          String(item.email).toLowerCase() === String(chairEmail).toLowerCase()),
    );
    if (matched) {
      setFormChair(matched);
    }
  }, [chairs, chairId, chairEmail, formChair]);

  const visibleChairs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return chairs.filter((chair) =>
      `${chair.name} ${chair.email} ${chair.departmentCode} ${chair.departmentName}`
        .toLowerCase()
        .includes(query),
    );
  }, [chairs, search]);

  const beginAdd = () => {
    setFormChair({
      id: null,
      firstName: '',
      lastName: '',
      name: '',
      email: '',
      departmentId: null,
      departmentCode: '',
      departmentName: '',
      isNew: true,
    });
  };

  const saveChair = async (updatedChair) => {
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

      if (updatedChair.isNew || !updatedChair.id) {
        await axiosInstance.post('/admin/program-chairs', payload);
      } else {
        await axiosInstance.put(
          `/admin/program-chairs/${updatedChair.id}`,
          payload,
        );
      }

      setFormChair(null);
      await fetchChairs(true);
    } catch (err) {
      Alert.alert(
        'Error',
        err?.response?.data?.message ||
          err?.message ||
          'Hindi na-save ang program chair.',
      );
    }
  };

  const confirmDelete = async () => {
    if (!formChair?.id) {
      setDeleteOpen(false);
      setFormChair(null);
      return;
    }

    try {
      await axiosInstance.delete(`/admin/program-chairs/${formChair.id}`);
      setDeleteOpen(false);
      setFormChair(null);
      await fetchChairs(true);
    } catch (err) {
      Alert.alert(
        'Error',
        err?.response?.data?.message ||
          err?.message ||
          'Hindi na-delete ang program chair.',
      );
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
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/superadmin/saDashboard');
    }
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
            onDelete={() => setDeleteOpen(true)}
            onSave={saveChair}
          />
          {deleteOpen && (
            <ProgramChairDeleteDialog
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
                onRefresh={() => fetchChairs(true)}
                colors={[colors.blue]}
                tintColor={colors.blue}
              />
            }
          >
            <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
            <Text style={styles.title}>Program Chairs</Text>
            <Text style={styles.subtitle}>
              {chairs.length} Program Chairs across {departmentsCount}{' '}
              {departmentsCount === 1 ? 'department' : 'departments'}.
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
                visibleChairs.map((chair) => (
                  <ProgramChairCard
                    key={String(chair.id)}
                    chair={chair}
                    onEdit={() => setFormChair(chair)}
                  />
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>No program chairs found</Text>
                  <Text style={styles.emptyDescription}>
                    Try another name, email, or department.
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {templateOpen && (
            <StudentTemplateSheet
              onClose={() => setTemplateOpen(false)}
              saveUnavailable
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
  updatedText: {
    color: colors.secondary,
    fontSize: 12,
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