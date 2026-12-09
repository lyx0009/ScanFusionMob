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

const requiredColumns = [
  { name: 'first_name', description: 'Instructor first name' },
  { name: 'last_name', description: 'Instructor last name' },
  { name: 'email', description: 'Instructor email address' },
  { name: 'department_codes', description: 'One or more assigned department codes' },
];

export default function SuperAdminInstructorImport() {
  const [templateOpen, setTemplateOpen] = useState(false);
  const [filePickerOpen, setFilePickerOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState('');

  const selectFile = (fileName) => {
    setSelectedFile(fileName);
    setFilePickerOpen(false);
  };

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>INSTRUCTOR DIRECTORY</Text>
          <Text style={styles.title}>Import instructors</Text>
          <Text style={styles.subtitle}>
            Prepare a CSV file with the required columns, then browse for it on
            your device.
          </Text>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeading}>
              <View style={styles.headingIcon}>
                <Ionicons name="list-outline" size={19} color={colors.blue} />
              </View>
              <View style={styles.headingCopy}>
                <Text style={styles.cardTitle}>Required columns</Text>
                <Text style={styles.cardSubtitle}>
                  These columns must be included in the CSV.
                </Text>
              </View>
            </View>

            <View style={styles.columnList}>
              {requiredColumns.map((column) => (
                <View key={column.name} style={styles.columnRow}>
                  <View style={styles.columnNameWrap}>
                    <Text style={styles.columnName}>{column.name}</Text>
                    <Text style={styles.requiredTag}>REQUIRED</Text>
                  </View>
                  <Text style={styles.columnDescription}>{column.description}</Text>
                </View>
              ))}
            </View>

            <View style={styles.optionalNote}>
              <Text style={styles.optionalTitle}>Optional columns</Text>
              <Text style={styles.optionalText}>middle_name and phone</Text>
            </View>
            <Text style={styles.helperText}>
              List multiple department codes in the department assignments field.
            </Text>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeading}>
              <View style={styles.headingIcon}>
                <Ionicons name="document-text-outline" size={19} color={colors.blue} />
              </View>
              <View style={styles.headingCopy}>
                <Text style={styles.cardTitle}>Use the instructor template</Text>
                <Text style={styles.cardSubtitle}>
                  Start with the correct column names and format.
                </Text>
              </View>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTemplateOpen(true)}
              style={styles.outlineButton}
            >
              <Ionicons name="download-outline" size={17} color={colors.blue} />
              <Text style={styles.outlineButtonText}>Download instructor template</Text>
            </Pressable>
          </View>

          <View style={styles.sectionCard}>
            <View style={styles.sectionHeading}>
              <View style={styles.headingIcon}>
                <Ionicons name="cloud-upload-outline" size={19} color={colors.blue} />
              </View>
              <View style={styles.headingCopy}>
                <Text style={styles.cardTitle}>Choose a CSV file</Text>
                <Text style={styles.cardSubtitle}>
                  Select the instructor list from your device.
                </Text>
              </View>
            </View>
            {selectedFile ? (
              <View style={styles.selectedFile}>
                <Ionicons name="document-attach-outline" size={18} color={colors.activeText} />
                <Text style={styles.selectedFileText}>{selectedFile}</Text>
              </View>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() => setFilePickerOpen(true)}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Browse files</Text>
            </Pressable>
          </View>
        </ScrollView>

        {templateOpen && (
          <StudentTemplateSheet
            fileName="scanfusion_instructor_template.csv"
            onClose={() => setTemplateOpen(false)}
            saveUnavailable
          />
        )}
        {filePickerOpen && (
          <CsvFilePickerSheet
            onClose={() => setFilePickerOpen(false)}
            onSelect={selectFile}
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
    paddingTop: 24,
    paddingBottom: 28,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 8,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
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
  columnList: {
    marginTop: 13,
  },
  columnRow: {
    paddingVertical: 9,
    borderTopWidth: 1,
    borderTopColor: '#EFF2F6',
  },
  columnNameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  columnName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  requiredTag: {
    color: colors.blue,
    fontSize: 9,
    fontWeight: '800',
  },
  columnDescription: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 3,
  },
  optionalNote: {
    padding: 11,
    borderRadius: 11,
    backgroundColor: colors.background,
    marginTop: 4,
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
    marginTop: 13,
  },
  outlineButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '800',
  },
  selectedFile: {
    minHeight: 42,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 10,
    backgroundColor: colors.activeBackground,
    marginTop: 12,
  },
  selectedFileText: {
    color: colors.activeText,
    fontSize: 13,
    fontWeight: '700',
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
});
