import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import CsvFilePickerSheet from '../../../components/CsvFilePickerSheet';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';
import axiosInstance from '../../../helpers/axiosInstance';

function extractFileMeta(picked) {
  if (!picked) return { name: '', uri: '', mimeType: 'text/csv' };
  if (typeof picked === 'string') {
    return { name: picked, uri: '', mimeType: 'text/csv' };
  }
  return {
    name: picked.name || picked.fileName || 'program_chairs.csv',
    uri: picked.uri || '',
    mimeType: picked.mimeType || 'text/csv',
  };
}

export default function SuperAdminProgramChairImport() {
  const [templateOpen, setTemplateOpen] = useState(false);
  const [filePickerOpen, setFilePickerOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fileMeta = extractFileMeta(selectedFile);

  const handleImportCsv = async () => {
    if (!fileMeta.name || uploading) return;

    if (!fileMeta.uri) {
      Alert.alert(
        'File URI Missing',
        'Ang napiling file ay walang device file URI (mock selection lang). Ikonekta ang expo-document-picker sa CsvFilePickerSheet para maipadala ang aktwal na .csv file sa Laravel.',
      );
      return;
    }

    try {
      setUploading(true);
      const formData = new FormData();
      formData.append('file', {
        uri: fileMeta.uri,
        name: fileMeta.name,
        type: fileMeta.mimeType,
      });

      const res = await axiosInstance.post(
        '/admin/program-chairs/import',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        },
      );

      Alert.alert(
        'Import Complete',
        res?.data?.message ||
          `Na-upload at na-import na ang ${fileMeta.name}.`,
      );
      setSelectedFile(null);
    } catch (err) {
      Alert.alert(
        'Import Failed',
        err?.response?.data?.message ||
          err?.message ||
          'Hindi na-import ang CSV file.',
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>IMPORT WORKFLOW  /  01</Text>
          <Text style={styles.title}>Import Program Chairs</Text>
          <Text style={styles.subtitle}>
            Upload a CSV to add program chairs to ScanFusion.
          </Text>

          <View style={styles.requiredCard}>
            <View style={styles.documentIcon}>
              <Ionicons
                name="document-text-outline"
                size={26}
                color={colors.blue}
              />
            </View>
            <Text style={styles.cardTitle}>Required columns</Text>
            <Text style={styles.columnNames}>
              first_name{'  ·  '}last_name{'  ·  '}email{'  ·  '}department_code
            </Text>
            <Text style={styles.instructions}>
              Use one valid department code per chair. Emails must not duplicate
              an existing chair or another row.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => setTemplateOpen(true)}
            style={styles.templateButton}
          >
            <Ionicons name="download-outline" size={18} color={colors.blue} />
            <Text style={styles.templateButtonText}>
              Download program chairs template
            </Text>
          </Pressable>

          <View style={styles.fileCard}>
            <Text style={styles.fileTitle}>Choose a file</Text>
            <Text style={styles.fileDescription}>
              Select a .csv file from your device.
            </Text>
            {fileMeta.name ? (
              <View style={styles.selectedFile}>
                <Ionicons
                  name="document-attach-outline"
                  size={17}
                  color={colors.activeText}
                />
                <Text style={styles.selectedFileText}>{fileMeta.name}</Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => setFilePickerOpen(true)}
              style={styles.browseButton}
            >
              <Text style={styles.browseButtonText}>Browse files</Text>
            </Pressable>

            {fileMeta.name ? (
              <Pressable
                accessibilityRole="button"
                disabled={uploading}
                onPress={handleImportCsv}
                style={[styles.uploadButton, uploading && styles.disabledButton]}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.uploadButtonText}>Import CSV now</Text>
                )}
              </Pressable>
            ) : null}
          </View>
        </ScrollView>

        {templateOpen && (
          <StudentTemplateSheet
            onClose={() => setTemplateOpen(false)}
            saveUnavailable
          />
        )}
        {filePickerOpen && (
          <CsvFilePickerSheet
            onClose={() => setFilePickerOpen(false)}
            onSelect={(pickedFile) => {
              setSelectedFile(pickedFile);
              setFilePickerOpen(false);
            }}
          />
        )}
      </View>
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 19,
    paddingTop: 31,
    paddingBottom: 28,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 11,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 4,
  },
  requiredCard: {
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
    marginTop: 17,
  },
  documentIcon: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 13,
  },
  columnNames: {
    color: colors.blue,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
    marginTop: 9,
  },
  instructions: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 9,
  },
  templateButton: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    marginTop: 14,
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '700',
  },
  fileCard: {
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
    marginTop: 15,
  },
  fileTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  fileDescription: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 8,
  },
  selectedFile: {
    minHeight: 40,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    backgroundColor: colors.activeBackground,
    marginTop: 11,
  },
  selectedFileText: {
    color: colors.activeText,
    fontSize: 13,
    fontWeight: '700',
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
  uploadButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.navy,
    marginTop: 10,
  },
  disabledButton: {
    opacity: 0.6,
  },
  uploadButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});