import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

const DEFAULT_HEADERS = [
  'first_name',
  'last_name',
  'email',
  'department_code',
];

const DEFAULT_SAMPLE_ROWS = [
  ['Maria', 'Santos', 'm.santos@scanfusion.edu', 'CCS'],
  ['Daniel', 'Reyes', 'd.reyes@scanfusion.edu', 'COE'],
];

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function buildCsvContent(headers = DEFAULT_HEADERS, sampleRows = DEFAULT_SAMPLE_ROWS) {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...sampleRows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  return `${lines.join('\n')}\n`;
}

export default function StudentTemplateSheet({
  onClose,
  filename = 'scanfusion_template.csv',
  headers = DEFAULT_HEADERS,
  sampleRows = DEFAULT_SAMPLE_ROWS,
}) {
  const [saving, setSaving] = useState(false);

  const handleSaveToFiles = async () => {
    if (saving) return;

    try {
      setSaving(true);
      const baseDir =
        FileSystem.documentDirectory || FileSystem.cacheDirectory;

      if (!baseDir) {
        Alert.alert(
          'Storage Unavailable',
          'Walang available na storage directory sa device na ito.',
        );
        return;
      }

      const safeName = filename.endsWith('.csv') ? filename : `${filename}.csv`;
      const fileUri = `${baseDir}${safeName}`;
      const csvContent = buildCsvContent(headers, sampleRows);

      await FileSystem.writeAsStringAsync(fileUri, csvContent, {
        encoding: FileSystem.EncodingType.UTF8,
      });

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(fileUri, {
          mimeType: 'text/csv',
          dialogTitle: `Save ${safeName}`,
          UTI: 'public.comma-separated-values-text',
        });
      } else {
        Alert.alert(
          'Template Saved',
          `Na-save ang ${safeName} sa device storage:\n${fileUri}`,
        );
      }
    } catch (err) {
      Alert.alert(
        'Save Failed',
        err?.message || 'Hindi na-save ang CSV template sa device.',
      );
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
          <Text style={styles.title}>Save CSV template</Text>
          <Text style={styles.description}>
            Export a ready-to-fill CSV template and save it to your device.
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