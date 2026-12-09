import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StudentFormFields from './StudentFormFields';
import { studentTheme as colors } from './StudentWorkflowShell';

function getInitialValues(student) {
  const [firstName = '', ...lastNameParts] = student.name.split(' ');

  return {
    studentId: student.id,
    firstName: student.firstName || firstName,
    middleName: student.middleName || '',
    lastName: student.lastName || lastNameParts.join(' '),
    email: student.email,
    department: student.department,
    yearLevel: student.yearLevel,
    section: student.section,
  };
}

export default function StudentEditForm({ student, onSave }) {
  const [values, setValues] = useState(() => getInitialValues(student));

  const updateValue = (key, value) => {
    setValues((currentValues) => ({ ...currentValues, [key]: value }));
  };

  const saveChanges = () => {
    const name = [values.firstName, values.lastName].filter(Boolean).join(' ');

    onSave({
      ...student,
      id: values.studentId,
      firstName: values.firstName,
      middleName: values.middleName,
      lastName: values.lastName,
      name,
      email: values.email,
      department: values.department,
      yearLevel: values.yearLevel,
      section: values.section,
    });
  };

  return (
    <View style={styles.body}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>STUDENTS</Text>
        <Text style={styles.title}>Edit student</Text>
        <Text style={styles.subtitle}>Update the record and save your changes.</Text>
        <StudentFormFields
          large
          onChange={updateValue}
          values={values}
          verboseDepartment
        />
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={saveChanges}
          style={styles.saveButton}
        >
          <Text style={styles.saveButtonText}>Save changes</Text>
        </Pressable>
      </View>
    </View>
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
    paddingBottom: 18,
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
  footer: {
    paddingHorizontal: 18,
    paddingTop: 10,
    paddingBottom: 8,
    backgroundColor: colors.white,
  },
  saveButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
