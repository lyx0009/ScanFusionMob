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
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  YEAR_LEVELS,
  createPcStudentAPI,
  getApiErrorMessage,
  getAllPcStudentsAPI,
  getPcSectionsAPI,
} from '../../../api/ProgramChair/programchair_api';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import { pickCsvFile } from '../../../helpers/csv';

const colors = {
  background: '#F1F4F9',
  text: '#172A45',
  secondary: '#68778C',
  blue: '#2D63D8',
  border: '#E1E7EF',
  white: '#FFFFFF',
  activeBackground: '#DDF5E9',
  activeText: '#167552',
  errorText: '#B4233A',
};

const REQUIRED_COLUMNS = [
  'student_id',
  'first_name',
  'last_name',
  'email',
  'year_level',
  'section',
];
const TEMPLATE_HEADERS = [
  'student_id',
  'first_name',
  'middle_name',
  'last_name',
  'email',
  'year_level',
  'section',
];
const TEMPLATE_ROWS = [
  ['2025000001', 'Maria', 'Cruz', 'Santos', 'm.santos@scanfusion.edu', '1st Year', 'A'],
  ['2025000002', 'Daniel', '', 'Reyes', 'd.reyes@scanfusion.edu', '1st Year', 'B'],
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

export default function PcStudentImport() {
  const [templateVisible, setTemplateVisible] = useState(false);
  const [existingStudentIds, setExistingStudentIds] = useState(null);
  const [existingEmails, setExistingEmails] = useState(null);
  const [sectionsByYear, setSectionsByYear] = useState({});
  const [referenceError, setReferenceError] = useState('');
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [students, ...sectionLists] = await Promise.all([
          getAllPcStudentsAPI(),
          ...YEAR_LEVELS.map((year) => getPcSectionsAPI(year).catch(() => [])),
        ]);
        if (!active) return;
        setExistingStudentIds(
          new Set(students.map((student) => String(student.studentId).trim())),
        );
        setExistingEmails(
          new Set(
            students
              .map((student) => String(student.email).trim().toLowerCase())
              .filter(Boolean),
          ),
        );
        const map = {};
        YEAR_LEVELS.forEach((year, index) => {
          map[year] = sectionLists[index] || [];
        });
        setSectionsByYear(map);
        setReferenceError('');
      } catch {
        if (!active) return;
        setReferenceError(
          'Could not load existing students or sections, so some checks were skipped.',
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const validateRecords = useCallback(
    (records) => {
      const seenIds = new Set();
      const seenEmails = new Set();
      return records.map((record, index) => {
        const rowNumber = index + 2;
        const problems = [];

        REQUIRED_COLUMNS.forEach((column) => {
          if (!String(record[column] ?? '').trim()) problems.push(`missing ${column}`);
        });

        const studentId = String(record.student_id ?? '').trim();
        if (studentId && !/^\d{10}$/.test(studentId)) {
          problems.push('student_id must be exactly 10 digits');
        }
        if (studentId && seenIds.has(studentId)) {
          problems.push(`duplicate student_id "${studentId}" in this file`);
        }
        if (studentId && existingStudentIds?.has(studentId)) {
          problems.push(`student_id "${studentId}" already exists`);
        }
        if (studentId) seenIds.add(studentId);

        const email = String(record.email ?? '').trim();
        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          problems.push('email is not a valid address');
        }
        if (email && seenEmails.has(email.toLowerCase())) {
          problems.push(`duplicate email "${email}" in this file`);
        }
        if (email && existingEmails?.has(email.toLowerCase())) {
          problems.push(`email "${email}" already exists`);
        }
        if (email) seenEmails.add(email.toLowerCase());

        const rawYear = String(record.year_level ?? '').trim();
        const yearLevel = normalizeYearLevel(rawYear);
        if (rawYear && !yearLevel) {
          problems.push(`unknown year_level "${rawYear}" (use 1st Year to 4th Year)`);
        }

        const section = normalizeSection(record.section);
        if (section && !/^[A-Z]$/.test(section)) {
          problems.push('section must be a single letter, e.g. A');
        }

        if (yearLevel && section && sectionsByYear[yearLevel]) {
          const allowed = sectionsByYear[yearLevel];
          if (!allowed.includes(section)) {
            problems.push(
              `section "${section}" is not configured for ${yearLevel}${
                allowed.length ? ` (allowed: ${allowed.join(', ')})` : ''
              }`,
            );
          }
        }

        return {
          rowNumber,
          studentId,
          firstName: String(record.first_name ?? '').trim(),
          lastName: String(record.last_name ?? '').trim(),
          yearLevel,
          section,
          email,
          problems,
          valid: problems.length === 0,
          payload: {
            studentId,
            firstName: String(record.first_name ?? '').trim(),
            middleName: String(record.middle_name ?? '').trim() || null,
            lastName: String(record.last_name ?? '').trim(),
            email,
            yearLevel,
            section,
          },
        };
      });
    },
    [existingEmails, existingStudentIds, sectionsByYear],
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
          'This file does not look like a students CSV. Use the students template.',
        );
        return;
      }

      setResults(null);
      setFile({ name: picked.name, rows: validateRecords(picked.records) });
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
        await createPcStudentAPI(row.payload);
        outcome.created += 1;
      } catch (error) {
        outcome.failed.push({
          rowNumber: row.rowNumber,
          message: getApiErrorMessage(error, 'The server rejected this row.'),
        });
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
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.flowHeader}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={21} color={colors.text} />
        </Pressable>
        <Text style={styles.flowTitle}>Import students</Text>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>IMPORT WORKFLOW / 01</Text>
        <Text style={styles.title}>Import students</Text>
        <Text style={styles.subtitle}>
          Upload a CSV to add students to your department.
        </Text>

        {referenceError ? <Text style={styles.warning}>{referenceError}</Text> : null}

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Required columns</Text>
          <Text style={styles.columns}>{REQUIRED_COLUMNS.join('  ·  ')}</Text>
          <Text style={styles.cardText}>
            Department and school year are assigned automatically from your account and
            Settings. Sections must be configured for the year level.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={() => setTemplateVisible(true)}
          style={styles.templateButton}
        >
          <Ionicons name="download-outline" size={17} color={colors.blue} />
          <Text style={styles.templateButtonText}>Download students template</Text>
        </Pressable>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Choose a file</Text>
          <Text style={styles.cardText}>Select a .csv file from your device.</Text>
          <Pressable
            accessibilityRole="button"
            disabled={importing}
            onPress={handlePickFile}
            style={[styles.primaryButton, importing && styles.disabledButton]}
          >
            <Text style={styles.primaryButtonText}>
              {file ? 'Choose another file' : 'Browse files'}
            </Text>
          </Pressable>
        </View>

        {file ? (
          <View style={styles.card}>
            <Text style={styles.fileName}>{file.name}</Text>
            <Text style={styles.fileMeta}>
              {totalRows} {totalRows === 1 ? 'row' : 'rows'} · {validCount} ready ·{' '}
              {invalidCount} with issues
            </Text>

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
                      color={row.valid ? colors.activeText : colors.errorText}
                    />
                    <Text style={styles.rowTitle}>
                      Row {row.rowNumber} ·{' '}
                      {[row.firstName, row.lastName].filter(Boolean).join(' ') || 'Unnamed'}
                    </Text>
                  </View>
                  {row.valid ? (
                    <Text style={styles.rowOk}>
                      {row.studentId} · {row.yearLevel} · Section {row.section}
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
                styles.primaryButton,
                (importing || validCount === 0) && styles.disabledButton,
              ]}
            >
              {importing ? (
                <View style={styles.importingRow}>
                  <ActivityIndicator size="small" color={colors.white} />
                  <Text style={styles.primaryButtonText}>
                    Importing {progress.done}/{progress.total}…
                  </Text>
                </View>
              ) : (
                <Text style={styles.primaryButtonText}>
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
              <Text style={styles.resultOkText}>Every valid row was created.</Text>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.back()}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Back to students</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>

      {templateVisible && (
        <StudentTemplateSheet
          description="Export a ready-to-fill CSV template for student imports."
          dialogTitle="Save students template"
          filename="scanfusion_students_template.csv"
          headers={TEMPLATE_HEADERS}
          onClose={() => setTemplateVisible(false)}
          sampleRows={TEMPLATE_ROWS}
          title="Save students template"
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 12,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  flowTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  content: {
    paddingHorizontal: 13,
    paddingTop: 16,
    paddingBottom: 24,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '800',
    marginTop: 4,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  warning: {
    color: '#8B5700',
    fontSize: 11,
    fontWeight: '700',
    paddingVertical: 8,
    marginTop: 6,
  },
  card: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    backgroundColor: colors.white,
    marginTop: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  columns: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 7,
  },
  cardText: {
    color: colors.secondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },
  templateButton: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 12,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 12,
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '700',
  },
  primaryButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 12,
    paddingHorizontal: 12,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.55,
  },
  importingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fileName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  fileMeta: {
    color: colors.secondary,
    fontSize: 11,
    marginTop: 2,
  },
  rowList: {
    gap: 8,
    marginTop: 10,
  },
  rowItem: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 11,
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
    fontSize: 12,
    fontWeight: '700',
  },
  rowOk: {
    color: colors.secondary,
    fontSize: 11,
    marginTop: 3,
    marginLeft: 23,
  },
  rowProblems: {
    color: colors.errorText,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
    marginLeft: 23,
  },
  resultCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 15,
    marginTop: 12,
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
    fontSize: 14,
    fontWeight: '800',
  },
  resultOkText: {
    color: colors.activeText,
    fontSize: 12,
    marginTop: 6,
  },
});
