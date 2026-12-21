import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { getDepartmentCode, toSectionOptions, yearLevelsMatch } from '../../../components/StudentFormFields';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';
import { pickCsvFile } from '../../../helpers/csv';
import { superAdminIcons, superAdminType } from '../../../theme/superadmin';

const REQUIRED_COLUMNS = [
  'student_id',
  'first_name',
  'last_name',
  'email',
  'department_code',
  'year_level',
  'section',
];

const YEAR_LEVEL_MAP = {
  '1': '1st Year',
  '2': '2nd Year',
  '3': '3rd Year',
  '4': '4th Year',
  '1st year': '1st Year',
  '2nd year': '2nd Year',
  '3rd year': '3rd Year',
  '4th year': '4th Year',
  'first year': '1st Year',
  'second year': '2nd Year',
  'third year': '3rd Year',
  'fourth year': '4th Year',
  'year 1': '1st Year',
  'year 2': '2nd Year',
  'year 3': '3rd Year',
  'year 4': '4th Year',
};

function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function normalizeYearLevel(value) {
  const key = String(value ?? '').trim().toLowerCase();
  return YEAR_LEVEL_MAP[key] || '';
}

function normalizeSection(value) {
  return String(value ?? '')
    .replace(/^section\s+/i, '')
    .trim()
    .toUpperCase();
}

function getSectionDepartmentId(config) {
  const deptObj =
    config?.department && typeof config.department === 'object'
      ? config.department
      : null;
  return config?.department_id ?? deptObj?.id ?? null;
}

function firstValidationMessage(err) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const message = Object.values(errors).flat().find(Boolean);
    if (message) return String(message);
  }
  return (
    err?.response?.data?.message ||
    err?.message ||
    'The server rejected this row.'
  );
}

