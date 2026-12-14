import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import StudentFormFields, {
  getDepartmentCode,
  toSectionOptions,
} from '../../../components/StudentFormFields';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';

const yearLevelToBackend = {
  'Year 1': '1st Year',
  'Year 2': '2nd Year',
  'Year 3': '3rd Year',
  'Year 4': '4th Year',
  '1st Year': '1st Year',
  '2nd Year': '2nd Year',
  '3rd Year': '3rd Year',
  '4th Year': '4th Year',
};

function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function toDepartmentList(payload) {
  return toList(payload);
}

function getSectionDepartmentId(config) {
  const deptObj =
    config?.department && typeof config.department === 'object'
      ? config.department
      : null;
  return config?.department_id ?? deptObj?.id ?? null;
}

function toBackendSection(sectionValue = '') {
  return String(sectionValue)
    .replace(/^Section\s+/i, '')
    .trim()
    .toUpperCase();
}

function formatValidationError(err) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const firstMsg = Object.values(errors).flat().find(Boolean);
    if (firstMsg) return String(firstMsg);
  }
  return (
    err?.response?.data?.message ||
    err?.message ||
    'Unable to create student.'
  );
}

export default function SuperAdminAddStudent() {
  const [values, setValues] = useState({
    studentId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    department: '',
    yearLevel: '',
    section: '',
  });
  const [departments, setDepartments] = useState([]);
  const [departmentsError, setDepartmentsError] = useState('');
  const [sectionConfigs, setSectionConfigs] = useState([]);
  const [loadingDepartments, setLoadingDepartments] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadOptions = async (guard) => {
    setLoadingDepartments(true);
    const [deptsResult, sectionsResult] = await Promise.allSettled([
      axiosInstance.get('/admin/departments'),
      axiosInstance.get('/admin/department-sections'),
    ]);
    if (guard && !guard()) return;

    if (deptsResult.status === 'fulfilled') {
      setDepartments(toDepartmentList(deptsResult.value.data));
      setDepartmentsError('');
    } else {
      // Keep form usable even if department lookup fails; submit will still report errors
      setDepartmentsError(
        deptsResult.reason?.response?.data?.message ||
          'Could not load departments. Check your connection and reopen this screen.',
      );
    }

    if (sectionsResult.status === 'fulfilled') {
      setSectionConfigs(toList(sectionsResult.value.data));
    }

    setLoadingDepartments(false);
  };

  useEffect(() => {
    let active = true;
    // Defer to a microtask so the fetch's state updates don't cascade during the effect pass
    Promise.resolve().then(() => loadOptions(() => active));

    return () => {
      active = false;
    };
  }, []);



  const resolveDepartmentId = (selectedCode) => {
    if (!selectedCode) return null;
    const normalized = String(selectedCode).trim().toUpperCase();
    const matched = departments.find(
      (dept) => getDepartmentCode(dept) === normalized,
    );
    return matched?.id ?? null;
  };

  const backendYearLevel =
    yearLevelToBackend[values.yearLevel] ?? (values.yearLevel || '');
  const departmentIdForSections = resolveDepartmentId(values.department);
  const sectionConfig =
    departmentIdForSections && backendYearLevel
      ? sectionConfigs.find(
          (config) =>
            Number(getSectionDepartmentId(config)) ===
              Number(departmentIdForSections) &&
            String(config?.year_level ?? '').toUpperCase() ===
              backendYearLevel.toUpperCase(),
        )
      : null;
  const availableSections = sectionConfig
    ? toSectionOptions(sectionConfig.sections)
    : sectionConfigs.length
      ? []
      : ['A', 'B', 'C'];
  const sectionHint = !sectionConfigs.length
    ? 'Options follow the selected department and year level.'
    : availableSections.length
      ? `Sections configured for ${values.department} · ${backendYearLevel}.`
      : 'No sections are configured for this department and year level yet.';

  const handleCreateStudent = async () => {
    if (submitting || loadingDepartments) return;

    if (
      !values.studentId.trim() ||
      !values.firstName.trim() ||
      !values.lastName.trim() ||
      !values.email.trim() ||
      !values.department
    ) {
      Alert.alert(
        'Missing fields',
        'Please complete Student ID, First name, Last name, Email, and Department.',
      );
      return;
    }

    const departmentId = resolveDepartmentId(values.department);
    if (!departmentId) {
      Alert.alert(
        'Department unavailable',
        departments.length === 0
          ? departmentsError ||
            'The department list has not loaded yet.'
          : `Could not find a database ID for "${values.department}". Pull to re-select the department from the list and try again.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Reload', onPress: () => loadOptions() },
        ],
      );
      return;
    }

    const sectionCode = toBackendSection(values.section);
    if (sectionConfigs.length && !availableSections.includes(sectionCode)) {
      Alert.alert(
        'Section unavailable',
        availableSections.length
          ? 'Pick one of the sections configured for this department and year level.'
          : 'No sections are configured for this department and year level yet. Add one under Sections first.',
      );
      return;
    }

    try {
      setSubmitting(true);
      await axiosInstance.post('/admin/students', {
        student_id: values.studentId.trim(),
        first_name: values.firstName.trim(),
        middle_name: values.middleName.trim() || null,
        last_name: values.lastName.trim(),
        email: values.email.trim(),
        department_id: departmentId,
        year_level: backendYearLevel || null,
        section: sectionCode || null,
      });

      Alert.alert('Saved', 'Student added successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err) {
      Alert.alert('Could not save student', formatValidationError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Add student</Text>
          <Text style={styles.subtitle}>
            Complete the fields below to create a record.
          </Text>

          <StudentFormFields
            departmentOptions={departments}
            onChange={(key, value) =>
              setValues((currentValues) => ({ ...currentValues, [key]: value }))
            }
            sectionCodes={availableSections}
            sectionHint={sectionHint}
            values={values}
          />
        </ScrollView>

        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            disabled={submitting || loadingDepartments}
            onPress={handleCreateStudent}
            style={[
              styles.createButton,
              (submitting || loadingDepartments) && styles.disabledButton,
            ]}
          >
            {submitting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.createButtonText}>
                {loadingDepartments ? 'Loading options…' : 'Create student'}
              </Text>
            )}
          </Pressable>
        </View>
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
    paddingHorizontal: 19,
    paddingTop: 16,
    paddingBottom: 18,
  },
  title: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.white,
  },
  createButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  disabledButton: {
    opacity: 0.65,
  },
  createButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});