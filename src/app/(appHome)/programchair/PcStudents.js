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
  YEAR_LEVELS,
  createPcStudentAPI,
  getApiErrorMessage,
  getAllPcStudentsAPI,
  getPcStudentEnrollmentsAPI,
  getPcSectionsAPI,
  setPcSubjectAccessAPI,
  updatePcStudentAPI,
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
  blockedBackground: '#FFF0F1',
  blockedText: '#B4233A',
};

const initialFilters = {
  yearLevel: 'All year levels',
  status: 'All statuses',
  sortBy: 'Name · A to Z',
};

const filterFields = [
  {
    key: 'yearLevel',
    label: 'Year level',
    options: ['All year levels', ...YEAR_LEVELS],
  },
  {
    key: 'status',
    label: 'Status',
    options: ['All statuses', 'Active', 'Inactive'],
  },
  {
    key: 'sortBy',
    label: 'Sort by',
    options: ['Name · A to Z', 'Name · Z to A', 'Year level'],
  },
];

const navigationItems = [
  { label: 'Home', icon: 'home-outline', route: '/programchair/ProgramChairDashboard' },
  { label: 'Students', icon: 'people-outline', route: '/programchair/PcStudents', active: true },
  { label: 'Subjects', icon: 'book-outline', route: '/programchair/PcSubjects' },
  { label: 'Archive', icon: 'archive-outline', route: '/programchair/PcArchive' },
];

