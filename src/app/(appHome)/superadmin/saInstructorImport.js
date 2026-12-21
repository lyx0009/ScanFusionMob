import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';
import { pickCsvFile } from '../../../helpers/csv';
import { superAdminIcons, superAdminType } from '../../../theme/superadmin';

const REQUIRED_COLUMNS = [
  'first_name',
  'last_name',
  'email',
  'department_codes',
];
const OPTIONAL_COLUMNS = ['middle_name', 'phone'];

const TEMPLATE_HEADERS = [
  'first_name',
  'middle_name',
  'last_name',
  'email',
  'phone',
  'department_codes',
];
const TEMPLATE_ROWS = [
  ['Joaquin', 'R.', 'Dela Cruz', 'j.delacruz@scanfusion.edu', '09175550168', 'BSIT'],
  ['Nina', '', 'Garcia', 'n.garcia@scanfusion.edu', '09175550181', 'BIT,BSIT'],
];

function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

function firstValidationMessage(err) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const message = Object.values(errors).flat().find(Boolean);
    if (message) return String(message);
  }
  return err?.response?.data?.message || err?.message || 'The server rejected this row.';
}

export default function SuperAdminInstructorImport() {
  const [templateOpen, setTemplateOpen] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [referenceError, setReferenceError] = useState('');
  const [file, setFile] = useState(null);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [results, setResults] = useState(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await axiosInstance.get('/admin/departments', {
          params: { per_page: 100 },
        });
        if (!active) return;
        setDepartments(
          toList(res.data).map((item) => ({
            id: item?.id,
            code: String(item?.department_code ?? '').toUpperCase(),
          })),
        );
        setReferenceError('');
      } catch {
        if (!active) return;
        setReferenceError(
          'Could not load departments, so department codes cannot be checked yet.',
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const departmentByCode = useMemo(() => {
    const map = new Map();
    departments.forEach((department) => {
      if (department.code) map.set(department.code, department);
    });
    return map;
  }, [departments]);

  const validateRecords = (records) => {
    const seenEmails = new Set();
    return records.map((record, index) => {
      const rowNumber = index + 2;
      const problems = [];

      REQUIRED_COLUMNS.forEach((column) => {
        if (!String(record[column] ?? '').trim()) problems.push(`missing ${column}`);
      });

      const email = String(record.email ?? '').trim();
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        problems.push('email is not a valid address');
      }
      if (email && seenEmails.has(email.toLowerCase())) {
        problems.push(`duplicate email "${email}" in this file`);
      }
      if (email) seenEmails.add(email.toLowerCase());

      const codes = String(record.department_codes ?? '')
        .split(/[;,/|]/)
        .map((code) => code.trim().toUpperCase())
        .filter(Boolean);

      const unknown = codes.filter((code) => !departmentByCode.has(code));
      if (codes.length && unknown.length) {
        problems.push(`unknown department_code ${unknown.join(', ')}`);
      }

      const matched = codes
        .map((code) => departmentByCode.get(code))
        .filter(Boolean);

      return {
        rowNumber,
        firstName: String(record.first_name ?? '').trim(),
        lastName: String(record.last_name ?? '').trim(),
        email,
        codes,
        problems,
        valid: problems.length === 0,
        payload: {
          first_name: String(record.first_name ?? '').trim(),
          middle_name: String(record.middle_name ?? '').trim() || null,
          last_name: String(record.last_name ?? '').trim(),
          email,
          phone: String(record.phone ?? '').trim() || null,
          department_ids: matched.map((department) => Number(department.id)),
        },
      };
    });
  };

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
          'This file does not look like an instructors CSV. Use the instructors template.',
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
        await axiosInstance.post('/admin/instructors', row.payload);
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
          <Text style={styles.eyebrow}>IMPORT WORKFLOW / 01</Text>
          <Text style={styles.title}>Import instructors</Text>
          <Text style={styles.subtitle}>
            Upload a CSV to add instructors to ScanFusion.
          </Text>

          {referenceError ? <Text style={styles.warning}>{referenceError}</Text> : null}

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeading}>
              <View style={styles.headingIcon}>
                <Ionicons name="list-outline" size={superAdminIcons.more} color={colors.blue} />
              </View>
              <View style={styles.headingCopy}>
                <Text style={styles.cardTitle}>Required columns</Text>
                <Text style={styles.cardSubtitle}>
                  These columns must be included in the CSV.
                </Text>
              </View>
            </View>
            <Text style={styles.columns}>{REQUIRED_COLUMNS.join('  ·  ')}</Text>
            <View style={styles.optionalNote}>
              <Text style={styles.optionalTitle}>Optional columns</Text>
              <Text style={styles.optionalText}>{OPTIONAL_COLUMNS.join(' and ')}</Text>
            </View>
            <Text style={styles.helperText}>
              Separate multiple department codes with a comma, for example
              &quot;BSIT,BIT&quot;.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setTemplateOpen(true)}
            style={styles.outlineButton}
          >
            <Ionicons name="download-outline" size={17} color={colors.blue} />
            <Text style={styles.outlineButtonText}>Download instructor template</Text>
          </Pressable>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeading}>
              <View style={styles.headingIcon}>
                <Ionicons name="cloud-upload-outline" size={superAdminIcons.more} color={colors.blue} />
              </View>
              <View style={styles.headingCopy}>
                <Text style={styles.cardTitle}>Choose a CSV file</Text>
                <Text style={styles.cardSubtitle}>
                  Select the instructor list from your device.
                </Text>
              </View>
            </View>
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
            <View style={styles.sectionCard}>
              <Text style={styles.previewName}>{file.name}</Text>
              <Text style={styles.previewSubtext}>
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
                        color={row.valid ? '#15803D' : '#B91C1C'}
                      />
                      <Text style={styles.rowTitle}>
                        Row {row.rowNumber} ·{' '}
                        {[row.firstName, row.lastName].filter(Boolean).join(' ') || 'Unnamed'}
                      </Text>
                    </View>
                    {row.valid ? (
                      <Text style={styles.rowOk}>
                        {row.codes.join(', ') || 'No departments'} · {row.email}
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
                    Import {validCount} {validCount === 1 ? 'instructor' : 'instructors'}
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
                {results.created} {results.created === 1 ? 'instructor' : 'instructors'} added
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
                <Text style={styles.primaryButtonText}>Back to instructors</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>

        {templateOpen && (
          <StudentTemplateSheet
            description="Export a ready-to-fill CSV template for instructor imports."
            dialogTitle="Save instructors template"
            filename="scanfusion_instructor_template.csv"
            headers={TEMPLATE_HEADERS}
            onClose={() => setTemplateOpen(false)}
            sampleRows={TEMPLATE_ROWS}
            title="Save instructors template"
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
    marginTop: 6,
  },
  sectionCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.white,
    marginTop: 15,
  },
  sectionHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headingIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginRight: 10,
  },
  headingCopy: {
    flex: 1,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  cardSubtitle: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  columns: {
    color: colors.blue,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 13,
  },
  optionalNote: {
    padding: 11,
    borderRadius: 11,
    backgroundColor: colors.background,
    marginTop: 10,
  },
  optionalTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '800',
  },
  optionalText: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 3,
  },
  helperText: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 11,
  },
  outlineButton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
    marginTop: 10,
  },
  outlineButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '800',
  },
  primaryButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 11,
    backgroundColor: colors.blue,
    marginTop: 13,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.6,
  },
  importingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
  resultCard: {
    padding: 14,
    borderWidth: 1,
    borderRadius: 16,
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
});
