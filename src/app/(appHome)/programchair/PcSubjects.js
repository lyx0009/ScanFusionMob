import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  SEMESTERS,
  YEAR_LEVELS,
  createPcSubjectAPI,
  deletePcSubjectAPI,
  getApiErrorMessage,
  getAllPcSubjectsAPI,
  getPcInstructorsAPI,
  getPcSectionsAPI,
  updatePcSubjectAPI,
} from '../../../api/ProgramChair/programchair_api';

const colors = {
  background: '#F1F4F9',
  text: '#172A45',
  secondary: '#68778C',
  blue: '#2D63D8',
  border: '#E1E7EF',
  white: '#FFFFFF',
  activeBackground: '#DDF5E9',
  activeText: '#167552',
  errorBackground: '#FFF0F1',
  errorText: '#B4233A',
};

const initialFilters = {
  assignment: 'All subjects',
  sortBy: 'Course code · A to Z',
};

const filterFields = [
  {
    key: 'assignment',
    label: 'Assignment',
    options: ['All subjects', 'Assigned', 'Unassigned'],
  },
  {
    key: 'sortBy',
    label: 'Sort by',
    options: ['Course code · A to Z', 'Course code · Z to A', 'Title · A to Z'],
  },
];

const navigationItems = [
  { label: 'Home', icon: 'home-outline', route: '/programchair/ProgramChairDashboard' },
  { label: 'Students', icon: 'people-outline', route: '/programchair/PcStudents' },
  { label: 'Subjects', icon: 'book-outline', route: '/programchair/PcSubjects', active: true },
  { label: 'Archive', icon: 'archive-outline', route: '/programchair/PcArchive' },
];

const emptyForm = {
  code: '',
  title: '',
  units: '',
  yearLevel: '',
  section: '',
  semester: '',
  schoolYear: '',
  instructorId: null,
  description: '',
};

