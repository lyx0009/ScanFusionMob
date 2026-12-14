import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StudentFormFields, { toSectionCode } from './StudentFormFields';
import { studentTheme as colors } from './StudentWorkflowShell';
import axiosInstance from '../helpers/axiosInstance';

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
    section: toSectionCode(student.section),
  };
}

const yearLevelToBackend = {
  'Year 1': '1st Year',
  'Year 2': '2nd Year',
  'Year 3': '3rd Year',
  'Year 4': '4th Year',
  '1st Year': '1st Year',
  '2nd Year': '2nd Year',
  '3rd Year': '3rd Year',
  '4th Year': '4th Year',
};

export default function StudentEditForm({
  student,
  onSave,
  departmentOptions = [],
}) {
  const [values, setValues] = useState(() => getInitialValues(student));
  const [sectionCodes, setSectionCodes] = useState(null);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const res = await axiosInstance.get('/admin/department-sections');
        if (!active) return;
        const configs = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.data)
            ? res.data.data
            : [];
        const backendYear = yearLevelToBackend[values.yearLevel] ?? values.yearLevel;
        const match = configs.find(
          (config) =>
            String(config?.department?.department_code ?? config?.department_code ?? '')
              .trim()
              .toUpperCase() === String(values.department ?? '').trim().toUpperCase() &&
            String(config?.year_level ?? '').toUpperCase() ===
            String(backendYear ?? '').toUpperCase(),
        );
        const codes = String(match?.sections ?? '')
          .split(',')
          .map((code) => code.trim().toUpperCase())
          .filter(Boolean);
        setSectionCodes(codes);
      } catch {
        if (active) setSectionCodes([]);
      }
    })();

    return () => {
      active = false;
    };
  }, [values.department, values.yearLevel]);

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

  const configuredSections = Array.isArray(sectionCodes) && sectionCodes.length
    ? sectionCodes
    : values.section
      ? [toSectionCode(values.section)]
      : [];

  const sectionHint = Array.isArray(sectionCodes) && !sectionCodes.length
    ? 'No sections are configured for this department and year level yet.'
    : undefined;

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
          departmentOptions={departmentOptions}
          onChange={updateValue}
          sectionCodes={configuredSections}
          sectionHint={sectionHint}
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
