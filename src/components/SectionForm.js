import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

const yearLevels = [1, 2, 3, 4];

export default function SectionForm({
  section,
  existingSections,
  onSave,
  onDelete,
  departments = [],
  saving = false,
}) {
  const [departmentCode, setDepartmentCode] = useState(section.departmentCode || '');
  const [yearLevel, setYearLevel] = useState(
    section.yearLevel ? String(section.yearLevel) : '',
  );
  const [sectionLettersInput, setSectionLettersInput] = useState(
    (section.sectionLetters || []).join(', '),
  );
  const [openPicker, setOpenPicker] = useState('');
  const [validationError, setValidationError] = useState('');
  const isNew = section.isNew;

  // Avoid a second submit if the user double-taps while the request is in
  // flight. The parent remounts this form on success or failure so retries
  // always start with a fresh state.
  const [submitted, setSubmitted] = useState(false);
  const department = departments.find((item) => item.code === departmentCode);
  const canSave =
    Boolean(department) && yearLevel && sectionLettersInput.trim().length > 0 && !saving && !submitted;

  const save = () => {
    if (submitted || saving) return;

    const letters = sectionLettersInput
      .split(',')
      .map((letter) => letter.trim().toUpperCase())
      .filter(Boolean);

    if (
      !letters.length ||
      letters.some((letter) => !/^[A-Z]$/.test(letter)) ||
      new Set(letters).size !== letters.length
    ) {
      setValidationError('Enter unique section letters separated by commas.');
      return;
    }

    const configurationExists = existingSections.some(
      (existingSection) =>
        existingSection.id !== section.id &&
        existingSection.departmentCode === departmentCode &&
        String(existingSection.yearLevel) === yearLevel,
    );
    if (configurationExists) {
      setValidationError(
        'A configuration already exists for this department and year level.',
      );
      return;
    }

    if (!department) {
      setValidationError('Select a department before saving.');
      return;
    }

    setSubmitted(true);
    onSave({
      ...section,
      departmentId: department.id ?? null,
      departmentCode,
      departmentName: department.name,
      yearLevel: Number(yearLevel),
      sectionLetters: letters,
    });
  };

  const changeDepartment = (code) => {
    setDepartmentCode(code);
    setOpenPicker('');
    setValidationError('');
    setSubmitted(false);
  };

  const changeYear = (year) => {
    setYearLevel(String(year));
    setOpenPicker('');
    setValidationError('');
    setSubmitted(false);
  };

  return (
    <View style={styles.body}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>SECTIONS</Text>
        <Text style={styles.title}>
          {isNew ? 'Add section' : 'Edit section'}
        </Text>
        <Text style={styles.subtitle}>
          {isNew
            ? 'Complete the fields below to create a record.'
            : 'Update the record and save your changes.'}
        </Text>

        <View style={styles.formCard}>
          <Text style={styles.fieldLabel}>Department</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Department: ${department ? `${department.code} · ${department.name}` : 'Select department'}`}
            accessibilityState={{ expanded: openPicker === 'department' }}
            onPress={() =>
              setOpenPicker(openPicker === 'department' ? '' : 'department')
            }
            style={styles.selectButton}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.selectValue,
                !department && styles.placeholderText,
              ]}
            >
              {department
                ? `${department.code} · ${department.name}`
                : 'Select department'}
            </Text>
            <Ionicons
              name={openPicker === 'department' ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.blue}
            />
          </Pressable>
          {openPicker === 'department' && (
            <View style={styles.optionList}>
              {departments.map((item) => (
                <Pressable
                  key={item.code}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: item.code === departmentCode }}
                  onPress={() => changeDepartment(item.code)}
                  style={styles.departmentOption}
                >
                  <View style={styles.optionCopy}>
                    <Text style={styles.optionCode}>{item.code}</Text>
                    <Text style={styles.optionName}>{item.name}</Text>
                  </View>
                  {item.code === departmentCode && (
                    <Ionicons name="checkmark" size={18} color={colors.blue} />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>Year level</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Year level: ${yearLevel ? `Year ${yearLevel}` : 'Select year level'}`}
            accessibilityState={{ expanded: openPicker === 'year' }}
            onPress={() => setOpenPicker(openPicker === 'year' ? '' : 'year')}
            style={styles.selectButton}
          >
            <Text
              style={[
                styles.selectValue,
                !yearLevel && styles.placeholderText,
              ]}
            >
              {yearLevel ? `Year ${yearLevel}` : 'Select year level'}
            </Text>
            <Ionicons
              name={openPicker === 'year' ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.blue}
            />
          </Pressable>
          {openPicker === 'year' && (
            <View style={styles.optionList}>
              {yearLevels.map((year) => (
                <Pressable
                  key={year}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: String(year) === yearLevel }}
                  onPress={() => changeYear(year)}
                  style={styles.yearOption}
                >
                  <Text style={styles.yearOptionText}>Year {year}</Text>
                  {String(year) === yearLevel && (
                    <Ionicons name="checkmark" size={18} color={colors.blue} />
                  )}
                </Pressable>
              ))}
            </View>
          )}

          <Text style={[styles.fieldLabel, styles.spacedLabel]}>Section letters</Text>
          <TextInput
            autoCapitalize="characters"
            onChangeText={(value) => {
              setSectionLettersInput(value);
              setValidationError('');
              setSubmitted(false);
            }}
            placeholder="Enter section letters, e.g. A, B, C"
            placeholderTextColor={colors.secondary}
            style={styles.input}
            value={sectionLettersInput}
          />
          <Text style={styles.helperText}>
            Use unique letters separated by commas. Only one configuration is
            allowed per department and year.
          </Text>
          {validationError ? (
            <Text accessibilityRole="alert" style={styles.errorText}>
              {validationError}
            </Text>
          ) : null}
        </View>

        {!isNew && (
          <View style={styles.deleteCard}>
            <Pressable
              accessibilityRole="button"
              onPress={onDelete}
              style={styles.deleteButton}
            >
              <Text style={styles.deleteButtonText}>Delete section</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave || submitted }}
          disabled={!canSave || submitted}
          onPress={save}
          style={[styles.saveButton, (!canSave || submitted) && styles.disabledButton]}
        >
          <Text style={styles.saveButtonText}>
            {saving ? 'Saving…' : isNew ? 'Create section' : 'Save changes'}
          </Text>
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
  optionList: {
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
  yearOption: {
    minHeight: 43,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EFF2F6',
  },
  yearOptionText: {
    color: colors.text,
    fontSize: 14,
  },
  input: {
    height: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    color: colors.text,
    fontSize: 15,
  },
  helperText: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
  },
  errorText: {
    color: '#B91F35',
    fontSize: 12,
    lineHeight: 18,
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