export default function SuperAdminStudentImport() {
  const [templateVisible, setTemplateVisible] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [sectionConfigs, setSectionConfigs] = useState([]);
  const [referenceError, setReferenceError] = useState('');
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const [deptsResult, sectionsResult] = await Promise.allSettled([
        axiosInstance.get('/admin/departments', { params: { per_page: 100 } }),
        axiosInstance.get('/admin/department-sections', { params: { per_page: 100 } }),
      ]);
      if (!active) return;
      if (deptsResult.status === 'fulfilled') {
        setDepartments(toList(deptsResult.value.data));
        setReferenceError('');
      } else {
        setReferenceError(
          'Could not load departments, so rows cannot be validated yet.',
        );
      }
      if (sectionsResult.status === 'fulfilled') {
        setSectionConfigs(toList(sectionsResult.value.data));
      } else {
        setReferenceError(
          'Could not load sections, so section validation was skipped.',
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const departmentByCode = useCallback(() => {
    const map = new Map();
    departments.forEach((dept) => {
      const code = getDepartmentCode(dept);
      if (code) map.set(code, dept);
    });
    return map;
  }, [departments]);

  const validateRecords = useCallback(
    (records) => {
      const deptMap = departmentByCode();
      const seenStudentIds = new Set();
      const seenEmails = new Set();
      return records.map((record, index) => {
        const rowNumber = index + 2; // account for the header row
        const problems = [];

        REQUIRED_COLUMNS.forEach((column) => {
          if (!String(record[column] ?? '').trim()) {
            problems.push(`missing ${column}`);
          }
        });

        const studentId = String(record.student_id ?? '').trim();
        if (studentId && !/^\d{10}$/.test(studentId)) {
          problems.push('student_id must be exactly 10 digits');
        }
        if (studentId && seenStudentIds.has(studentId)) {
          problems.push(`duplicate student_id "${studentId}" in this file`);
        }
        if (studentId) seenStudentIds.add(studentId);

        const email = String(record.email ?? '').trim();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          problems.push('email is not a valid address');
        }
        if (email && seenEmails.has(email.toLowerCase())) {
          problems.push(`duplicate email "${email}" in this file`);
        }
        if (email) seenEmails.add(email.toLowerCase());

        const rawYearLevel = String(record.year_level ?? '').trim();
        if (rawYearLevel && !normalizeYearLevel(rawYearLevel)) {
          problems.push(`unknown year_level "${rawYearLevel}" (use 1st Year to 4th Year)`);
        }

        const departmentCode = String(record.department_code ?? '')
          .trim()
          .toUpperCase();
        const department = deptMap.get(departmentCode);
        if (departmentCode && !department) {
          problems.push(`unknown department_code "${departmentCode}"`);
        }

        const yearLevel = normalizeYearLevel(record.year_level);
        const section = normalizeSection(record.section);
        if (section && !/^[A-Z]$/.test(section)) {
          problems.push('section must be a single letter, e.g. A');
        }

        if (department && yearLevel && section) {
          const config = sectionConfigs.find(
            (item) =>
              Number(getSectionDepartmentId(item)) === Number(department.id) &&
              yearLevelsMatch(item?.year_level, yearLevel),
          );
          if (!config) {
            problems.push(
              `no sections configured for ${departmentCode} · ${yearLevel}`,
            );
          } else if (!toSectionOptions(config.sections).includes(section)) {
            problems.push(
              `section "${section}" is not configured for ${departmentCode} · ${yearLevel}`,
            );
          }
        }

        return {
          rowNumber,
          record,
          problems,
          valid: problems.length === 0,
          payload: {
            student_id: studentId,
            first_name: String(record.first_name ?? '').trim(),
            middle_name: String(record.middle_name ?? '').trim() || null,
            last_name: String(record.last_name ?? '').trim(),
            email,
            department_id: department?.id ?? null,
            year_level: yearLevel || null,
            section: section || null,
          },
        };
      });
    },
    [departmentByCode, sectionConfigs],
  );

  const handlePickFile = async () => {
    try {
      const picked = await pickCsvFile();
      if (!picked) return;

      if (!picked.headers.length) {
        Alert.alert('Empty file', 'The selected CSV has no readable content.');
        return;
      }

      if (!picked.headers.includes('first_name')) {
        Alert.alert(
          'Wrong template',
          'This file does not look like a students CSV. Use the students template with the expected columns.',
        );
        return;
      }

      const validated = validateRecords(picked.records);
      setResults(null);
      setFile({
        name: picked.name,
        size: picked.size,
        rows: validated,
      });
    } catch (err) {
      Alert.alert('Could not read file', err?.message || 'Try another CSV file.');
    }
  };

  const runImport = async () => {
    if (!file || importing) return;

    const validRows = file.rows.filter((row) => row.valid);
    if (!validRows.length) {
      Alert.alert('Nothing to import', 'Fix the invalid rows and pick the file again.');
      return;
    }

    setImporting(true);
    setProgress({ done: 0, total: validRows.length });

    const outcome = { created: 0, failed: [] };

    for (let i = 0; i < validRows.length; i += 1) {
      const row = validRows[i];
      try {
        await axiosInstance.post('/admin/students', row.payload);
        outcome.created += 1;
      } catch (err) {
        outcome.failed.push({ rowNumber: row.rowNumber, message: firstValidationMessage(err) });
      }
      setProgress({ done: i + 1, total: validRows.length });
    }

    setImporting(false);
    setResults(outcome);
  };

  const totalRows = file?.rows?.length ?? 0;
  const validCount = file?.rows?.filter((row) => row.valid).length ?? 0;
  const invalidCount = totalRows - validCount;

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>IMPORT WORKFLOW  /  01</Text>
          <Text style={styles.title}>Import Students</Text>
          <Text style={styles.subtitle}>
            Upload a CSV to add students to ScanFusion.
          </Text>

          {referenceError ? (
            <Text style={styles.warning}>{referenceError}</Text>
          ) : null}

          <View style={styles.requiredCard}>
            <View style={styles.fileIcon}>
              <Ionicons name="document-text-outline" size={superAdminIcons.card} color={colors.blue} />
            </View>
            <Text style={styles.cardTitle}>Required columns</Text>
            <Text style={styles.columns}>{REQUIRED_COLUMNS.join('  ·  ')}</Text>
            <Text style={styles.cardDescription}>
              Middle name is optional. student_id must be 10 digits. The section
              must be configured for the department and year level.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setTemplateVisible(true)}
            style={styles.downloadButton}
          >
            <Text style={styles.downloadText}>Download students template</Text>
          </Pressable>

          <View style={styles.chooseCard}>
            <Text style={styles.cardTitle}>Choose a file</Text>
            <Text style={styles.cardDescription}>
              Select a .csv file from your device.
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={importing}
              onPress={handlePickFile}
              style={[styles.browseButton, importing && styles.disabledButton]}
            >
              <Text style={styles.browseText}>
                {file ? 'Choose another file' : 'Browse files'}
              </Text>
            </Pressable>
          </View>

          {file ? (
            <View style={styles.previewCard}>
              <View style={styles.previewHeader}>
                <View style={styles.fileIconSmall}>
                  <Ionicons name="document-outline" size={superAdminIcons.more} color={colors.blue} />
                </View>
                <View style={styles.previewMeta}>
                  <Text numberOfLines={1} style={styles.previewName}>
                    {file.name}
                  </Text>
                  <Text style={styles.previewSubtext}>
                    {totalRows} {totalRows === 1 ? 'row' : 'rows'} ·{' '}
                    {validCount} ready · {invalidCount} with issues
                  </Text>
                </View>
              </View>

              <View style={styles.rowList}>
                {file.rows.map((row) => (
                  <View
                    key={`row-${row.rowNumber}`}
                    style={[styles.rowItem, !row.valid && styles.rowItemInvalid]}
                  >
                    <View style={styles.rowHeading}>
                      <Ionicons
                        name={row.valid ? 'checkmark-circle' : 'alert-circle'}
                        size={17}
                        color={row.valid ? '#15803D' : '#B91C1C'}
                      />
                      <Text style={styles.rowTitle}>
                        Row {row.rowNumber} ·{' '}
                        {[row.record.first_name, row.record.last_name]
                          .filter(Boolean)
                          .join(' ') || 'Unnamed'}
                      </Text>
                    </View>
                    {row.valid ? (
                      <Text style={styles.rowOk}>
                        {String(row.record.department_code || '').toUpperCase()} ·{' '}
                        {row.payload.year_level} · Section {row.payload.section}
                      </Text>
                    ) : (
                      <Text style={styles.rowProblems}>{row.problems.join(' · ')}</Text>
                    )}
                  </View>
                ))}
              </View>

              <Pressable
                accessibilityRole="button"
                disabled={importing || validCount === 0}
                onPress={runImport}
                style={[
                  styles.importAction,
                  (importing || validCount === 0) && styles.disabledButton,
                ]}
              >
                {importing ? (
                  <View style={styles.importingRow}>
                    <ActivityIndicator size="small" color={colors.white} />
                    <Text style={styles.importActionText}>
                      Importing {progress.done}/{progress.total}…
                    </Text>
                  </View>
                ) : (
                  <Text style={styles.importActionText}>
                    Import {validCount} {validCount === 1 ? 'student' : 'students'}
                  </Text>
                )}
              </Pressable>
            </View>
          ) : null}

          {results ? (
            <View
              style={[
                styles.resultCard,
                results.failed.length ? styles.resultCardWarn : styles.resultCardOk,
              ]}
            >
              <Text style={styles.resultTitle}>
                {results.created} {results.created === 1 ? 'student' : 'students'} added
              </Text>
              {results.failed.length ? (
                <View style={styles.rowList}>
                  {results.failed.map((failure) => (
                    <Text key={`fail-${failure.rowNumber}`} style={styles.rowProblems}>
                      Row {failure.rowNumber}: {failure.message}
                    </Text>
                  ))}
                </View>
              ) : (
                <Text style={styles.resultOkText}>
                  Every valid row was created successfully.
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                onPress={() => router.back()}
                style={styles.doneButton}
              >
                <Text style={styles.doneButtonText}>Back to students</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>

        {templateVisible && (
          <StudentTemplateSheet onClose={() => setTemplateVisible(false)} />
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
  warning: {
    color: '#8B5700',
    fontSize: 12,
    fontWeight: '700',
    paddingVertical: 8,
    marginTop: 10,
  },
  requiredCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 15,
  },
  fileIcon: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginBottom: 11,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  columns: {
    color: colors.blue,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 9,
  },
  cardDescription: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 8,
  },
  downloadButton: {
    minHeight: 45,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 14,
  },
  downloadText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  chooseCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 14,
  },
  browseButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 12,
  },
  browseText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.6,
  },
  previewCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 14,
  },
  previewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fileIconSmall: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.lightBlue,
    marginRight: 10,
  },
  previewMeta: {
    flex: 1,
  },
  previewName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  previewSubtext: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  rowList: {
    gap: 8,
    marginTop: 12,
  },
  rowItem: {
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: '#F0FDF4',
  },
  rowItemInvalid: {
    backgroundColor: '#FEF2F2',
  },
  rowHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  rowOk: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 3,
    marginLeft: 23,
  },
  rowProblems: {
    color: '#B91C1C',
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
    marginLeft: 23,
  },
  importAction: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 14,
  },
  importActionText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  importingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resultCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 17,
    marginTop: 14,
  },
  resultCardOk: {
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
  },
  resultCardWarn: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
  },
  resultTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  resultOkText: {
    color: '#15803D',
    fontSize: 13,
    marginTop: 6,
  },
  doneButton: {
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 12,
  },
  doneButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
