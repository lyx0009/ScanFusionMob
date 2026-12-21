import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

const yearLevels = ['Year 1', 'Year 2', 'Year 3', 'Year 4'];
const sections = ['Section A', 'Section B', 'Section C'];

export function getDepartmentCode(dept) {
  return String(
    dept?.department_code ?? dept?.code ?? dept?.dept_code ?? dept?.value ?? '',
  )
    .trim()
    .toUpperCase();
}

export function getDepartmentName(dept) {
  return String(
    dept?.department_name ??
      dept?.name ??
      dept?.dept_name ??
      dept?.label ??
      dept?.code ??
      '',
  ).trim();
}

// Accepts raw API rows (department_code/department_name) OR already-built
// { value, label } options, so it is safe to call on either shape.
export function toDepartmentOptions(deptList) {
  return (Array.isArray(deptList) ? deptList : [])
    .map((dept) => {
      const value = getDepartmentCode(dept);
      const label = getDepartmentName(dept) || value;
      return { value, label };
    })
    .filter((item) => item.value);
}

export function toSectionOptions(sections) {
  return String(sections || '')
    .split(',')
    .map((code) => code.trim().toUpperCase())
    .filter(Boolean);
}

/** Parse any year-level shape ("1st Year", "Year 1", "1", 1) into 1-4, or null. */
export function parseYearLevel(value) {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') {
    return value >= 1 && value <= 4 ? Math.trunc(value) : null;
  }
  const text = String(value).trim().toLowerCase();
  const wordMap = { first: 1, second: 2, third: 3, fourth: 4 };
  const word = text.replace(/ year$/, '');
  if (wordMap[word]) return wordMap[word];
  const match = text.match(/([1-4])/);
  return match ? Number(match[1]) : null;
}

/** Match a stored year_level string (e.g. "1st Year") regardless of its format. */
export function yearLevelsMatch(stored, value) {
  const storedNumber = parseYearLevel(stored);
  const valueNumber = parseYearLevel(value);
  if (storedNumber && valueNumber) return storedNumber === valueNumber;
  return String(stored ?? '').trim().toUpperCase() === String(value ?? '').trim().toUpperCase();
}

export function toSectionCode(sectionValue) {
  return String(sectionValue || '')
    .replace(/^Section\s+/i, '')
    .trim()
    .toUpperCase();
}

function FormField({ label, children, large }) {
  return (
    <View style={styles.formField}>
      <Text style={[styles.fieldLabel, large && styles.largeFieldLabel]}>{label}</Text>
      {children}
    </View>
  );
}

function TextField({ placeholder, value, onChangeText, keyboardType, autoCapitalize, large }) {
  return (
    <TextInput
      autoCapitalize={autoCapitalize || 'words'}
      keyboardType={keyboardType || 'default'}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={colors.secondary}
      style={[styles.textInput, large && styles.largeTextInput]}
      value={value}
    />
  );
}

