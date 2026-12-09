import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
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

export default function SuperAdminProgramChairImport() {
  const [templateOpen, setTemplateOpen] = useState(false);
  const [filePickerOpen, setFilePickerOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState('');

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
            {selectedFile ? (
              <View style={styles.selectedFile}>
                <Ionicons
                  name="document-attach-outline"
                  size={17}
                  color={colors.activeText}
                />
                <Text style={styles.selectedFileText}>{selectedFile}</Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => setFilePickerOpen(true)}
              style={styles.browseButton}
            >
              <Text style={styles.browseButtonText}>Browse files</Text>
            </Pressable>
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
            onSelect={(fileName) => {
              setSelectedFile(fileName);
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
});