function SubjectCard({ subject, onOpen }) {
  const unassigned = !subject.instructorId;
  return (
    <View style={styles.subjectCard}>
      <View style={styles.subjectCopy}>
        <Text style={styles.subjectCode}>
          {subject.code} · {subject.units} units
        </Text>
        <Text style={styles.subjectTitle} numberOfLines={1}>
          {subject.title}
        </Text>
        <Text style={styles.subjectInstructor} numberOfLines={1}>
          {subject.instructor}
        </Text>
        <View style={styles.subjectFooter}>
          <Text style={styles.subjectMeta}>
            {subject.yearLevel}
            {subject.section ? ` · Sec ${subject.section}` : ''} · {subject.semester}
          </Text>
          <Text style={styles.subjectStudents}>
            {unassigned ? 'Unassigned' : subject.schoolYear}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View details for ${subject.title}`}
        onPress={onOpen}
        style={styles.subjectOpenButton}
      >
        <Ionicons name="chevron-forward" size={18} color={colors.secondary} />
      </Pressable>
    </View>
  );
}

function NavigationItem({ item }) {
  const active = Boolean(item.active);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      disabled={active}
      onPress={() => router.replace(item.route)}
      style={styles.navigationItem}
    >
      <View style={[styles.navigationIconWrap, active && styles.activeNavigationIconWrap]}>
        <Ionicons
          name={item.icon}
          size={18}
          color={active ? colors.blue : colors.secondary}
        />
      </View>
      <Text style={[styles.navigationLabel, active && styles.activeNavigationLabel]}>
        {item.label}
      </Text>
    </Pressable>
  );
}

function FilterField({ field, value, open, onToggle, onSelect }) {
  return (
    <View style={[styles.filterField, open && styles.openFilterField]}>
      <Text style={styles.filterLabel}>{field.label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${field.label}: ${value}`}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={styles.filterSelect}
      >
        <Text style={styles.filterValue}>{value}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={17}
          color={colors.secondary}
        />
      </Pressable>
      {open && (
        <View style={styles.filterOptions}>
          {field.options.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              onPress={() => onSelect(option)}
              style={styles.filterOption}
            >
              <Text style={styles.filterOptionText}>{option}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function FilterSheet({ filters, activeCount, onChange, onReset, onApply, onClose }) {
  const [openField, setOpenField] = useState(null);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.filterOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.filterSheet}>
          <View style={styles.sheetHandle} />
          <Text style={styles.filterTitle}>Filter subjects</Text>
          <Text style={styles.filterDescription}>Narrow the list within your department.</Text>
          <View style={styles.filterFields}>
            {filterFields.map((field) => (
              <FilterField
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
          </View>
          <View style={styles.filterActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setOpenField(null);
                onReset();
              }}
              style={styles.resetButton}
            >
              <Text style={styles.resetButtonText}>Reset</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={onApply} style={styles.showSubjectsButton}>
              <Text style={styles.showSubjectsButtonText}>Show {activeCount} subjects</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function TextFormField({ label, placeholder, value, onChangeText, autoCapitalize = 'words', keyboardType }) {
  return (
    <View style={styles.formField}>
      <Text style={styles.formLabel}>{label}</Text>
      <TextInput
        autoCapitalize={autoCapitalize}
        keyboardType={keyboardType || 'default'}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.secondary}
        style={styles.formInput}
        value={value}
      />
    </View>
  );
}

function SelectField({ label, value, placeholder, open, onToggle, options, onSelect, emptyText }) {
  return (
    <View style={styles.formField}>
      <Text style={styles.formLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={value || `Select ${label.toLowerCase()}`}
        accessibilityState={{ expanded: open }}
        onPress={onToggle}
        style={styles.selectInput}
      >
        <Text style={[styles.selectInputText, !value && styles.placeholderText]}>
          {value || placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={17} color={colors.secondary} />
      </Pressable>
      {open && (
        <View style={styles.yearOptions}>
          {options.length === 0 ? (
            <Text style={styles.selectEmpty}>{emptyText || 'No options available.'}</Text>
          ) : (
            options.map((option) => (
              <Pressable
                key={String(option.value ?? option)}
                accessibilityRole="button"
                onPress={() => onSelect(option.value ?? option)}
                style={styles.yearOption}
              >
                <Text style={styles.selectInputText}>{option.label ?? option}</Text>
              </Pressable>
            ))
          )}
        </View>
      )}
    </View>
  );
}

function PageHeader({ title, onBack }) {
  return (
    <View style={styles.flowHeader}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={onBack}
        style={styles.backButton}
      >
        <Ionicons name="chevron-back" size={21} color={colors.text} />
      </Pressable>
      <Text style={styles.flowTitle}>{title}</Text>
    </View>
  );
}

function SubjectDetailsPage({ subject, onBack, onEdit, onRemove }) {
  return (
    <>
      <PageHeader title="Subject details" onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.detailContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.profileTopRow}>
            <Text style={styles.profileCode}>{subject.code}</Text>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>{subject.units} units</Text>
            </View>
          </View>
          <Text style={styles.profileName}>{subject.title}</Text>
          <Text style={styles.profilePlacement}>
            {subject.department} · {subject.yearLevel}
            {subject.section ? ` · Section ${subject.section}` : ''}
          </Text>
          <Text style={styles.profileEmail}>
            {subject.semester} · AY {subject.schoolYear}
          </Text>
          {subject.description ? (
            <Text style={styles.profileEmail}>{subject.description}</Text>
          ) : null}
          <Pressable accessibilityRole="button" onPress={onEdit} style={styles.editSubjectButton}>
            <Text style={styles.editSubjectButtonText}>Edit subject</Text>
          </Pressable>
        </View>

        <Text style={styles.enrollmentTitle}>Instructor</Text>
        <View style={styles.instructorCard}>
          <View style={styles.avatarCircle}>
            <Ionicons name="person-outline" size={18} color={colors.blue} />
          </View>
          <View style={styles.instructorCopy}>
            <Text style={styles.instructorName}>{subject.instructor}</Text>
            <Text style={styles.instructorMeta}>
              {subject.instructorId ? 'Assigned instructor' : 'No instructor assigned yet'}
            </Text>
          </View>
        </View>
      </ScrollView>
      <View style={styles.archiveFooter}>
        <Pressable accessibilityRole="button" onPress={onRemove} style={styles.archiveStudentButton}>
          <Ionicons name="trash-outline" size={16} color="#B4233A" />
          <Text style={styles.archiveStudentButtonText}>Remove subject</Text>
        </Pressable>
      </View>
    </>
  );
}

function ConfirmationDialog({ title, description, confirmLabel, onConfirm, onCancel, busy }) {
  return (
    <Modal animationType="fade" onRequestClose={onCancel} transparent visible>
      <View style={styles.confirmationOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel confirmation"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.confirmationCard}>
          <View style={styles.confirmationIcon}>
            <Ionicons name="trash-outline" size={20} color="#B4233A" />
          </View>
          <Text style={styles.confirmationTitle}>{title}</Text>
          <Text style={styles.confirmationDescription}>{description}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onConfirm}
            style={styles.dangerButton}
          >
            {busy ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.dangerButtonText}>{confirmLabel}</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onCancel}
            style={styles.confirmationCancelButton}
          >
            <Text style={styles.confirmationCancelText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function SubjectFormPage({
  title,
  submitLabel,
  formValues,
  onChange,
  onSubmit,
  onBack,
  submitting,
  message,
  sections,
  instructors,
  openPicker,
  setOpenPicker,
  isEdit,
  defaultsLabel,
}) {
  return (
    <>
      <PageHeader title={title} onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.formContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TextFormField
          label="Course code"
          placeholder="e.g. IT 205"
          autoCapitalize="characters"
          value={formValues.code}
          onChangeText={(value) => onChange('code', value.toUpperCase())}
        />
        <TextFormField
          label="Subject title"
          placeholder="e.g. Software Engineering"
          value={formValues.title}
          onChangeText={(value) => onChange('title', value)}
        />
        <TextFormField
          label="Units"
          placeholder="e.g. 3"
          keyboardType="number-pad"
          autoCapitalize="none"
          value={formValues.units}
          onChangeText={(value) => onChange('units', value.replace(/[^0-9]/g, ''))}
        />
        <SelectField
          label="Year level"
          value={formValues.yearLevel}
          placeholder="Select year level"
          open={openPicker === 'yearLevel'}
          onToggle={() => setOpenPicker(openPicker === 'yearLevel' ? null : 'yearLevel')}
          options={YEAR_LEVELS}
          onSelect={(value) => {
            onChange('yearLevel', value);
            onChange('section', '');
            setOpenPicker(null);
          }}
        />
        <SelectField
          label="Section"
          value={formValues.section}
          placeholder={formValues.yearLevel ? 'Select section' : 'Select year level first'}
          open={openPicker === 'section'}
          onToggle={() => {
            if (!formValues.yearLevel) return;
            setOpenPicker(openPicker === 'section' ? null : 'section');
          }}
          options={sections}
          emptyText={
            formValues.yearLevel
              ? 'No sections are configured for this year level.'
              : 'Select a year level first.'
          }
          onSelect={(value) => {
            onChange('section', value);
            setOpenPicker(null);
          }}
        />
        {isEdit ? (
          <>
            <SelectField
              label="Semester"
              value={formValues.semester}
              placeholder="Select semester"
              open={openPicker === 'semester'}
              onToggle={() => setOpenPicker(openPicker === 'semester' ? null : 'semester')}
              options={SEMESTERS}
              onSelect={(value) => {
                onChange('semester', value);
                setOpenPicker(null);
              }}
            />
            <TextFormField
              label="School year"
              placeholder="e.g. 2026-2027"
              autoCapitalize="none"
              value={formValues.schoolYear}
              onChangeText={(value) => onChange('schoolYear', value)}
            />
          </>
        ) : defaultsLabel ? (
          <Text style={styles.helperText}>{defaultsLabel}</Text>
        ) : null}
        <SelectField
          label="Instructor"
          value={
            instructors.find((item) => item.id === formValues.instructorId)?.name || ''
          }
          placeholder="Select instructor"
          open={openPicker === 'instructor'}
          onToggle={() => setOpenPicker(openPicker === 'instructor' ? null : 'instructor')}
          options={[
            ...instructors.map((item) => ({ label: item.name, value: item.id })),
            { label: 'Instructor not assigned', value: null },
          ]}
          emptyText="No active instructors are assigned to your department."
          onSelect={(value) => {
            onChange('instructorId', value);
            setOpenPicker(null);
          }}
        />
        <View style={styles.formField}>
          <Text style={styles.formLabel}>Description (optional)</Text>
          <TextInput
            multiline
            onChangeText={(value) => onChange('description', value)}
            placeholder="Short description of the subject"
            placeholderTextColor={colors.secondary}
            style={[styles.formInput, styles.descriptionInput]}
            value={formValues.description}
          />
        </View>
        <View style={styles.formField}>
          <Text style={styles.formLabel}>Department</Text>
          <View style={styles.departmentInput}>
            <Text style={styles.departmentInputText}>Information Technology</Text>
          </View>
        </View>
        {message ? <Text style={styles.formMessage}>{message}</Text> : null}
      </ScrollView>
      <View style={styles.flowFooter}>
        <Pressable
          accessibilityRole="button"
          disabled={submitting}
          onPress={onSubmit}
          style={({ pressed }) => [styles.primaryButton, (pressed || submitting) && styles.pressed]}
        >
          {submitting ? (
            <ActivityIndicator size="small" color={colors.white} />
          ) : (
            <Text style={styles.primaryButtonText}>{submitLabel}</Text>
          )}
        </Pressable>
      </View>
    </>
  );
}

export default function PcSubjects() {
  const [page, setPage] = useState('list');
  const [search, setSearch] = useState('');
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [formValues, setFormValues] = useState(emptyForm);
  const [formMessage, setFormMessage] = useState('');
  const [openPicker, setOpenPicker] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [removeVisible, setRemoveVisible] = useState(false);
  const [removeBusy, setRemoveBusy] = useState(false);
  const [removeError, setRemoveError] = useState('');
  const [sections, setSections] = useState([]);
  const [instructors, setInstructors] = useState([]);

  const loadSubjects = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setListError('');
    try {
      const rows = await getAllPcSubjectsAPI();
      setSubjects(rows);
    } catch (error) {
      setListError(getApiErrorMessage(error, 'Could not load subjects.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        setLoading(true);
        setListError('');
        try {
          const rows = await getAllPcSubjectsAPI();
          if (active) setSubjects(rows);
        } catch (error) {
          if (active) setListError(getApiErrorMessage(error, 'Could not load subjects.'));
        } finally {
          if (active) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      })();
      getPcInstructorsAPI()
        .then((rows) => {
          if (active) setInstructors(rows);
        })
        .catch(() => {
          if (active) setInstructors([]);
        });
      return () => {
        active = false;
      };
    }, []),
  );

  useEffect(() => {
    const yearLevel = formValues.yearLevel;
    if (!yearLevel) return;
    let active = true;
    getPcSectionsAPI(yearLevel)
      .then((rows) => {
        if (active) setSections(rows);
      })
      .catch(() => {
        if (active) setSections([]);
      });
    return () => {
      active = false;
    };
  }, [formValues.yearLevel]);

  const sectionOptions = formValues.yearLevel ? sections : [];

  const matchesFilters = useCallback(
    (subject, activeFilters) => {
      const query = search.trim().toLowerCase();
      const matchesSearch =
        !query ||
        subject.code.toLowerCase().includes(query) ||
        subject.title.toLowerCase().includes(query);
      const assigned = Boolean(subject.instructorId);
      const matchesAssignment =
        activeFilters.assignment === 'All subjects' ||
        (activeFilters.assignment === 'Assigned' && assigned) ||
        (activeFilters.assignment === 'Unassigned' && !assigned);
      return matchesSearch && matchesAssignment;
    },
    [search],
  );

  const visibleSubjects = useMemo(() => {
    const filtered = subjects.filter((subject) => matchesFilters(subject, filters));

    return filtered.sort((first, second) => {
      if (filters.sortBy === 'Course code · Z to A') {
        return second.code.localeCompare(first.code);
      }
      if (filters.sortBy === 'Title · A to Z') {
        return first.title.localeCompare(second.title);
      }
      return first.code.localeCompare(second.code);
    });
  }, [filters, matchesFilters, subjects]);

  const draftCount = useMemo(
    () => subjects.filter((subject) => matchesFilters(subject, draftFilters)).length,
    [draftFilters, matchesFilters, subjects],
  );

  const selectedSubject = subjects.find((subject) => subject.id === selectedId);

  const updateForm = (key, value) => {
    setFormValues((current) => ({ ...current, [key]: value }));
    setFormMessage('');
  };

  const openSubjectDetails = (subject) => {
    setSelectedId(subject.id);
    setPage('details');
  };

  const goBackFromFlow = () => {
    if (page === 'edit' || page === 'add') {
      setPage(page === 'edit' ? 'details' : 'list');
    } else {
      setPage('list');
    }
  };

  const handleAddSubject = async () => {
    if (
      !formValues.code.trim() ||
      !formValues.title.trim() ||
      !formValues.units.trim() ||
      !formValues.yearLevel ||
      !formValues.section
    ) {
      setFormMessage('Complete the course code, title, units, year level, and section.');
      return;
    }
    const units = Number(formValues.units);
    if (!Number.isInteger(units) || units < 1 || units > 6) {
      setFormMessage('Units must be a whole number from 1 to 6.');
      return;
    }
    setSubmitting(true);
    setFormMessage('');
    try {
      await createPcSubjectAPI(formValues);
      await loadSubjects(true);
      setFormValues(emptyForm);
      setPage('list');
    } catch (error) {
      setFormMessage(getApiErrorMessage(error, 'Could not add the subject.'));
    } finally {
      setSubmitting(false);
    }
  };

  const openEditSubject = () => {
    if (!selectedSubject) return;
    setFormValues({
      code: selectedSubject.code,
      title: selectedSubject.title,
      units: String(selectedSubject.units),
      yearLevel: selectedSubject.yearLevel,
      section: selectedSubject.section,
      semester: selectedSubject.semester,
      schoolYear: selectedSubject.schoolYear,
      instructorId: selectedSubject.instructorId,
      description: selectedSubject.description || '',
    });
    setFormMessage('');
    setOpenPicker(null);
    setPage('edit');
  };

  const handleSaveSubjectEdit = async () => {
    if (!selectedSubject) return;
    if (
      !formValues.code.trim() ||
      !formValues.title.trim() ||
      !formValues.units.trim() ||
      !formValues.yearLevel ||
      !formValues.section ||
      !formValues.semester ||
      !formValues.schoolYear.trim()
    ) {
      setFormMessage('Complete all required fields to save this subject.');
      return;
    }
    if (!/^\d{4}-\d{4}$/.test(formValues.schoolYear.trim())) {
      setFormMessage('School year must look like 2026-2027.');
      return;
    }
    const units = Number(formValues.units);
    if (!Number.isInteger(units) || units < 1 || units > 6) {
      setFormMessage('Units must be a whole number from 1 to 6.');
      return;
    }
    setSubmitting(true);
    setFormMessage('');
    try {
      const updated = await updatePcSubjectAPI(selectedSubject.id, formValues);
      await loadSubjects(true);
      setSelectedId(updated.id ?? selectedSubject.id);
      setPage('details');
    } catch (error) {
      setFormMessage(getApiErrorMessage(error, 'Could not save the subject.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveSubject = async () => {
    if (!selectedSubject) return;
    setRemoveBusy(true);
    setRemoveError('');
    try {
      await deletePcSubjectAPI(selectedSubject.id);
      setRemoveVisible(false);
      setSelectedId(null);
      await loadSubjects(true);
      setPage('list');
    } catch (error) {
      setRemoveError(
        getApiErrorMessage(error, 'Could not remove the subject.'),
      );
    } finally {
      setRemoveBusy(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.screen}>
        {page === 'list' ? (
          <>
            <ScrollView
              contentContainerStyle={styles.listContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={() => loadSubjects(true)}
                  tintColor={colors.blue}
                />
              }
            >
              <Text style={styles.pageTitle}>Subjects</Text>

              <View style={styles.searchField}>
                <Ionicons name="search-outline" size={18} color={colors.secondary} />
                <TextInput
                  accessibilityLabel="Search course code or subject title"
                  autoCapitalize="none"
                  onChangeText={setSearch}
                  placeholder="Search course code or subject title"
                  placeholderTextColor={colors.secondary}
                  returnKeyType="search"
                  style={styles.searchInput}
                  value={search}
                />
              </View>

              <View style={styles.listHeading}>
                <Text style={styles.activeCount}>
                  {loading ? 'Loading subjects…' : `${visibleSubjects.length} subjects`}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setFormValues(emptyForm);
                    setFormMessage('');
                    setOpenPicker(null);
                    setPage('add');
                  }}
                  style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
                >
                  <Ionicons name="add" size={17} color={colors.white} />
                  <Text style={styles.addButtonText}>Add subject</Text>
                </Pressable>
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/programchair/PcSubjectImport')}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
                >
                  <Ionicons name="cloud-upload-outline" size={16} color={colors.blue} />
                  <Text style={styles.secondaryButtonText}>Import CSV</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setDraftFilters(filters);
                    setFiltersVisible(true);
                  }}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
                >
                  <Ionicons name="options-outline" size={16} color={colors.blue} />
                  <Text style={styles.secondaryButtonText}>
                    Filters
                    {filters.assignment !== initialFilters.assignment ||
                    filters.sortBy !== initialFilters.sortBy
                      ? ' · active'
                      : ''}
                  </Text>
                </Pressable>
              </View>

              {listError ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{listError}</Text>
                  <Pressable accessibilityRole="button" onPress={() => loadSubjects(false)}>
                    <Text style={styles.retryText}>Retry</Text>
                  </Pressable>
                </View>
              ) : null}

              {loading && subjects.length === 0 ? (
                <ActivityIndicator style={styles.loader} size="small" color={colors.blue} />
              ) : (
                <View style={styles.subjectList}>
                  {visibleSubjects.map((subject) => (
                    <SubjectCard
                      key={subject.recordKey}
                      subject={subject}
                      onOpen={() => openSubjectDetails(subject)}
                    />
                  ))}
                  {!loading && visibleSubjects.length === 0 && (
                    <Text style={styles.emptyState}>
                      {subjects.length === 0
                        ? 'No subjects have been added to your department yet.'
                        : 'No subjects match your search or filters.'}
                    </Text>
                  )}
                </View>
              )}
            </ScrollView>

            <SafeAreaView style={styles.bottomSafeArea} edges={['bottom']}>
              <View style={styles.bottomNavigation}>
                {navigationItems.map((item) => (
                  <NavigationItem key={item.label} item={item} />
                ))}
              </View>
            </SafeAreaView>

            {filtersVisible && (
              <FilterSheet
                filters={draftFilters}
                activeCount={draftCount}
                onChange={(key, value) =>
                  setDraftFilters((current) => ({ ...current, [key]: value }))
                }
                onReset={() => setDraftFilters(initialFilters)}
                onApply={() => {
                  setFilters(draftFilters);
                  setFiltersVisible(false);
                }}
                onClose={() => setFiltersVisible(false)}
              />
            )}
          </>
        ) : null}

        {page === 'details' && selectedSubject && (
          <SubjectDetailsPage
            subject={selectedSubject}
            onBack={goBackFromFlow}
            onEdit={openEditSubject}
            onRemove={() => {
              setRemoveError('');
              setRemoveVisible(true);
            }}
          />
        )}

        {page === 'add' && (
          <SubjectFormPage
            title="Add subject"
            submitLabel="Add subject"
            formValues={formValues}
            onChange={updateForm}
            onSubmit={handleAddSubject}
            onBack={goBackFromFlow}
            submitting={submitting}
            message={formMessage}
            sections={sectionOptions}
            instructors={instructors}
            openPicker={openPicker}
            setOpenPicker={setOpenPicker}
            isEdit={false}
          />
        )}

        {page === 'edit' && selectedSubject && (
          <SubjectFormPage
            title="Edit subject"
            submitLabel="Save changes"
            formValues={formValues}
            onChange={updateForm}
            onSubmit={handleSaveSubjectEdit}
            onBack={goBackFromFlow}
            submitting={submitting}
            message={formMessage}
            sections={sectionOptions}
            instructors={instructors}
            openPicker={openPicker}
            setOpenPicker={setOpenPicker}
            isEdit
          />
        )}

        {removeVisible && selectedSubject && (
          <ConfirmationDialog
            title="Remove subject?"
            description={
              removeError ||
              `${selectedSubject.code} · ${selectedSubject.title} will be removed from your department. Subjects with student enrollments cannot be deleted.`
            }
            confirmLabel="Remove subject"
            onConfirm={handleRemoveSubject}
            onCancel={() => !removeBusy && setRemoveVisible(false)}
            busy={removeBusy}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  listContent: {
    paddingHorizontal: 13,
    paddingTop: 16,
    paddingBottom: 18,
  },
  pageTitle: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '800',
    marginBottom: 12,
  },
  searchField: {
    height: 42,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 12,
    paddingVertical: 0,
  },
  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    marginBottom: 8,
  },
  activeCount: {
    color: colors.secondary,
    fontSize: 11,
  },
  addButton: {
    minHeight: 36,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingHorizontal: 10,
    borderRadius: 11,
    backgroundColor: colors.blue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 9,
  },
  secondaryButton: {
    flex: 1,
    minHeight: 39,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
  },
  secondaryButtonText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '700',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: colors.errorBackground,
    marginBottom: 9,
  },
  errorText: {
    flex: 1,
    color: colors.errorText,
    fontSize: 10,
    lineHeight: 14,
  },
  retryText: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '700',
  },
  loader: {
    paddingVertical: 28,
  },
  subjectList: {
    gap: 9,
  },
  subjectCard: {
    minHeight: 77,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 15,
    backgroundColor: colors.white,
  },
  subjectOpenButton: {
    width: 30,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 5,
  },
  subjectCopy: {
    flex: 1,
    minWidth: 0,
  },
  subjectCode: {
    color: colors.blue,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '600',
  },
  subjectTitle: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
    marginTop: 1,
  },
  subjectInstructor: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 1,
  },
  subjectFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  subjectMeta: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 12,
  },
  subjectStudents: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 12,
  },
  emptyState: {
    color: colors.secondary,
    fontSize: 13,
    paddingVertical: 28,
    textAlign: 'center',
  },
  detailContent: {
    paddingHorizontal: 13,
    paddingTop: 7,
    paddingBottom: 16,
  },
  profileCard: {
    padding: 11,
    borderRadius: 14,
    backgroundColor: colors.white,
  },
  profileTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  profileCode: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '600',
  },
  activeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: colors.activeBackground,
  },
  activeBadgeText: {
    color: colors.activeText,
    fontSize: 9,
    lineHeight: 12,
  },
  profileName: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
    marginTop: 5,
  },
  profilePlacement: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 13,
    marginTop: 3,
  },
  profileEmail: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 13,
    marginTop: 4,
  },
  editSubjectButton: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    marginTop: 7,
  },
  editSubjectButtonText: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '600',
  },
  enrollmentTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 11,
    marginBottom: 7,
  },
  instructorCard: {
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  avatarCircle: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 17,
    backgroundColor: '#EAF1FF',
  },
  instructorCopy: {
    flex: 1,
  },
  instructorName: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
  },
  instructorMeta: {
    color: colors.secondary,
    fontSize: 8,
    lineHeight: 11,
    marginTop: 2,
  },
  archiveFooter: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  archiveStudentButton: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 12,
  },
  archiveStudentButtonText: {
    color: '#B4233A',
    fontSize: 10,
    fontWeight: '600',
  },
  flowHeader: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 14,
  },
  backButton: {
    width: 32,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flowTitle: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '700',
  },
  formContent: {
    paddingHorizontal: 13,
    paddingTop: 6,
    paddingBottom: 20,
  },
  formField: {
    marginTop: 9,
  },
  formLabel: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    marginBottom: 5,
  },
  formInput: {
    height: 40,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: colors.white,
    color: colors.text,
    fontSize: 12,
  },
  descriptionInput: {
    height: 70,
    paddingTop: 9,
    textAlignVertical: 'top',
  },
  helperText: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 13,
    marginTop: 8,
  },
  selectInput: {
    height: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: colors.white,
  },
  selectInputText: {
    color: colors.text,
    fontSize: 12,
  },
  placeholderText: {
    color: colors.secondary,
  },
  selectEmpty: {
    color: colors.secondary,
    fontSize: 11,
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  yearOptions: {
    position: 'absolute',
    top: 59,
    left: 0,
    right: 0,
    zIndex: 5,
    elevation: 5,
    borderRadius: 9,
    backgroundColor: colors.white,
  },
  yearOption: {
    minHeight: 38,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  departmentInput: {
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: '#E7EDF5',
  },
  departmentInputText: {
    color: colors.text,
    fontSize: 12,
  },
  formMessage: {
    color: '#B4233A',
    fontSize: 11,
    marginTop: 8,
  },
  flowFooter: {
    paddingHorizontal: 13,
    paddingTop: 8,
    paddingBottom: 10,
  },
  primaryButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 10,
    backgroundColor: colors.blue,
  },
  primaryButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
  },
  confirmationOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
    backgroundColor: 'rgba(20, 35, 57, 0.4)',
  },
  confirmationCard: {
    width: '100%',
    maxWidth: 380,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  confirmationIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#FFF0F1',
  },
  confirmationTitle: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 19,
    fontWeight: '700',
    marginTop: 9,
  },
  confirmationDescription: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 7,
  },
  dangerButton: {
    minHeight: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9,
    backgroundColor: '#C5222D',
    marginTop: 10,
  },
  dangerButtonText: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  confirmationCancelButton: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    marginTop: 7,
  },
  confirmationCancelText: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '600',
  },
  bottomSafeArea: {
    backgroundColor: colors.white,
  },
  bottomNavigation: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.white,
  },
  navigationItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 3,
  },
  navigationIconWrap: {
    width: 48,
    height: 27,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
  },
  activeNavigationIconWrap: {
    backgroundColor: '#EAF1FF',
  },
  navigationLabel: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 13,
    marginTop: 1,
  },
  activeNavigationLabel: {
    color: colors.blue,
    fontWeight: '700',
  },
  filterOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(24, 49, 80, 0.3)',
  },
  filterSheet: {
    paddingHorizontal: 16,
    paddingTop: 9,
    paddingBottom: 18,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: colors.white,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    alignSelf: 'center',
    borderRadius: 2,
    backgroundColor: '#B9C4D2',
    marginBottom: 12,
  },
  filterTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  filterDescription: {
    color: colors.secondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
    marginBottom: 7,
  },
  filterFields: {
    gap: 7,
  },
  filterField: {
    position: 'relative',
  },
  openFilterField: {
    zIndex: 10,
    elevation: 10,
  },
  filterLabel: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  filterSelect: {
    minHeight: 38,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: '#F3F6FA',
  },
  filterValue: {
    color: colors.text,
    fontSize: 11,
  },
  filterOptions: {
    position: 'absolute',
    top: 57,
    left: 0,
    right: 0,
    zIndex: 20,
    elevation: 20,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.white,
  },
  filterOption: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  filterOptionText: {
    color: colors.text,
    fontSize: 11,
  },
  filterActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  resetButton: {
    flex: 1,
    minHeight: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
  },
  resetButtonText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '700',
  },
  showSubjectsButton: {
    flex: 1.15,
    minHeight: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.blue,
  },
  showSubjectsButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
});
