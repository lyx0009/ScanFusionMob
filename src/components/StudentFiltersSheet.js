import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useState } from 'react';
import { studentTheme as colors } from './StudentWorkflowShell';

const yearLevelOptions = ['All year levels', 'Year 1', 'Year 2', 'Year 3', 'Year 4'];
const sectionOptions = ['All sections', 'Section A', 'Section B', 'Section C', 'Section D'];

function buildFilterFields(departments) {
  const codes = (Array.isArray(departments) ? departments : [])
    .map((dept) =>
      String(dept?.department_code ?? dept?.code ?? '').trim().toUpperCase(),
    )
    .filter(Boolean);

  return [
    {
      key: 'department',
      label: 'Department',
      options: ['All departments', ...new Set(codes)],
    },
    { key: 'yearLevel', label: 'Year level', options: yearLevelOptions },
    { key: 'section', label: 'Section', options: sectionOptions },
  ];
}

function SelectField({ field, value, open, onToggle, onSelect }) {
  return (
    <View style={[styles.field, open && styles.openField]}>
      <Text style={styles.fieldLabel}>{field.label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${field.label}: ${value}`}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={styles.selectButton}
      >
        <Text style={styles.selectValue}>{value}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={17}
          color={colors.blue}
        />
      </Pressable>
      {open && (
        <View style={styles.optionsMenu}>
          {field.options.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => onSelect(option)}
              style={styles.option}
            >
              <Text style={styles.optionText}>{option}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export default function StudentFiltersSheet({
  filters,
  onChange,
  onReset,
  onApply,
  onCancel,
  departments = [],
}) {
  const [openField, setOpenField] = useState(null);
  const filterFields = buildFilterFields(departments);

  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close filters"
        onPress={onCancel}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.sheet}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          onPress={onCancel}
          style={styles.handleButton}
        >
          <View style={styles.handle} />
        </Pressable>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>REFINE RESULTS</Text>
          <Text style={styles.title}>Filters</Text>
          <Text style={styles.description}>
            Narrow the list by department, year level, section, or status.
          </Text>

          {filterFields.map((field) => (
            <SelectField
              key={field.key}
              field={field}
              value={filters[field.key]}
              open={openField === field.key}
              onToggle={() => setOpenField(openField === field.key ? null : field.key)}
              onSelect={(value) => {
                onChange(field.key, value);
                setOpenField(null);
              }}
            />
          ))}

          <View style={styles.statusGroup}>
            <Text style={styles.fieldLabel}>Status</Text>
            <View style={styles.statusOptions}>
              {['All', 'Active', 'Inactive'].map((status) => {
                const active = filters.status === status;
                return (
                  <Pressable
                    key={status}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => onChange('status', status)}
                    style={[styles.statusChip, active && styles.statusChipActive]}
                  >
                    <Text style={[styles.statusText, active && styles.statusTextActive]}>
                      {status}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>

        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={onReset} style={styles.resetButton}>
            <Text style={styles.resetText}>Reset</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onApply} style={styles.applyButton}>
            <Text style={styles.applyText}>Apply filters</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(24, 49, 80, 0.18)',
    zIndex: 5,
  },
  sheet: {
    maxHeight: '90%',
    minHeight: 495,
    paddingTop: 16,
    paddingBottom: 14,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    backgroundColor: colors.white,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9AAEC6',
  },
  handleButton: {
    width: 52,
    height: 24,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  scroll: {
    flexShrink: 1,
  },
  content: {
    paddingHorizontal: 18,
    paddingBottom: 10,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    marginTop: 5,
  },
  description: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 3,
    marginBottom: 8,
  },
  field: {
    marginTop: 8,
    zIndex: 1,
  },
  openField: {
    zIndex: 10,
    elevation: 10,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  selectButton: {
    height: 43,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  selectValue: {
    color: colors.text,
    fontSize: 13,
  },
  optionsMenu: {
    position: 'absolute',
    top: 67,
    left: 0,
    right: 0,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.white,
    elevation: 8,
  },
  option: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  optionText: {
    color: colors.text,
    fontSize: 13,
  },
  statusGroup: {
    marginTop: 14,
  },
  statusOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  statusChip: {
    minHeight: 42,
    minWidth: 58,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  statusChipActive: {
    backgroundColor: colors.lightBlue,
  },
  statusText: {
    color: colors.secondary,
    fontSize: 13,
    fontWeight: '700',
  },
  statusTextActive: {
    color: colors.blue,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  resetButton: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  resetText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
  applyButton: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  applyText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
