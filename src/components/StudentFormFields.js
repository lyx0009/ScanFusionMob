import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

const departments = [
  { value: 'CCS', label: 'College of Computer Studies' },
  { value: 'COE', label: 'College of Engineering' },
  { value: 'CBA', label: 'College of Business Administration' },
];
const yearLevels = ['Year 1', 'Year 2', 'Year 3', 'Year 4'];
const sections = ['Section A', 'Section B', 'Section C'];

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
          {options.map((option) => (
            <Pressable
              key={option.value}
              accessibilityRole="button"
              onPress={() => {
                onSelect(option.value);
                setOpen(false);
              }}
              style={styles.option}
            >
              <Text style={[styles.selectText, large && styles.largeSelectText]}>
                {option.label}
              </Text>
            </Pressable>
          ))}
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
}) {
  const department = departments.find((item) => item.value === values.department);
  const yearOptions = yearLevels.map((value) => ({ value, label: value }));
  const sectionOptions = sections.map((value) => ({
    value,
    label: large ? value.replace('Section ', '') : value,
  }));
  const departmentOptions = departments.map((item) => ({
    value: item.value,
    label: verboseDepartment ? `${item.value} · ${item.label}` : item.value,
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
        options={departmentOptions}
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
        disabled={!values.department || !values.yearLevel}
        displayValue={
          large && values.section ? values.section.replace('Section ', '') : values.section
        }
        label="Section"
        large={large}
        options={sectionOptions}
        placeholder="Select section"
        value={values.section}
        onSelect={(value) => onChange('section', value)}
      />
      <Text style={[styles.helperText, large && styles.largeHelperText]}>
        Options follow the selected department and year level.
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
  option: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 11,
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
