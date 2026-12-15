import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

function createInitialValues(instructor) {
  return {
    firstName: instructor.firstName || '',
    middleName: instructor.middleName || '',
    lastName: instructor.lastName || '',
    email: instructor.email || '',
    phone: instructor.phone || '',
    departmentIds: Array.isArray(instructor.departmentIds)
      ? [...instructor.departmentIds]
      : [],
  };
}

function FormField({ label, children }) {
  return (
    <View style={styles.formField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      {children}
    </View>
  );
}

function InstructorTextInput({
  value,
  onChangeText,
  placeholder,
  autoCapitalize = 'words',
  keyboardType = 'default',
}) {
  return (
    <TextInput
      autoCapitalize={autoCapitalize}
      keyboardType={keyboardType}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.secondary}
      style={styles.input}
      value={value}
    />
  );
}

export default function InstructorForm({
  instructor,
  mode,
  onSave,
  onDeactivate,
  onReactivate,
  onDelete,
  departments = [],
  saving = false,
}) {
  const [values, setValues] = useState(() => createInitialValues(instructor));
  const [assignmentsOpen, setAssignmentsOpen] = useState(false);
  const isEdit = mode === 'edit';
  const isActive = instructor.status === 'Active';
  const canSave =
    values.firstName.trim() &&
    values.lastName.trim() &&
    values.email.trim() &&
    values.departmentIds.length > 0 &&
    !saving;

  const selectedCodes = departments
    .filter((department) => values.departmentIds.includes(department.id))
    .map((department) => department.code);

  const updateValue = (key, value) => {
    setValues((currentValues) => ({ ...currentValues, [key]: value }));
  };

  const toggleDepartment = (departmentId) => {
    setValues((currentValues) => ({
      ...currentValues,
      departmentIds: currentValues.departmentIds.includes(departmentId)
        ? currentValues.departmentIds.filter((id) => id !== departmentId)
        : [...currentValues.departmentIds, departmentId],
    }));
  };

  const save = () => {
    const name = [values.firstName, values.lastName].filter(Boolean).join(' ');
    onSave({
      ...instructor,
      ...values,
      name,
      status: instructor.status || 'Active',
      subjects: instructor.subjects || 0,
    });
  };

  return (
    <View style={styles.body}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>INSTRUCTORS</Text>
        <Text style={styles.title}>{isEdit ? 'Edit instructor' : 'Add instructor'}</Text>
        <Text style={styles.subtitle}>Update the record and save your changes.</Text>

        <View style={styles.formCard}>
          <View style={styles.nameRow}>
            <View style={styles.nameField}>
              <FormField label="First name">
                <InstructorTextInput
                  onChangeText={(value) => updateValue('firstName', value)}
                  placeholder="First name"
                  value={values.firstName}
                />
              </FormField>
            </View>
            <View style={styles.nameField}>
              <FormField label="Middle name (optional)">
                <InstructorTextInput
                  onChangeText={(value) => updateValue('middleName', value)}
                  placeholder="Middle name"
                  value={values.middleName}
                />
              </FormField>
            </View>
          </View>

          <FormField label="Last name">
            <InstructorTextInput
              onChangeText={(value) => updateValue('lastName', value)}
              placeholder="Last name"
              value={values.lastName}
            />
          </FormField>

          <FormField label="Email">
            <InstructorTextInput
              autoCapitalize="none"
              keyboardType="email-address"
              onChangeText={(value) => updateValue('email', value)}
              placeholder="name@scanfusion.edu"
              value={values.email}
            />
          </FormField>

          <FormField label="Phone">
            <InstructorTextInput
              keyboardType="phone-pad"
              onChangeText={(value) => updateValue('phone', value)}
              placeholder="Phone number"
              value={values.phone}
            />
          </FormField>

          <View style={styles.formField}>
            <Text style={styles.fieldLabel}>Department assignments</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Department assignments: ${selectedCodes.join(', ') || 'none selected'}`}
              accessibilityState={{ expanded: assignmentsOpen }}
              onPress={() => setAssignmentsOpen(!assignmentsOpen)}
              style={styles.assignmentButton}
            >
              <Text
                style={[
                  styles.assignmentValue,
                  selectedCodes.length === 0 && styles.placeholderText,
                ]}
              >
                {selectedCodes.join(', ') || 'Select departments'}
              </Text>
              <Ionicons
                name={assignmentsOpen ? 'chevron-up' : 'chevron-down'}
                size={17}
                color={colors.blue}
              />
            </Pressable>
            {assignmentsOpen && (
              <View style={styles.assignmentOptions}>
                {departments.length === 0 ? (
                  <Text style={styles.emptyOptions}>No departments available.</Text>
                ) : (
                  departments.map((department) => {
                    const selected = values.departmentIds.includes(department.id);
                    return (
                      <Pressable
                        key={department.id}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: selected }}
                        onPress={() => toggleDepartment(department.id)}
                        style={styles.assignmentOption}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            selected && styles.checkboxSelected,
                          ]}
                        >
                          {selected && (
                            <Ionicons name="checkmark" size={15} color={colors.blue} />
                          )}
                        </View>
                        <Text style={styles.optionText}>
                          {department.code} · {department.name}
                        </Text>
                      </Pressable>
                    );
                  })
                )}
              </View>
            )}
            <Text style={styles.helperText}>Select one or more departments.</Text>
          </View>
        </View>

        {isEdit && (
          <View style={styles.secondaryActions}>
            <Pressable
              accessibilityRole="button"
              onPress={isActive ? onDeactivate : onReactivate}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>
                {isActive ? 'Deactivate instructor' : 'Reactivate instructor'}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onDelete}
              style={styles.secondaryButton}
            >
              <Text style={styles.secondaryButtonText}>Delete instructor</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave }}
          disabled={!canSave}
          onPress={save}
          style={[styles.saveButton, !canSave && styles.disabledButton]}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.saveButtonText}>
              {isEdit ? 'Save changes' : 'Create instructor'}
            </Text>
          )}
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
  formCard: {
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  formField: {
    marginBottom: 13,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    color: colors.text,
    fontSize: 15,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 9,
  },
  nameField: {
    flex: 1,
  },
  assignmentButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
  },
  assignmentValue: {
    color: colors.text,
    fontSize: 15,
  },
  placeholderText: {
    color: colors.secondary,
  },
  assignmentOptions: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
    marginTop: 6,
  },
  assignmentOption: {
    minHeight: 42,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  checkbox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 5,
  },
  checkboxSelected: {
    borderColor: colors.blue,
    backgroundColor: colors.lightBlue,
  },
  optionText: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
  },
  emptyOptions: {
    color: colors.secondary,
    fontSize: 13,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  helperText: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 7,
  },
  secondaryActions: {
    gap: 8,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 14,
  },
  secondaryButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  secondaryButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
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
  disabledButton: {
    opacity: 0.55,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
