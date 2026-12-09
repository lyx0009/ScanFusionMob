import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StudentFormFields from '../../../components/StudentFormFields';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

export default function SuperAdminAddStudent() {
  const [values, setValues] = useState({
    studentId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    department: '',
    yearLevel: '',
    section: '',
  });

  return (
    <StudentWorkflowShell>
      <View style={styles.body}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.title}>Add student</Text>
          <Text style={styles.subtitle}>Complete the fields below to create a record.</Text>

          <StudentFormFields
            onChange={(key, value) =>
              setValues((currentValues) => ({ ...currentValues, [key]: value }))
            }
            values={values}
          />
        </ScrollView>

        <View style={styles.footer}>
          <Pressable accessibilityRole="button" style={styles.createButton}>
            <Text style={styles.createButtonText}>Create student</Text>
          </Pressable>
        </View>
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
    paddingTop: 16,
    paddingBottom: 18,
  },
  title: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 38,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 3,
  },
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.white,
  },
  createButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  createButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
