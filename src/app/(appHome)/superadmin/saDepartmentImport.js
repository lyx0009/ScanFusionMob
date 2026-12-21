import { Ionicons } from '@expo/vector-icons';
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
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';
import { pickCsvFile } from '../../../helpers/csv';
import { superAdminIcons, superAdminType } from '../../../theme/superadmin';

const REQUIRED_COLUMNS = ['department_code', 'department_name'];

const TEMPLATE_ROWS = [
  ['BSED', 'Bachelor of Secondary Education'],
  ['BEED', 'Bachelor of Elementary Education'],
];

function firstValidationMessage(err) {
  const errors = err?.response?.data?.errors;
  if (errors && typeof errors === 'object') {
    const message = Object.values(errors).flat().find(Boolean);
    if (message) return String(message);
  }
  return err?.response?.data?.message || err?.message || 'The server rejected this row.';
}

export default function SuperAdminDepartmentImport() {
  const [templateVisible, setTemplateVisible] = useState(false);
  const [existingCodes, setExistingCodes] = useState(null);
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
        const rows = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : [];
        setExistingCodes(
          new Set(
            rows
              .map((row) => String(row?.department_code ?? '').trim().toUpperCase())
              .filter(Boolean),
          ),
        );
        setReferenceError('');
      } catch {
        if (!active) return;
        setExistingCodes(null);
        setReferenceError(
          'Could not load existing departments, so duplicate codes cannot be checked yet.',
        );
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const validateRecords = (records) => {
    const seenCodes = new Set();
    return records.map((record, index) => {
      const rowNumber = index + 2;
      const problems = [];
      const code = String(record.department_code ?? '').trim().toUpperCase();
      const name = String(record.department_name ?? '').trim();

      if (!code) problems.push('missing department_code');
      if (!name) problems.push('missing department_name');
      if (code && code.length > 20) problems.push('department_code must be 20 characters or fewer');
      if (name && name.length > 100) problems.push('department_name must be 100 characters or fewer');
      if (code && seenCodes.has(code)) problems.push(`duplicate department_code "${code}" in this file`);
      if (code && existingCodes?.has(code)) problems.push(`"${code}" already exists`);
      if (code) seenCodes.add(code);

      return {
        rowNumber,
        code,
        name,
        problems,
        valid: problems.length === 0,
        payload: { department_code: code, department_name: name },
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

      if (!picked.headers.includes('department_code')) {
        Alert.alert(
          'Wrong template',
          'This file is missing department_code. Use the departments template.',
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
        await axiosInstance.post('/admin/departments', row.payload);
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
          <Text style={styles.title}>Import Departments</Text>
          <Text style={styles.subtitle}>
            Upload a CSV to add departments to ScanFusion.
          </Text>

          {referenceError ? (
            <Text style={styles.warning}>{referenceError}</Text>
          ) : null}

          <View style={styles.requiredCard}>
            <View style={styles.fileIcon}>
              <Ionicons name="document-text-outline" size={25} color={colors.blue} />
            </View>
            <Text style={styles.cardTitle}>Required columns</Text>
            <Text style={styles.columns}>{REQUIRED_COLUMNS.join('  ·  ')}</Text>
            <Text style={styles.cardDescription}>
              Codes must be unique. Existing codes cannot be imported twice.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setTemplateVisible(true)}
            style={styles.templateButton}
          >
            <Text style={styles.templateButtonText}>Download departments template</Text>
          </Pressable>

          <View style={styles.chooseCard}>
            <Text style={styles.chooseTitle}>Choose a file</Text>
            <Text style={styles.chooseDescription}>Select a .csv file from your device.</Text>
            <Pressable
              accessibilityRole="button"
              disabled={importing}
              onPress={handlePickFile}
              style={[styles.browseButton, importing && styles.disabledButton]}
            >
              <Text style={styles.browseButtonText}>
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
                    {totalRows} {totalRows === 1 ? 'row' : 'rows'} · {validCount} ready ·{' '}
                    {invalidCount} with issues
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
                        Row {row.rowNumber} · {row.code || 'Unnamed'}
                      </Text>
                    </View>
                    {row.valid ? (
                      <Text style={styles.rowOk}>{row.name}</Text>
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
                    Import {validCount} {validCount === 1 ? 'department' : 'departments'}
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
                {results.created} {results.created === 1 ? 'department' : 'departments'} added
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
                style={styles.doneButton}
              >
                <Text style={styles.doneButtonText}>Back to departments</Text>
              </Pressable>
            </View>
          ) : null}
        </ScrollView>

        {templateVisible && (
          <StudentTemplateSheet
            description="Export a ready-to-fill CSV template for department imports."
            dialogTitle="Save departments template"
            filename="scanfusion_departments_template.csv"
            headers={REQUIRED_COLUMNS}
            onClose={() => setTemplateVisible(false)}
            sampleRows={TEMPLATE_ROWS}
            title="Save departments template"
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
  requiredCard: {
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  fileIcon: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginBottom: 12,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  columns: {
    color: colors.blue,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    marginTop: 7,
  },
  cardDescription: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 8,
  },
  templateButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 14,
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
  chooseCard: {
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 14,
  },
  chooseTitle: {
    color: colors.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '800',
  },
  chooseDescription: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
  },
  browseButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 12,
  },
  browseButtonText: {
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
    borderRadius: 16,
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
