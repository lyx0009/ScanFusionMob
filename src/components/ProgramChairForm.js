import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import axiosInstance from '../helpers/axiosInstance';
import { studentTheme as colors } from './StudentWorkflowShell';

const fallbackDepartments = [
  { code: 'CCS', name: 'College of Computer Studies' },
  { code: 'COE', name: 'College of Engineering' },
  { code: 'CBA', name: 'College of Business' },
];

function toList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  return [];
}

export default function ProgramChairForm({
  chair,
  onSave,
  onDelete,
}) {
  const [firstName, setFirstName] = useState(chair?.firstName ?? '');
  const [lastName, setLastName] = useState(chair?.lastName ?? '');
  const [email, setEmail] = useState(chair?.email ?? '');
  const [departmentCode, setDepartmentCode] = useState(chair?.departmentCode ?? '');
  const [departmentPickerOpen, setDepartmentPickerOpen] = useState(false);
  const [departments, setDepartments] = useState(fallbackDepartments);
  const [saving, setSaving] = useState(false);

  const isNew = Boolean(chair?.isNew);

  useEffect(() => {
    let active = true;

    const loadDepartments = async () => {
      try {
        const res = await axiosInstance.get('/admin/departments');
        const list = toList(res.data)
          .map((item) => ({
            id: item?.id ?? item?.department_id ?? null,
            code: item?.code ?? item?.department_code ?? '',
            name: item?.name ?? item?.department_name ?? '',
          }))
          .filter((item) => item.code || item.name);

        if (active && list.length > 0) {
          setDepartments(list);
        }
      } catch {
        // Panatilihin ang fallbackDepartments kung hindi pa ma-fetch
      }
    };

    loadDepartments();
    return () => {
      active = false;
    };
  }, []);

  const department =
    departments.find((item) => item.code === departmentCode) ||
    (chair?.departmentCode || chair?.departmentName
      ? {
          id: chair?.departmentId ?? null,
          code: chair?.departmentCode ?? departmentCode,
          name: chair?.departmentName ?? '',
        }
      : null);

  const canSave =
    !saving &&
    firstName.trim().length > 0 &&
    lastName.trim().length > 0 &&
    email.trim().length > 0 &&
    Boolean(departmentCode || department?.name);

  const save = async () => {
    if (!canSave) return;
    try {
      setSaving(true);
      await onSave({
        ...chair,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        email: email.trim(),
        departmentId: department?.id ?? chair?.departmentId ?? null,
        departmentCode: department?.code ?? departmentCode,
        departmentName: department?.name ?? chair?.departmentName ?? '',
      });
    } finally {
      setSaving(false);
    }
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
        <Text style={styles.subtitle}>Update the record and save your changes.</Text>

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>First name</Text>
          <TextInput
            onChangeText={setFirstName}
            placeholder="First name"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={firstName}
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

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>Department</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Department: ${
              department
                ? `${department.code ? `${department.code} · ` : ''}${department.name}`
                : 'Select department'
            }`}
            accessibilityState={{ expanded: departmentPickerOpen }}
            onPress={() => setDepartmentPickerOpen(!departmentPickerOpen)}
            style={styles.selectButton}
          >
            <Text
              style={[
                styles.selectValue,
                !department && styles.placeholderText,
              ]}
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
              {departments.map((item, idx) => {
                const optionKey = item.code || item.name || String(idx);
                const selected = item.code && item.code === departmentCode;
                return (
                  <Pressable
                    key={optionKey}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: Boolean(selected) }}
                    onPress={() => {
                      setDepartmentCode(item.code || item.name);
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
              })}
            </View>
          )}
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