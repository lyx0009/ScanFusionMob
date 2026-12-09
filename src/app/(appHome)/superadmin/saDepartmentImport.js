import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

export default function SuperAdminDepartmentImport() {
  const [templateVisible, setTemplateVisible] = useState(false);

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>IMPORT WORKFLOW / 01</Text>
          <Text style={styles.title}>Import Departments</Text>
          <Text style={styles.subtitle}>Upload a CSV to add departments to ScanFusion.</Text>

          <View style={styles.requiredCard}>
            <View style={styles.fileIcon}>
              <Ionicons name="document-text-outline" size={25} color={colors.blue} />
            </View>
            <Text style={styles.cardTitle}>Required columns</Text>
            <Text style={styles.columns}>department_code · department_name</Text>
            <Text style={styles.cardDescription}>
              Codes must be unique. Use an existing department code only to identify linked
              records in other imports.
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
            <Pressable accessibilityRole="button" style={styles.browseButton}>
              <Text style={styles.browseButtonText}>Browse files</Text>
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
    paddingTop: 27,
    paddingBottom: 24,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 39,
    fontWeight: '800',
    marginTop: 11,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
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
});
