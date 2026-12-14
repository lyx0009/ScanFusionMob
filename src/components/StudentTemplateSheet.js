import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { buildCsv, saveCsvFile } from '../helpers/csv';
import { studentTheme as colors } from './StudentWorkflowShell';

const DEFAULT_HEADERS = [
  'student_id',
  'first_name',
  'middle_name',
  'last_name',
  'email',
  'department_code',
  'year_level',
  'section',
];

const DEFAULT_SAMPLE_ROWS = [
  [
    '2025000001',
    'Maria',
    'Cruz',
    'Santos',
    'm.santos@scanfusion.edu',
    'BSIT',
    '1st Year',
    'A',
  ],
  [
    '2025000002',
    'Daniel',
    '',
    'Reyes',
    'd.reyes@scanfusion.edu',
    'BIT',
    '1st Year',
    'B',
  ],
];

function buildCsvContent(headers = DEFAULT_HEADERS, sampleRows = DEFAULT_SAMPLE_ROWS) {
  return buildCsv(headers, sampleRows);
}

export default function StudentTemplateSheet({
  onClose,
  filename = 'scanfusion_students_template.csv',
  headers = DEFAULT_HEADERS,
  sampleRows = DEFAULT_SAMPLE_ROWS,
  title = 'Save CSV template',
  description,
  dialogTitle,
}) {
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState(null);

  const handleSaveToFiles = async () => {
    if (saving) return;

    try {
      setSaving(true);
      setStatus(null);
      const safeName = filename.endsWith('.csv') ? filename : `${filename}.csv`;
      const csvContent = buildCsvContent(headers, sampleRows);
      const result = await saveCsvFile(
        safeName,
        csvContent,
        dialogTitle || `Save ${safeName}`,
      );
      result.cleanup?.();

      if (result.shared) {
        setStatus({
          tone: 'ok',
          title: 'Download started',
          message: `${safeName} was generated. Save it from your browser or share sheet.`,
        });
      } else {
        // The file is on disk but no share sheet was available, so show the user
        // where it is instead of leaving the tap looking like nothing happened.
        setStatus({
          tone: 'warn',
          title: 'Saved, but not shared',
          message: `${safeName} was saved to:\n${result.uri}\n\nThe share sheet is not available on this device.`,
        });
      }
    } catch (err) {
      setStatus({
        tone: 'error',
        title: 'Save failed',
        message: err?.message || 'The CSV template could not be saved.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      transparent
      animationType="slide"
      visible
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <Pressable style={styles.dismissArea} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <Text style={styles.eyebrow}>DEVICE FILE ACTION</Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>
            {description ||
              'Export a ready-to-fill CSV template and save it to your device.'}
          </Text>

          <View style={styles.filePreviewCard}>
            <View style={styles.fileIconBox}>
              <Ionicons
                name="download-outline"
                size={22}
                color={colors.blue}
              />
            </View>
            <View style={styles.fileMeta}>
              <Text style={styles.fileName}>{filename}</Text>
              <Text style={styles.fileSubtext}>CSV template</Text>
            </View>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={handleSaveToFiles}
            style={[
              styles.primaryButton,
              saving && styles.buttonDisabled,
            ]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.primaryButtonText}>Save to Files</Text>
            )}
          </Pressable>

          {status && (
            <View
              style={[
                styles.statusBox,
                status.tone === 'error' && styles.statusError,
                status.tone === 'warn' && styles.statusWarn,
              ]}
            >
              <Text style={styles.statusTitle}>{status.title}</Text>
              <Text selectable style={styles.statusMessage}>
                {status.message}
              </Text>
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={saving}
            onPress={onClose}
            style={styles.secondaryButton}
          >
            <Text style={styles.secondaryButtonText}>Done</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(23, 42, 69, 0.35)',
  },
  dismissArea: {
    flex: 1,
  },
  sheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  handle: {
    width: 44,
    height: 5,
    borderRadius: 999,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginBottom: 16,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '800',
    marginTop: 6,
  },
  description: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  filePreviewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.background,
    marginTop: 18,
  },
  fileIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  fileMeta: {
    flex: 1,
  },
  fileName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  fileSubtext: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 14,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '800',
  },
  statusBox: {
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 13,
    backgroundColor: '#F0FDF4',
    marginTop: 12,
  },
  statusWarn: {
    borderColor: '#FDE68A',
    backgroundColor: '#FFFBEB',
  },
  statusError: {
    borderColor: '#FECACA',
    backgroundColor: '#FEF2F2',
  },
  statusTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  statusMessage: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  secondaryButton: {
    minHeight: 46,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
});