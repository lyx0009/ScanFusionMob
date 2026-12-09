import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

export default function SuperAdminStudentImport() {
  const [templateVisible, setTemplateVisible] = useState(false);

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>IMPORT WORKFLOW  /  01</Text>
          <Text style={styles.title}>Import Students</Text>
          <Text style={styles.subtitle}>Upload a CSV to add students to ScanFusion.</Text>

          <View style={styles.requiredCard}>
            <View style={styles.fileIcon}>
              <Ionicons name="document-text-outline" size={23} color={colors.blue} />
            </View>
            <Text style={styles.cardTitle}>Required columns</Text>
            <Text style={styles.columns}>
              student_id  ·  first_name  ·  last_name  ·  email  ·  department_code  ·
              {'\n'}year_level  ·  section
            </Text>
            <Text style={styles.cardDescription}>
              Middle name is optional. The section must be valid for the department and year
              level.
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
            <Text style={styles.cardDescription}>Select a .csv file from your device.</Text>
            <Pressable accessibilityRole="button" style={styles.browseButton}>
              <Text style={styles.browseText}>Browse files</Text>
            </Pressable>
          </View>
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
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 29,
    lineHeight: 36,
    fontWeight: '800',
    marginTop: 7,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  requiredCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.white,
    marginTop: 15,
  },
  fileIcon: {
    width: 42,
    height: 42,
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
    borderRadius: 16,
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
});