function StudentCard({ student, onOpen }) {
  const inactive = student.status === 'Inactive';
  return (
    <View style={styles.studentCard}>
      <View style={styles.studentDetails}>
        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentMeta}>
          {student.studentId}
          {student.yearLevel ? ` · ${student.yearLevel}` : ''}
          {student.section ? ` · Sec ${student.section}` : ''}
        </Text>
        <View style={styles.studentFooter}>
          <View style={[styles.activeBadge, inactive && styles.inactiveBadge]}>
            <Text style={[styles.activeBadgeText, inactive && styles.inactiveBadgeText]}>
              {student.status}
            </Text>
          </View>
          <Text style={styles.studentDepartment} numberOfLines={1}>
            {student.department}
          </Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View details for ${student.name}`}
        onPress={onOpen}
        style={styles.studentOpenButton}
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
          <Text style={styles.filterTitle}>Filter students</Text>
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
            <Pressable
              accessibilityRole="button"
              onPress={onApply}
              style={styles.showStudentsButton}
            >
              <Text style={styles.showStudentsButtonText}>Show {activeCount} students</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function TextFormField({ label, placeholder, value, onChangeText, keyboardType }) {
  return (
    <View style={styles.formField}>
      <Text style={styles.formLabel}>{label}</Text>
      <TextInput
        autoCapitalize={keyboardType === 'email-address' ? 'none' : 'words'}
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

function StudentDetailsPage({
  student,
  enrollments,
  enrollmentsLoading,
  enrollmentsError,
  onRetryEnrollments,
  onBack,
  onEdit,
  onAddEnrollment,
  onArchive,
}) {
  const inactive = student.status === 'Inactive';
  const blockedCount = enrollments.filter((subject) => subject.blocked).length;

  return (
    <>
      <PageHeader title="Student details" onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.detailContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.profileTopRow}>
            <Text style={styles.profileStudentId}>{student.studentId}</Text>
            <View style={[styles.activeBadge, inactive && styles.inactiveBadge]}>
              <Text style={[styles.activeBadgeText, inactive && styles.inactiveBadgeText]}>
                {student.status}
              </Text>
            </View>
          </View>
          <Text style={styles.profileName}>{student.name}</Text>
          <Text style={styles.profilePlacement}>
            {student.department}
            {student.yearLevel ? ` · ${student.yearLevel}` : ''}
            {student.section ? ` · Sec ${student.section}` : ''}
          </Text>
          {student.schoolYear ? (
            <Text style={styles.profilePlacement}>School year {student.schoolYear}</Text>
          ) : null}
          {student.email ? <Text style={styles.profileEmail}>{student.email}</Text> : null}
          <Pressable
            accessibilityRole="button"
            onPress={onEdit}
            style={styles.editStudentButton}
          >
            <Text style={styles.editStudentButtonText}>Edit student</Text>
          </Pressable>
        </View>

        <View style={styles.enrollmentHeading}>
          <Text style={styles.enrollmentTitle}>
            Subject access ({enrollments.length})
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={onAddEnrollment}
            style={styles.addEnrollmentButton}
          >
            <Ionicons name="settings-outline" size={15} color={colors.white} />
            <Text style={styles.addEnrollmentButtonText}>Manage</Text>
          </Pressable>
        </View>
        <Text style={styles.semesterLabel}>
          Subjects matching {student.yearLevel || 'the year level'}
          {student.section ? ` · Sec ${student.section}` : ''}
          {student.schoolYear ? ` · AY ${student.schoolYear}` : ''}
        </Text>

        {enrollmentsLoading ? (
          <ActivityIndicator style={styles.enrollmentLoader} size="small" color={colors.blue} />
        ) : enrollmentsError ? (
          <View style={styles.inlineError}>
            <Text style={styles.inlineErrorText}>{enrollmentsError}</Text>
            <Pressable accessibilityRole="button" onPress={onRetryEnrollments}>
              <Text style={styles.inlineRetryText}>Retry</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.enrollmentList}>
            {enrollments.map((subject) => (
              <View
                key={subject.subjectId ?? subject.code}
                style={styles.enrollmentCard}
              >
                <View style={styles.enrollmentCopy}>
                  <Text style={styles.subjectCode}>
                    {subject.code}
                    {subject.semester ? ` · ${subject.semester}` : ''}
                  </Text>
                  <Text style={styles.subjectTitle}>{subject.title}</Text>
                  <Text style={styles.subjectInstructor}>{subject.instructor}</Text>
                </View>
                {subject.blocked ? (
                  <View style={styles.blockedBadge}>
                    <Text style={styles.blockedBadgeText}>Blocked</Text>
                  </View>
                ) : null}
              </View>
            ))}
            {enrollments.length === 0 && (
              <Text style={styles.emptyState}>
                No subjects match this student&apos;s year level, section, and school year.
              </Text>
            )}
          </View>
        )}
        {!enrollmentsLoading && !enrollmentsError && blockedCount > 0 ? (
          <View style={styles.alreadyEnrolledNote}>
            <Ionicons name="information-circle-outline" size={16} color={colors.blue} />
            <Text style={styles.alreadyEnrolledText}>
              {blockedCount} subject{blockedCount === 1 ? ' is' : 's are'} blocked for this
              student as an access exception.
            </Text>
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.archiveFooter}>
        <Pressable
          accessibilityRole="button"
          onPress={onArchive}
          style={styles.archiveStudentButton}
        >
          <Ionicons name="archive-outline" size={16} color="#B4233A" />
          <Text style={styles.archiveStudentButtonText}>Archive student</Text>
        </Pressable>
      </View>
    </>
  );
}

function EnrollmentPage({
  student,
  subjects,
  search,
  onBack,
  onSearch,
  onRequestToggle,
  busySubjectId,
  error,
}) {
  const blockedCount = subjects.filter((subject) => subject.blocked).length;
  return (
    <>
      <PageHeader title="Manage subject access" onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.enrollmentPageContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.enrollmentStudentName}>{student.name}</Text>
        <Text style={styles.enrollmentSubtitle}>
          Block or restore matching subjects for {student.yearLevel || 'this student'}
          {student.section ? ` · Sec ${student.section}` : ''}
          {student.schoolYear ? ` · AY ${student.schoolYear}` : ''}.
        </Text>
        <View style={styles.subjectSearchField}>
          <Ionicons name="search-outline" size={17} color={colors.secondary} />
          <TextInput
            accessibilityLabel="Search subject name or code"
            autoCapitalize="none"
            onChangeText={onSearch}
            placeholder="Search subject name or code"
            placeholderTextColor={colors.secondary}
            style={styles.subjectSearchInput}
            value={search}
          />
        </View>

        {error ? <Text style={styles.formMessage}>{error}</Text> : null}

        <View style={styles.availableSubjectList}>
          {subjects.map((subject) => {
            const blocked = subject.blocked;
            const busy = busySubjectId === subject.subjectId;
            return (
              <Pressable
                key={subject.subjectId ?? subject.code}
                accessibilityRole="switch"
                accessibilityState={{ checked: !blocked, busy }}
                disabled={busy}
                onPress={() => onRequestToggle(subject)}
                style={styles.availableSubjectCard}
              >
                <Ionicons
                  name={blocked ? 'close-circle' : 'checkmark-circle'}
                  size={20}
                  color={blocked ? colors.blockedText : colors.activeText}
                />
                <View style={styles.availableSubjectCopy}>
                  <Text style={styles.availableSubjectCode}>
                    {subject.code}
                    {subject.semester ? ` · ${subject.semester}` : ''}
                  </Text>
                  <Text style={styles.availableSubjectName}>{subject.title}</Text>
                  <Text style={styles.availableSubjectInstructor}>{subject.instructor}</Text>
                </View>
                {busy ? (
                  <ActivityIndicator size="small" color={colors.blue} />
                ) : (
                  <View style={[styles.accessBadge, blocked && styles.blockedBadge]}>
                    <Text
                      style={[styles.accessBadgeText, blocked && styles.blockedBadgeText]}
                    >
                      {blocked ? 'Blocked' : 'Access'}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
          {subjects.length === 0 && (
            <Text style={styles.emptyState}>
              No matching subjects for this student&apos;s year level, section, and school year.
            </Text>
          )}
        </View>

        <View style={styles.alreadyEnrolledNote}>
          <Ionicons name="information-circle-outline" size={16} color={colors.blue} />
          <Text style={styles.alreadyEnrolledText}>
            Students automatically get access to subjects matching their year level, section,
            and school year. Block a subject to remove access for an irregular student, or
            restore it to bring access back.
          </Text>
        </View>
        {blockedCount > 0 ? (
          <Text style={styles.semesterLabel}>
            {blockedCount} subject{blockedCount === 1 ? '' : 's'} currently blocked.
          </Text>
        ) : null}
      </ScrollView>
    </>
  );
}

function ConfirmationDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onCancel,
  children,
  busy = false,
  icon = 'close',
  infoOnly = false,
}) {
  return (
    <Modal
      animationType="fade"
      onRequestClose={onCancel}
      transparent
      visible
    >
      <View style={styles.confirmationOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel confirmation"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.confirmationCard}>
          <View style={styles.confirmationIcon}>
            <Ionicons name={icon} size={20} color="#B4233A" />
          </View>
          <Text style={styles.confirmationTitle}>{title}</Text>
          <Text style={styles.confirmationDescription}>{description}</Text>
          {children}
          {infoOnly ? (
            <Pressable
              accessibilityRole="button"
              onPress={onCancel}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>Got it</Text>
            </Pressable>
          ) : (
            <>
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
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

export default function PcStudents() {
  const [page, setPage] = useState('list');
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [enrollmentsLoading, setEnrollmentsLoading] = useState(false);
  const [enrollmentsError, setEnrollmentsError] = useState('');
  const [archiveVisible, setArchiveVisible] = useState(false);
  const [editValues, setEditValues] = useState(null);
  const [editMessage, setEditMessage] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [subjectSearch, setSubjectSearch] = useState('');
  const [busySubjectId, setBusySubjectId] = useState(null);
  const [accessError, setAccessError] = useState('');
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [yearPickerVisible, setYearPickerVisible] = useState(false);
  const [sections, setSections] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formValues, setFormValues] = useState({
    studentId: '',
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    yearLevel: '',
    section: '',
  });
  const [formMessage, setFormMessage] = useState('');

  const loadStudents = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setListError('');
    try {
      const rows = await getAllPcStudentsAPI();
      setStudents(rows);
    } catch (error) {
      setListError(getApiErrorMessage(error, 'Could not load students.'));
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
          const rows = await getAllPcStudentsAPI();
          if (active) setStudents(rows);
        } catch (error) {
          if (active) setListError(getApiErrorMessage(error, 'Could not load students.'));
        } finally {
          if (active) {
            setLoading(false);
            setRefreshing(false);
          }
        }
      })();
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

  const availableSections = formValues.yearLevel ? sections : [];

  const loadEnrollments = useCallback(async (studentId) => {
    if (studentId === null || studentId === undefined) return;
    setEnrollmentsLoading(true);
    setEnrollmentsError('');
    try {
      const rows = await getPcStudentEnrollmentsAPI(studentId);
      setEnrollments(rows);
    } catch (error) {
      setEnrollments([]);
      setEnrollmentsError(getApiErrorMessage(error, 'Could not load subject access.'));
    } finally {
      setEnrollmentsLoading(false);
    }
  }, []);

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = students.filter((student) => {
      const matchesSearch =
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.studentId.toLowerCase().includes(query);
      const matchesYear =
        filters.yearLevel === 'All year levels' || student.yearLevel === filters.yearLevel;
      const matchesStatus =
        filters.status === 'All statuses' || student.status === filters.status;
      return matchesSearch && matchesYear && matchesStatus;
    });

    return filtered.sort((first, second) => {
      if (filters.sortBy === 'Name · Z to A') {
        return second.name.localeCompare(first.name);
      }
      if (filters.sortBy === 'Year level') {
        return first.yearLevel.localeCompare(second.yearLevel);
      }
      return first.name.localeCompare(second.name);
    });
  }, [filters, search, students]);

  const draftCount = useMemo(() => {
    const query = search.trim().toLowerCase();
    return students.filter((student) => {
      const matchesSearch =
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.studentId.toLowerCase().includes(query);
      const matchesYear =
        draftFilters.yearLevel === 'All year levels' ||
        student.yearLevel === draftFilters.yearLevel;
      const matchesStatus =
        draftFilters.status === 'All statuses' || student.status === draftFilters.status;
      return matchesSearch && matchesYear && matchesStatus;
    }).length;
  }, [draftFilters, search, students]);

  const selectedStudent = students.find((student) => student.id === selectedStudentId);

  const subjectsForAccess = useMemo(() => {
    const query = subjectSearch.trim().toLowerCase();
    return enrollments.filter(
      (subject) =>
        !query ||
        subject.title.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query),
    );
  }, [enrollments, subjectSearch]);

  const updateForm = (key, value) => {
    setFormValues((current) => ({ ...current, [key]: value }));
    setFormMessage('');
  };

  const updateEditForm = (key, value) => {
    setEditValues((current) => ({ ...current, [key]: value }));
    setEditMessage('');
  };

  const openStudentDetails = (student) => {
    setSelectedStudentId(student.id);
    setEnrollments([]);
    setEnrollmentsError('');
    setPage('details');
    loadEnrollments(student.id);
  };

  const openEditStudent = () => {
    if (!selectedStudent) return;
    setEditValues({
      studentId: selectedStudent.studentId,
      firstName: selectedStudent.firstName,
      middleName: selectedStudent.middleName,
      lastName: selectedStudent.lastName,
      email: selectedStudent.email || '',
      yearLevel: selectedStudent.yearLevel,
      section: selectedStudent.section,
    });
    setEditMessage('');
    setYearPickerVisible(false);
    setPage('edit');
  };

  const handleSaveStudentEdit = async () => {
    if (!selectedStudent || !editValues) return;
    if (
      !editValues.studentId.trim() ||
      !editValues.firstName.trim() ||
      !editValues.lastName.trim() ||
      !editValues.email.trim() ||
      !editValues.yearLevel
    ) {
      setEditMessage('Complete all required fields to save this student.');
      return;
    }
    if (!/^\d{10}$/.test(editValues.studentId.trim())) {
      setEditMessage('Student ID must be exactly 10 digits.');
      return;
    }
    if (!editValues.email.includes('@')) {
      setEditMessage('Enter a valid email address.');
      return;
    }
    setSavingEdit(true);
    setEditMessage('');
    try {
      const updated = await updatePcStudentAPI(selectedStudent.id, {
        student_id: editValues.studentId,
        first_name: editValues.firstName,
        middle_name: editValues.middleName,
        last_name: editValues.lastName,
        email: editValues.email,
        year_level: editValues.yearLevel,
        section: editValues.section || selectedStudent.section,
      });
      setStudents((current) =>
        current.map((student) => (student.id === selectedStudent.id ? updated : student)),
      );
      setPage('details');
      loadEnrollments(selectedStudent.id);
    } catch (error) {
      setEditMessage(getApiErrorMessage(error, 'Could not save the student.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const openEnrollmentPicker = () => {
    setSubjectSearch('');
    setAccessError('');
    setPage('enroll');
    if (selectedStudent) loadEnrollments(selectedStudent.id);
  };

  const handleToggleAccess = async (subject) => {
    if (!selectedStudent) return;
    setBusySubjectId(subject.subjectId);
    setAccessError('');
    try {
      await setPcSubjectAccessAPI(selectedStudent.id, subject.subjectId, !subject.blocked);
      await loadEnrollments(selectedStudent.id);
    } catch (error) {
      setAccessError(getApiErrorMessage(error, 'Could not update subject access.'));
    } finally {
      setBusySubjectId(null);
    }
  };

  const handleAddStudent = async () => {
    if (
      !formValues.studentId.trim() ||
      !formValues.firstName.trim() ||
      !formValues.lastName.trim() ||
      !formValues.email.trim() ||
      !formValues.yearLevel ||
      !formValues.section
    ) {
      setFormMessage(
        'Complete the student ID, first name, last name, email, year level, and section.',
      );
      return;
    }
    if (!/^\d{10}$/.test(formValues.studentId.trim())) {
      setFormMessage('Student ID must be exactly 10 digits.');
      return;
    }
    if (!formValues.email.includes('@')) {
      setFormMessage('Enter a valid email address.');
      return;
    }
    setSubmitting(true);
    setFormMessage('');
    try {
      await createPcStudentAPI(formValues);
      await loadStudents(true);
      setFormValues({
        studentId: '',
        firstName: '',
        middleName: '',
        lastName: '',
        email: '',
        yearLevel: '',
        section: '',
      });
      setPage('list');
    } catch (error) {
      setFormMessage(getApiErrorMessage(error, 'Could not add the student.'));
    } finally {
      setSubmitting(false);
    }
  };

  const goBackFromFlow = () => {
    if (page === 'details' || page === 'edit' || page === 'enroll') {
      setPage(page === 'details' ? 'list' : 'details');
    } else {
      setPage('list');
    }
  };

  const toggleStatus = async () => {
    if (!selectedStudent) return;
    const nextStatus = selectedStudent.status === 'Active' ? 'inactive' : 'active';
    setSavingEdit(true);
    try {
      const updated = await updatePcStudentAPI(selectedStudent.id, { status: nextStatus });
      setStudents((current) =>
        current.map((student) => (student.id === selectedStudent.id ? updated : student)),
      );
    } catch (error) {
      setEditMessage(getApiErrorMessage(error, 'Could not update the student status.'));
    } finally {
      setSavingEdit(false);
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
                  onRefresh={() => loadStudents(true)}
                  tintColor={colors.blue}
                />
              }
            >
              <Text style={styles.pageTitle}>Students</Text>

              <View style={styles.searchField}>
                <Ionicons name="search-outline" size={18} color={colors.secondary} />
                <TextInput
                  accessibilityLabel="Search name or student ID"
                  autoCapitalize="none"
                  onChangeText={setSearch}
                  placeholder="Search name or student ID"
                  placeholderTextColor={colors.secondary}
                  returnKeyType="search"
                  style={styles.searchInput}
                  value={search}
                />
              </View>

              <View style={styles.listHeading}>
                <Text style={styles.activeCount}>
                  {loading
                    ? 'Loading students…'
                    : `${visibleStudents.length} of ${students.length} students`}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setFormValues({
                      studentId: '',
                      firstName: '',
                      middleName: '',
                      lastName: '',
                      email: '',
                      yearLevel: '',
                      section: '',
                    });
                    setFormMessage('');
                    setYearPickerVisible(false);
                    setPage('add');
                  }}
                  style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
                >
                  <Ionicons name="add" size={18} color={colors.white} />
                  <Text style={styles.addButtonText}>Add student</Text>
                </Pressable>
              </View>

              <View style={styles.actionsRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => router.push('/programchair/PcStudentImport')}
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
                    {filters.yearLevel !== initialFilters.yearLevel ||
                    filters.status !== initialFilters.status ||
                    filters.sortBy !== initialFilters.sortBy
                      ? ' · active'
                      : ''}
                  </Text>
                </Pressable>
              </View>

              {listError ? (
                <View style={styles.inlineError}>
                  <Text style={styles.inlineErrorText}>{listError}</Text>
                  <Pressable accessibilityRole="button" onPress={() => loadStudents(false)}>
                    <Text style={styles.inlineRetryText}>Retry</Text>
                  </Pressable>
                </View>
              ) : null}

              {loading && students.length === 0 ? (
                <ActivityIndicator style={styles.enrollmentLoader} size="small" color={colors.blue} />
              ) : (
                <View style={styles.studentList}>
                  {visibleStudents.map((student) => (
                    <StudentCard
                      key={student.recordKey}
                      student={student}
                      onOpen={() => openStudentDetails(student)}
                    />
                  ))}
                  {!loading && visibleStudents.length === 0 && (
                    <Text style={styles.emptyState}>
                      {students.length === 0
                        ? 'No students in your department yet.'
                        : 'No students match your search or filters.'}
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

        {page === 'details' && selectedStudent && (
          <StudentDetailsPage
            student={selectedStudent}
            enrollments={enrollments}
            enrollmentsLoading={enrollmentsLoading}
            enrollmentsError={enrollmentsError}
            onRetryEnrollments={() => loadEnrollments(selectedStudent.id)}
            onBack={goBackFromFlow}
            onEdit={openEditStudent}
            onAddEnrollment={openEnrollmentPicker}
            onArchive={() => setArchiveVisible(true)}
          />
        )}

        {page === 'edit' && selectedStudent && editValues && (
          <>
            <PageHeader title="Edit student" onBack={goBackFromFlow} />
            <ScrollView
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <TextFormField
                label="Student ID"
                placeholder="Enter 10-digit student ID"
                keyboardType="number-pad"
                value={editValues.studentId}
                onChangeText={(value) => updateEditForm('studentId', value.replace(/[^0-9]/g, ''))}
              />
              <Text style={styles.helperText}>Use the unique 10-digit ID issued by the registrar.</Text>
              <TextFormField
                label="First name"
                placeholder="Enter first name"
                value={editValues.firstName}
                onChangeText={(value) => updateEditForm('firstName', value)}
              />
              <TextFormField
                label="Middle name (optional)"
                placeholder="Enter middle name"
                value={editValues.middleName}
                onChangeText={(value) => updateEditForm('middleName', value)}
              />
              <TextFormField
                label="Last name"
                placeholder="Enter last name"
                value={editValues.lastName}
                onChangeText={(value) => updateEditForm('lastName', value)}
              />
              <TextFormField
                label="Email address"
                placeholder="Enter email address"
                keyboardType="email-address"
                autoCapitalize="none"
                value={editValues.email}
                onChangeText={(value) => updateEditForm('email', value)}
              />
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Year level</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={editValues.yearLevel}
                  accessibilityState={{ expanded: yearPickerVisible }}
                  onPress={() => setYearPickerVisible((current) => !current)}
                  style={styles.selectInput}
                >
                  <Text style={styles.selectInputText}>{editValues.yearLevel}</Text>
                  <Ionicons
                    name={yearPickerVisible ? 'chevron-up' : 'chevron-down'}
                    size={17}
                    color={colors.secondary}
                  />
                </Pressable>
                {yearPickerVisible && (
                  <View style={styles.yearOptions}>
                    {YEAR_LEVELS.map((yearLevel) => (
                      <Pressable
                        key={yearLevel}
                        accessibilityRole="button"
                        onPress={() => {
                          updateEditForm('yearLevel', yearLevel);
                          setYearPickerVisible(false);
                        }}
                        style={styles.yearOption}
                      >
                        <Text style={styles.selectInputText}>{yearLevel}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
              <View style={styles.formField}>
                <Text style={styles.formLabel}>Department</Text>
                <View style={styles.departmentInput}>
                  <Text style={styles.departmentInputText}>Information Technology</Text>
                </View>
                <Text style={styles.helperText}>
                  Update profile details here. Change the status to inactive to pause a
                  student without archiving them.
                </Text>
              </View>
              {editMessage ? <Text style={styles.formMessage}>{editMessage}</Text> : null}
            </ScrollView>
            <View style={styles.flowFooter}>
              <Pressable
                accessibilityRole="button"
                onPress={toggleStatus}
                disabled={savingEdit}
                style={({ pressed }) => [
                  styles.secondaryButton,
                  pressed && styles.pressed,
                ]}
              >
                <Text style={styles.secondaryButtonText}>
                  {selectedStudent.status === 'Active'
                    ? 'Set as inactive'
                    : 'Reactivate student'}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={savingEdit}
                onPress={handleSaveStudentEdit}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && styles.pressed,
                  { marginTop: 8 },
                ]}
              >
                {savingEdit ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.primaryButtonText}>Save changes</Text>
                )}
              </Pressable>
            </View>
          </>
        )}

        {page === 'enroll' && selectedStudent && (
          <EnrollmentPage
            student={selectedStudent}
            subjects={subjectsForAccess}
            search={subjectSearch}
            onBack={goBackFromFlow}
            onSearch={setSubjectSearch}
            onRequestToggle={handleToggleAccess}
            busySubjectId={busySubjectId}
            error={accessError}
          />
        )}

        {page === 'add' && (
          <>
            <PageHeader title="Add student" onBack={goBackFromFlow} />
            <ScrollView
              contentContainerStyle={styles.formContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <TextFormField
                label="Student ID"
                placeholder="e.g. 2026400010"
                keyboardType="number-pad"
                value={formValues.studentId}
                onChangeText={(value) => updateForm('studentId', value.replace(/[^0-9]/g, ''))}
              />
              <Text style={styles.helperText}>Use the unique 10-digit ID issued by the registrar.</Text>
              <TextFormField
                label="First name"
                placeholder="e.g. Jordan"
                value={formValues.firstName}
                onChangeText={(value) => updateForm('firstName', value)}
              />
              <TextFormField
                label="Middle name (optional)"
                placeholder="Enter middle name"
                value={formValues.middleName}
                onChangeText={(value) => updateForm('middleName', value)}
              />
              <TextFormField
                label="Last name"
                placeholder="e.g. Student"
                value={formValues.lastName}
                onChangeText={(value) => updateForm('lastName', value)}
              />
              <TextFormField
                label="Email address"
                placeholder="student@northfield.edu"
                keyboardType="email-address"
                autoCapitalize="none"
                value={formValues.email}
                onChangeText={(value) => updateForm('email', value)}
              />

              <View style={styles.formField}>
                <Text style={styles.formLabel}>Year level</Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={formValues.yearLevel || 'Select year level'}
                  accessibilityState={{ expanded: yearPickerVisible }}
                  onPress={() => setYearPickerVisible((current) => !current)}
                  style={styles.selectInput}
                >
                  <Text
                    style={[
                      styles.selectInputText,
                      !formValues.yearLevel && styles.placeholderText,
                    ]}
                  >
                    {formValues.yearLevel || 'Select year level'}
                  </Text>
                  <Ionicons
                    name={yearPickerVisible ? 'chevron-up' : 'chevron-down'}
                    size={17}
                    color={colors.secondary}
                  />
                </Pressable>
                {yearPickerVisible && (
                  <View style={styles.yearOptions}>
                    {YEAR_LEVELS.map((yearLevel) => (
                      <Pressable
                        key={yearLevel}
                        accessibilityRole="button"
                        onPress={() => {
                          updateForm('yearLevel', yearLevel);
                          updateForm('section', '');
                          setYearPickerVisible(false);
                        }}
                        style={styles.yearOption}
                      >
                        <Text style={styles.selectInputText}>{yearLevel}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>

              <View style={styles.formField}>
                <Text style={styles.formLabel}>Section</Text>
                <View style={styles.sectionRow}>
                  {availableSections.length === 0 ? (
                    <Text style={styles.helperText}>
                      {formValues.yearLevel
                        ? 'No sections are configured for this year level.'
                        : 'Select a year level to see its sections.'}
                    </Text>
                  ) : (
                    availableSections.map((section) => {
                      const active = formValues.section === section;
                      return (
                        <Pressable
                          key={section}
                          accessibilityRole="button"
                          accessibilityState={{ selected: active }}
                          onPress={() => updateForm('section', section)}
                          style={[styles.sectionChip, active && styles.sectionChipActive]}
                        >
                          <Text
                            style={[
                              styles.sectionChipText,
                              active && styles.sectionChipTextActive,
                            ]}
                          >
                            {section}
                          </Text>
                        </Pressable>
                      );
                    })
                  )}
                </View>
              </View>

              <View style={styles.formField}>
                <Text style={styles.formLabel}>Department</Text>
                <View style={styles.departmentInput}>
                  <Text style={styles.departmentInputText}>Information Technology</Text>
                </View>
                <Text style={styles.helperText}>
                  The department and school year are assigned automatically from your account
                  and Settings.
                </Text>
              </View>
              {formMessage ? <Text style={styles.formMessage}>{formMessage}</Text> : null}
            </ScrollView>
            <View style={styles.flowFooter}>
              <Pressable
                accessibilityRole="button"
                disabled={submitting}
                onPress={handleAddStudent}
                style={({ pressed }) => [
                  styles.primaryButton,
                  (pressed || submitting) && styles.pressed,
                ]}
              >
                {submitting ? (
                  <ActivityIndicator size="small" color={colors.white} />
                ) : (
                  <Text style={styles.primaryButtonText}>Add student</Text>
                )}
              </Pressable>
            </View>
          </>
        )}

        {archiveVisible && selectedStudent && (
          <ConfirmationDialog
            title="Archive is managed by the super admin"
            description={`${selectedStudent.name} (${selectedStudent.studentId}) can only be archived or restored from the super admin archive screen. Program chairs can set a student inactive instead.`}
            icon="archive-outline"
            infoOnly
            onCancel={() => setArchiveVisible(false)}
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
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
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
  listHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 9,
    marginBottom: 0,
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
  studentList: {
    gap: 9,
  },
  studentCard: {
    minHeight: 61,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 15,
    backgroundColor: colors.white,
  },
  studentOpenButton: {
    width: 30,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 5,
  },
  studentDetails: {
    flex: 1,
    minWidth: 0,
  },
  studentName: {
    color: colors.text,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '700',
  },
  studentMeta: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 1,
  },
  studentFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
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
  studentDepartment: {
    flex: 1,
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
  profileStudentId: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '600',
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
  editStudentButton: {
    minHeight: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    marginTop: 7,
  },
  editStudentButtonText: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '600',
  },
  enrollmentHeading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 11,
  },
  enrollmentTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  addEnrollmentButton: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 9,
    borderRadius: 9,
    backgroundColor: colors.blue,
  },
  addEnrollmentButtonText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '700',
  },
  semesterLabel: {
    color: colors.secondary,
    fontSize: 9,
    marginTop: 6,
    marginBottom: 7,
  },
  enrollmentList: {
    gap: 8,
  },
  enrollmentCard: {
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  enrollmentCopy: {
    flex: 1,
  },
  subjectCode: {
    color: colors.blue,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '600',
  },
  subjectTitle: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  subjectInstructor: {
    color: colors.secondary,
    fontSize: 8,
    lineHeight: 11,
    marginTop: 2,
  },
  removeEnrollmentButton: {
    width: 32,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 5,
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
  enrollmentPageContent: {
    paddingHorizontal: 13,
    paddingTop: 7,
    paddingBottom: 12,
  },
  enrollmentStudentName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  enrollmentSubtitle: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 5,
  },
  subjectSearchField: {
    height: 39,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: colors.white,
    marginTop: 9,
  },
  subjectSearchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 10,
    paddingVertical: 0,
  },
  availableSubjectList: {
    gap: 8,
    marginTop: 9,
  },
  availableSubjectCard: {
    minHeight: 53,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 9,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  availableSubjectCopy: {
    flex: 1,
  },
  availableSubjectCode: {
    color: colors.blue,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '600',
  },
  availableSubjectName: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: '700',
    marginTop: 2,
  },
  availableSubjectInstructor: {
    color: colors.secondary,
    fontSize: 8,
    lineHeight: 11,
    marginTop: 2,
  },
  alreadyEnrolledNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 13,
  },
  alreadyEnrolledText: {
    flex: 1,
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 13,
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
  archiveReasonField: {
    marginTop: 9,
  },
  archiveReasonLabel: {
    color: colors.text,
    fontSize: 9,
    fontWeight: '600',
    marginBottom: 4,
  },
  archiveReasonSelect: {
    minHeight: 35,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 9,
    borderRadius: 8,
    backgroundColor: '#F3F6FA',
  },
  archiveReasonText: {
    color: colors.text,
    fontSize: 10,
  },
  archiveReasonOptions: {
    position: 'absolute',
    top: 54,
    left: 0,
    right: 0,
    zIndex: 5,
    elevation: 5,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    backgroundColor: colors.white,
  },
  archiveReasonOption: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 9,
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
  showStudentsButton: {
    flex: 1.15,
    minHeight: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.blue,
  },
  showStudentsButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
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
  helperText: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 13,
    marginTop: 4,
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
  importContent: {
    paddingHorizontal: 13,
    paddingTop: 8,
    paddingBottom: 14,
  },
  stepHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  stepText: {
    color: colors.blue,
    fontSize: 9,
    fontWeight: '700',
  },
  stepAction: {
    color: colors.secondary,
    fontSize: 9,
  },
  progressTrack: {
    height: 2,
    backgroundColor: colors.border,
    marginTop: 8,
    marginBottom: 11,
  },
  progressFill: {
    width: '34%',
    height: 2,
    backgroundColor: colors.blue,
  },
  progressHalf: {
    width: '67%',
  },
  importHeading: {
    color: colors.text,
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '700',
  },
  importDescription: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
    marginBottom: 10,
  },
  fileCard: {
    alignItems: 'center',
    padding: 11,
    borderRadius: 13,
    backgroundColor: colors.white,
  },
  fileTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 6,
  },
  fileHint: {
    color: colors.secondary,
    fontSize: 9,
    marginTop: 4,
  },
  requiredCard: {
    padding: 11,
    borderRadius: 13,
    backgroundColor: colors.white,
    marginTop: 8,
  },
  requiredTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  requiredColumns: {
    color: colors.text,
    fontSize: 9,
    marginTop: 6,
  },
  templateButton: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    borderRadius: 8,
    backgroundColor: '#F3F6FA',
    marginTop: 8,
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 10,
    fontWeight: '600',
  },
  templateMessage: {
    color: colors.secondary,
    fontSize: 9,
    textAlign: 'center',
    marginTop: 5,
  },
  importNote: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 13,
    marginTop: 9,
  },
  disabledButton: {
    backgroundColor: '#E4EAF2',
  },
  disabledButtonText: {
    color: colors.secondary,
    fontSize: 12,
  },
  fileNameCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    padding: 11,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  fileNameCopy: {
    flex: 1,
  },
  fileName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  readyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: '#DDF5E9',
    marginTop: 9,
  },
  readyTitle: {
    color: '#176B4A',
    fontSize: 10,
    fontWeight: '700',
  },
  readyDescription: {
    color: '#176B4A',
    fontSize: 9,
    marginTop: 2,
  },
  previewTitle: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 7,
  },
  previewCard: {
    padding: 10,
    borderRadius: 11,
    backgroundColor: colors.white,
    marginBottom: 7,
  },
  previewName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: '700',
  },
  previewMeta: {
    color: colors.secondary,
    fontSize: 9,
    marginTop: 3,
  },
  importCompleteContent: {
    flex: 1,
    paddingHorizontal: 13,
    paddingTop: 6,
  },
  completeCard: {
    alignItems: 'center',
    padding: 15,
    borderRadius: 14,
    backgroundColor: colors.white,
  },
  completeIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 21,
    backgroundColor: '#DDF5E9',
  },
  completeTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 8,
  },
  completeDescription: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 15,
    textAlign: 'center',
    marginTop: 5,
  },
  importSummary: {
    padding: 11,
    borderRadius: 12,
    backgroundColor: colors.white,
    marginTop: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginVertical: 3,
  },
  summaryLabel: {
    color: colors.secondary,
    fontSize: 9,
  },
  summaryValue: {
    color: colors.text,
    fontSize: 9,
    fontWeight: '600',
  },
  nextStep: {
    flexDirection: 'row',
    gap: 7,
    marginTop: 15,
  },
  nextStepCopy: {
    flex: 1,
  },
  nextStepTitle: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '700',
  },
  nextStepDescription: {
    color: colors.secondary,
    fontSize: 9,
    marginTop: 3,
  },
  inactiveBadge: {
    backgroundColor: '#EEF2F7',
  },
  inactiveBadgeText: {
    color: colors.secondary,
  },
  blockedBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: colors.blockedBackground,
  },
  blockedBadgeText: {
    color: colors.blockedText,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '600',
  },
  accessBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 7,
    backgroundColor: colors.activeBackground,
  },
  accessBadgeText: {
    color: colors.activeText,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '600',
  },
  enrollmentLoader: {
    paddingVertical: 22,
  },
  inlineError: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: '#FFF0F1',
    marginBottom: 9,
  },
  inlineErrorText: {
    flex: 1,
    color: '#B4233A',
    fontSize: 10,
    lineHeight: 14,
  },
  inlineRetryText: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '700',
  },
  sectionRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 7,
  },
  sectionChip: {
    minWidth: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 9,
    backgroundColor: colors.white,
  },
  sectionChipActive: {
    backgroundColor: colors.blue,
  },
  sectionChipText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  sectionChipTextActive: {
    color: colors.white,
  },
});