function SelectField({
  label,
  placeholder,
  value,
  displayValue,
  options,
  disabled,
  onSelect,
  large,
  emptyLabel,
}) {
  const [open, setOpen] = useState(false);

  return (
    <View style={[styles.formField, open && styles.openField]}>
      <Text style={[styles.fieldLabel, large && styles.largeFieldLabel]}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={displayValue || value || placeholder}
        accessibilityState={{ disabled, expanded: open }}
        disabled={disabled}
        onPress={() => setOpen(!open)}
        style={[styles.selectButton, large && styles.largeSelectButton]}
      >
        <Text
          style={[
            styles.selectText,
            large && styles.largeSelectText,
            !value && styles.placeholderText,
          ]}
        >
          {displayValue || value || placeholder}
        </Text>
        <Ionicons name="chevron-down" size={17} color={colors.blue} />
      </Pressable>
      {open && (
        <View style={[styles.selectOptions, large && styles.largeSelectOptions]}>
          {options.length ? (
            <ScrollView
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              style={styles.optionsScroll}
            >
              {options.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  onPress={() => {
                    onSelect(option.value);
                    setOpen(false);
                  }}
                  style={[styles.option, option.value === value && styles.optionSelected]}
                >
                  <Text
                    style={[
                      styles.selectText,
                      large && styles.largeSelectText,
                      option.value === value && styles.optionSelectedText,
                    ]}
                  >
                    {option.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.emptyOptionsText}>
              {emptyLabel || 'No options available yet.'}
            </Text>
          )}
        </View>
      )}
    </View>
  );
}

export default function StudentFormFields({
  values,
  onChange,
  large = false,
  verboseDepartment = false,
  departmentOptions: departmentSource,
  sectionCodes: sectionSource,
  sectionHint,
}) {
  const departments = useMemo(
    () => toDepartmentOptions(departmentSource),
    [departmentSource],
  );
  const department = departments.find((item) => item.value === values.department);
  const yearOptions = yearLevels.map((value) => ({ value, label: value }));
  const rawSections = Array.isArray(sectionSource)
    ? sectionSource
    : sections.map((value) => value.replace('Section ', ''));
  // Keep the selected value at the top of the list even if it is not in the
  // configured set, otherwise the picker opens with nothing highlighted.
  const knownSections = rawSections.map((code) => toSectionCode(code));
  const sectionChoices =
    values.section && !knownSections.includes(toSectionCode(values.section))
      ? [...rawSections, toSectionCode(values.section)]
      : rawSections;
  const sectionOptions = sectionChoices.map((code) => ({
    value: toSectionCode(code),
    label: large ? toSectionCode(code) : `Section ${toSectionCode(code)}`,
  }));
  const selectedSection = toSectionCode(values.section);
  const sectionDisplayValue = selectedSection
    ? large
      ? selectedSection
      : `Section ${selectedSection}`
    : values.section;
  const resolvedDepartmentOptions = departments.map((item) => ({
    value: item.value,
    label: item.label && item.label !== item.value ? `${item.value} · ${item.label}` : item.value,
  }));

  return (
    <View style={[styles.formCard, large && styles.largeFormCard]}>
      <FormField label="Student ID" large={large}>
        <TextField
          autoCapitalize="characters"
          large={large}
          onChangeText={(value) => onChange('studentId', value)}
          placeholder="Enter student ID"
          value={values.studentId}
        />
      </FormField>

      <View style={styles.nameRow}>
        <View style={styles.nameField}>
          <FormField label="First name" large={large}>
            <TextField
              large={large}
              onChangeText={(value) => onChange('firstName', value)}
              placeholder="Enter first name"
              value={values.firstName}
            />
          </FormField>
        </View>
        <View style={styles.nameField}>
          <FormField label="Middle name (optional)" large={large}>
            <TextField
              large={large}
              onChangeText={(value) => onChange('middleName', value)}
              placeholder="Enter middle name"
              value={values.middleName}
            />
          </FormField>
        </View>
      </View>

      <FormField label="Last name" large={large}>
        <TextField
          large={large}
          onChangeText={(value) => onChange('lastName', value)}
          placeholder="Enter last name"
          value={values.lastName}
        />
      </FormField>

      <FormField label="Email" large={large}>
        <TextField
          autoCapitalize="none"
          keyboardType="email-address"
          large={large}
          onChangeText={(value) => onChange('email', value)}
          placeholder="Enter school email"
          value={values.email}
        />
      </FormField>

      <SelectField
        displayValue={
          verboseDepartment && department
            ? `${department.value} · ${department.label}`
            : values.department
        }
        label="Department"
        large={large}
        emptyLabel="Departments are still loading…"
        options={resolvedDepartmentOptions}
        placeholder="Select department"
        value={values.department}
        onSelect={(value) => {
          onChange('department', value);
          onChange('yearLevel', '');
          onChange('section', '');
        }}
      />
      <SelectField
        label="Year level"
        large={large}
        options={yearOptions}
        placeholder="Select year level"
        value={values.yearLevel}
        onSelect={(value) => {
          onChange('yearLevel', value);
          onChange('section', '');
        }}
      />
      <SelectField
        displayValue={sectionDisplayValue}
        label="Section"
        large={large}
        emptyLabel="No sections configured for this department and year level."
        options={sectionOptions}
        placeholder="Select section"
        value={values.section}
        onSelect={(value) => onChange('section', value)}
      />
      <Text style={[styles.helperText, large && styles.largeHelperText]}>
        {sectionHint ||
          'Options follow the selected department and year level.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  formCard: {
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
    marginTop: 14,
  },
  largeFormCard: {
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderRadius: 17,
    marginTop: 16,
  },
  formField: {
    marginBottom: 11,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  largeFieldLabel: {
    fontSize: 13,
  },
  textInput: {
    height: 42,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    fontSize: 13,
  },
  largeTextInput: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 11,
    fontSize: 16,
  },
  nameRow: {
    flexDirection: 'row',
    gap: 8,
  },
  nameField: {
    flex: 1,
  },
  selectButton: {
    height: 42,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  largeSelectButton: {
    height: 44,
    paddingHorizontal: 12,
    borderRadius: 11,
  },
  largeSelectOptions: {
    top: 72,
  },
  selectText: {
    color: colors.text,
    fontSize: 13,
  },
  largeSelectText: {
    fontSize: 16,
  },
  placeholderText: {
    color: colors.secondary,
  },
  selectOptions: {
    position: 'absolute',
    top: 66,
    left: 0,
    right: 0,
    zIndex: 10,
    elevation: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  optionsScroll: {
    maxHeight: 220,
  },
  emptyOptionsText: {
    color: colors.secondary,
    fontSize: 12,
    paddingHorizontal: 11,
    paddingVertical: 12,
  },
  option: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  optionSelected: {
    backgroundColor: colors.lightBlue,
  },
  optionSelectedText: {
    color: colors.blue,
    fontWeight: '700',
  },
  openField: {
    zIndex: 11,
    elevation: 11,
  },
  helperText: {
    color: colors.secondary,
    fontSize: 11,
    marginTop: -4,
  },
  largeHelperText: {
    fontSize: 12,
  },
});