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

export default function ProgramChairForm({
  chair,
  departments = [],
  onSave,
  onDelete,
  saving = false,
}) {
  const [firstName, setFirstName] = useState(chair?.firstName ?? '');
  const [middleName, setMiddleName] = useState(chair?.middleName ?? '');
  const [lastName, setLastName] = useState(chair?.lastName ?? '');
  const [email, setEmail] = useState(chair?.email ?? '');
  const [phone, setPhone] = useState(chair?.phone ?? '');
  const [departmentId, setDepartmentId] = useState(chair?.departmentId ?? null);
  const [departmentPickerOpen, setDepartmentPickerOpen] = useState(false);

  const isNew = Boolean(chair?.isNew);
  const department = departments.find((item) => item.id === departmentId) || null;

  const canSave =
    !saving &&
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    email.trim().length > 0 &&
    Boolean(departmentId);

  const save = () => {
    if (!canSave) return;
    onSave({
      ...chair,
      firstName: firstName.trim(),
      middleName: middleName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      departmentId,
    });
  };

  return (
    <View style={styles.body}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>PROGRAM CHAIRS</Text>
        <Text style={styles.title}>
          {isNew ? 'Add Program Chair' : 'Edit Program Chair'}
        </Text>
        <Text style={styles.subtitle}>
          Update the record and save your changes.
        </Text>

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>First name</Text>
          <TextInput
            onChangeText={setFirstName}
            placeholder="First name"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={firstName}
          />

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>
            Middle name (optional)
          </Text>
          <TextInput
            onChangeText={setMiddleName}
            placeholder="Middle name"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={middleName}
          />

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>Last name</Text>
          <TextInput
            onChangeText={setLastName}
            placeholder="Last name"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={lastName}
          />

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>Email</Text>
          <TextInput
            autoCapitalize="none"
            keyboardType="email-address"
            onChangeText={setEmail}
            placeholder="name@scanfusion.edu"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={email}
          />

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>
            Phone (optional)
          </Text>
          <TextInput
            keyboardType="phone-pad"
            onChangeText={setPhone}
            placeholder="Phone number"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={phone}
          />

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>Department</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Department: ${department
                ? `${department.code ? `${department.code} · ` : ''}${department.name}`
                : 'Select department'
              }`}
            accessibilityState={{ expanded: departmentPickerOpen }}
            onPress={() => setDepartmentPickerOpen(!departmentPickerOpen)}
            style={styles.selectButton}
          >
            <Text
              style={[styles.selectValue, !department && styles.placeholderText]}
            >
              {department
                ? `${department.code ? `${department.code} · ` : ''}${department.name}`
                : 'Select department'}
            </Text>
            <Ionicons
              name={departmentPickerOpen ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.blue}
            />
          </Pressable>

          {departmentPickerOpen && (
            <View style={styles.departmentOptions}>
              {departments.length === 0 ? (
                <Text style={styles.emptyOptions}>No departments available.</Text>
              ) : (
                departments.map((item) => {
                  const selected = item.id === departmentId;
                  return (
                    <Pressable
                      key={item.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      onPress={() => {
                        setDepartmentId(item.id);
                        setDepartmentPickerOpen(false);
                      }}
                      style={styles.departmentOption}
                    >
                      <View style={styles.optionCopy}>
                        <Text style={styles.optionCode}>{item.code}</Text>
                        <Text style={styles.optionName}>{item.name}</Text>
                      </View>
                      {selected && (
                        <Ionicons name="checkmark" size={18} color={colors.blue} />
                      )}
                    </Pressable>
                  );
                })
              )}
            </View>
          )}
          <Text style={styles.helperText}>
            Each department should have one program chair.
          </Text>
        </View>

        {!isNew && (
          <View style={styles.deleteCard}>
            <Pressable
              accessibilityRole="button"
              onPress={onDelete}
              style={styles.deleteButton}
            >
              <Text style={styles.deleteButtonText}>Delete Program Chair</Text>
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
              {isNew ? 'Create Program Chair' : 'Save changes'}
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
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 7,
  },
  spacedLabel: {
    marginTop: 17,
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
  selectButton: {
    minHeight: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
  },
  selectValue: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
    marginRight: 8,
  },
  placeholderText: {
    color: colors.secondary,
  },
  departmentOptions: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
    marginTop: 6,
  },
  departmentOption: {
    minHeight: 50,
    paddingHorizontal: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EFF2F6',
  },
  optionCopy: {
    flex: 1,
    paddingVertical: 7,
  },
  optionCode: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '800',
  },
  optionName: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  emptyOptions: {
    color: colors.secondary,
    fontSize: 13,
    paddingHorizontal: 11,
    paddingVertical: 12,
  },
  helperText: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 7,
  },
  deleteCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  deleteButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  deleteButtonText: {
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
