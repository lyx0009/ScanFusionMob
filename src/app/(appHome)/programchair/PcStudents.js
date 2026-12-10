import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const colors = {
  background: '#F1F4F9',
  text: '#172A45',
  secondary: '#68778C',
  blue: '#2D63D8',
  border: '#E1E7EF',
  white: '#FFFFFF',
  activeBackground: '#DDF5E9',
  activeText: '#167552',
};

const initialFilters = {
  yearLevel: 'All year levels',
  enrolledSubject: 'All subjects',
  sortBy: 'Name · A to Z',
};

const filterFields = [
  {
    key: 'yearLevel',
    label: 'Year level',
    options: ['All year levels', '1st year', '2nd year', '3rd year', '4th year'],
  },
  {
    key: 'enrolledSubject',
    label: 'Enrolled subject',
    options: ['All subjects', 'Data Structures', 'Database Management', 'Object-Oriented Programming'],
  },
  {
    key: 'sortBy',
    label: 'Sort by',
    options: ['Name · A to Z', 'Name · Z to A', 'Year level'],
  },
];

const initialStudents = [
  {
    name: 'Alyssa Mendoza',
    id: '2024-00182',
    email: 'alyssa.mendoza@northfield.edu',
    yearLevel: '2nd year',
    department: 'BS Information Technology',
    status: 'Active',
    subjects: [
      {
        code: 'IT 201',
        title: 'Data Structures',
        instructor: 'Dr. Maria Dela Cruz',
        units: 3,
      },
      {
        code: 'IT 202',
        title: 'Database Management',
        instructor: 'Prof. James Garcia',
        units: 3,
      },
    ],
  },
  {
    name: 'Gabriel Santos',
    id: '2023-00417',
    yearLevel: '3rd year',
    department: 'BS Information Technology',
    status: 'Active',
    email: '',
    subjects: [],
  },
  {
    name: 'Isabella Cruz',
    id: '2025-00316',
    yearLevel: '1st year',
    department: 'BS Information Technology',
    status: 'Active',
    email: '',
    subjects: [],
  },
  {
    name: 'Noah Reyes',
    id: '2024-00205',
    yearLevel: '2nd year',
    department: 'BS Information Technology',
    status: 'Active',
    email: '',
    subjects: [],
  },
];

const previewStudents = [
  { name: 'Sofia Ramirez', id: '2026-00421', yearLevel: '1st year' },
  { name: 'Liam Navarro', id: '2026-00422', yearLevel: '1st year' },
  { name: 'Chloe Aquino', id: '2026-00423', yearLevel: '1st year' },
];

const availableSubjects = [
  {
    code: 'IT 203',
    name: 'Object-Oriented Programming',
    instructor: 'Instructor not assigned',
    units: 3,
  },
  {
    code: 'IT 204',
    name: 'Web Development',
    instructor: 'Prof. Elena Torres',
    units: 3,
  },
  {
    code: 'GE 104',
    name: 'Science, Technology and Society',
    instructor: 'Prof. Rafael Lim',
    units: 3,
  },
];

const archiveReasons = ['Transferred', 'Graduated', 'Withdrawn', 'Other'];

const navigationItems = [
  { label: 'Home', icon: 'home-outline', route: '/programchair/ProgramChairDashboard' },
  { label: 'Students', icon: 'people-outline', route: '/programchair/PcStudents', active: true },
  { label: 'Subjects', icon: 'book-outline', route: '/programchair/PcSubjects' },
  { label: 'Archive', icon: 'archive-outline', route: '/programchair/PcArchive' },
];

function StudentCard({ student, onOpen }) {
  return (
    <View style={styles.studentCard}>
      <View style={styles.studentDetails}>
        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentMeta}>
          {student.id} · {student.yearLevel}
        </Text>
        <View style={styles.studentFooter}>
          <View style={styles.activeBadge}>
            <Text style={styles.activeBadgeText}>{student.status}</Text>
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
            onPress={onReset}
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
  onBack,
  onEdit,
  onAddEnrollment,
  onRemoveEnrollment,
  onArchive,
}) {
  return (
    <>
      <PageHeader title="Student details" onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.detailContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.profileCard}>
          <View style={styles.profileTopRow}>
            <Text style={styles.profileStudentId}>{student.id}</Text>
            <View style={styles.activeBadge}>
              <Text style={styles.activeBadgeText}>{student.status}</Text>
            </View>
          </View>
          <Text style={styles.profileName}>{student.name}</Text>
          <Text style={styles.profilePlacement}>
            {student.department} · {student.yearLevel}
          </Text>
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
          <Text style={styles.enrollmentTitle}>Enrollments ({student.subjects.length})</Text>
          <Pressable
            accessibilityRole="button"
            onPress={onAddEnrollment}
            style={styles.addEnrollmentButton}
          >
            <Ionicons name="add" size={17} color={colors.white} />
            <Text style={styles.addEnrollmentButtonText}>Add</Text>
          </Pressable>
        </View>
        <Text style={styles.semesterLabel}>1st semester · AY 2026–2027</Text>

        <View style={styles.enrollmentList}>
          {student.subjects.map((subject) => (
            <View key={subject.code} style={styles.enrollmentCard}>
              <View style={styles.enrollmentCopy}>
                <Text style={styles.subjectCode}>
                  {subject.code} · {subject.units} units
                </Text>
                <Text style={styles.subjectTitle}>{subject.title}</Text>
                <Text style={styles.subjectInstructor}>{subject.instructor}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Remove ${subject.title} enrollment`}
                onPress={() => onRemoveEnrollment(subject)}
                style={styles.removeEnrollmentButton}
              >
                <Ionicons name="close" size={17} color="#B4233A" />
              </Pressable>
            </View>
          ))}
          {student.subjects.length === 0 && (
            <Text style={styles.emptyState}>No subjects are enrolled yet.</Text>
          )}
        </View>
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
  selectedSubjectCodes,
  onBack,
  onSearch,
  onToggleSubject,
  onEnroll,
}) {
  const alreadyEnrolled = student.subjects.map((subject) => subject.code).join(' and ');

  return (
    <>
      <PageHeader title="Enroll in subjects" onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.enrollmentPageContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.enrollmentStudentName}>{student.name}</Text>
        <Text style={styles.enrollmentSubtitle}>
          Select subjects for 1st semester · AY 2026–2027.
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

        <View style={styles.availableSubjectList}>
          {subjects.map((subject) => {
            const selected = selectedSubjectCodes.includes(subject.code);
            return (
              <Pressable
                key={subject.code}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                onPress={() => onToggleSubject(subject.code)}
                style={styles.availableSubjectCard}
              >
                <Ionicons
                  name={selected ? 'checkbox' : 'square-outline'}
                  size={18}
                  color={selected ? colors.blue : colors.secondary}
                />
                <View style={styles.availableSubjectCopy}>
                  <Text style={styles.availableSubjectCode}>
                    {subject.code} · {subject.units} units
                  </Text>
                  <Text style={styles.availableSubjectName}>{subject.name}</Text>
                  <Text style={styles.availableSubjectInstructor}>{subject.instructor}</Text>
                </View>
              </Pressable>
            );
          })}
          {subjects.length === 0 && (
            <Text style={styles.emptyState}>No available subjects match your search.</Text>
          )}
        </View>

        {alreadyEnrolled ? (
          <View style={styles.alreadyEnrolledNote}>
            <Ionicons name="information-circle-outline" size={16} color={colors.blue} />
            <Text style={styles.alreadyEnrolledText}>
              {alreadyEnrolled} {student.subjects.length === 1 ? 'is' : 'are'} already enrolled
              and {student.subjects.length === 1 ? 'is' : 'are'} hidden from this list.
            </Text>
          </View>
        ) : null}
      </ScrollView>
      <View style={styles.flowFooter}>
        <Pressable
          accessibilityRole="button"
          disabled={selectedSubjectCodes.length === 0}
          onPress={onEnroll}
          style={[
            styles.primaryButton,
            selectedSubjectCodes.length === 0 && styles.disabledButton,
          ]}
        >
          <Text
            style={[
              styles.primaryButtonText,
              selectedSubjectCodes.length === 0 && styles.disabledButtonText,
            ]}
          >
            Enroll in {selectedSubjectCodes.length} subject
            {selectedSubjectCodes.length === 1 ? '' : 's'}
          </Text>
        </Pressable>
      </View>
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
            <Ionicons
              name={confirmLabel === 'Archive student' ? 'archive-outline' : 'close'}
              size={20}
              color="#B4233A"
            />
          </View>
          <Text style={styles.confirmationTitle}>{title}</Text>
          <Text style={styles.confirmationDescription}>{description}</Text>
          {children}
          <Pressable
            accessibilityRole="button"
            onPress={onConfirm}
            style={styles.dangerButton}
          >
            <Text style={styles.dangerButtonText}>{confirmLabel}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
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

export default function PcStudents() {
  const [page, setPage] = useState('list');
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState(initialStudents);
  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [subjectToRemove, setSubjectToRemove] = useState(null);
  const [archiveVisible, setArchiveVisible] = useState(false);
  const [archiveReason, setArchiveReason] = useState('Transferred');
  const [archiveReasonOpen, setArchiveReasonOpen] = useState(false);
  const [editValues, setEditValues] = useState(null);
  const [editMessage, setEditMessage] = useState('');
  const [subjectSearch, setSubjectSearch] = useState('');
  const [selectedSubjectCodes, setSelectedSubjectCodes] = useState([]);
  const [activeCount, setActiveCount] = useState(248);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [templateMessage, setTemplateMessage] = useState('');
  const [yearPickerVisible, setYearPickerVisible] = useState(false);
  const [formValues, setFormValues] = useState({
    id: '',
    name: '',
    email: '',
    yearLevel: '',
  });
  const [formMessage, setFormMessage] = useState('');

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = students.filter((student) => {
      const matchesSearch =
        !query ||
        student.name.toLowerCase().includes(query) ||
        student.id.toLowerCase().includes(query);
      const matchesYear =
        filters.yearLevel === 'All year levels' ||
        student.yearLevel === filters.yearLevel;
      const matchesSubject =
        filters.enrolledSubject === 'All subjects' ||
        student.subjects?.some((subject) => subject.title === filters.enrolledSubject);

      return matchesSearch && matchesYear && matchesSubject;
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

  const selectedStudent = students.find((student) => student.id === selectedStudentId);
  const subjectsToEnroll = useMemo(() => {
    const query = subjectSearch.trim().toLowerCase();
    return availableSubjects.filter((subject) => {
      const alreadyEnrolled = selectedStudent?.subjects.some(
        (enrollment) => enrollment.code === subject.code,
      );
      const matchesSearch =
        !query ||
        subject.name.toLowerCase().includes(query) ||
        subject.code.toLowerCase().includes(query);
      return !alreadyEnrolled && matchesSearch;
    });
  }, [selectedStudent, subjectSearch]);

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
    setPage('details');
  };

  const openEditStudent = () => {
    if (!selectedStudent) return;
    setEditValues({
      id: selectedStudent.id,
      name: selectedStudent.name,
      email: selectedStudent.email || '',
      yearLevel: selectedStudent.yearLevel,
    });
    setEditMessage('');
    setYearPickerVisible(false);
    setPage('edit');
  };

  const handleSaveStudentEdit = () => {
    if (!selectedStudent || !editValues) return;
    if (!editValues.id.trim() || !editValues.name.trim() || !editValues.email.trim()) {
      setEditMessage('Complete all required fields to save this student.');
      return;
    }
    if (!editValues.email.includes('@')) {
      setEditMessage('Enter a valid email address.');
      return;
    }
    if (
      students.some(
        (student) =>
          student.id !== selectedStudent.id && student.id === editValues.id.trim(),
      )
    ) {
      setEditMessage('A student with this ID already exists.');
      return;
    }

    const updatedStudent = {
      ...selectedStudent,
      id: editValues.id.trim(),
      name: editValues.name.trim(),
      email: editValues.email.trim(),
      yearLevel: editValues.yearLevel,
    };
    setStudents((current) =>
      current.map((student) =>
        student.id === selectedStudent.id ? updatedStudent : student,
      ),
    );
    setSelectedStudentId(updatedStudent.id);
    setPage('details');
  };

  const openEnrollmentPicker = () => {
    setSelectedSubjectCodes(['IT 203']);
    setSubjectSearch('');
    setPage('enroll');
  };

  const toggleSubjectSelection = (subjectCode) => {
    setSelectedSubjectCodes((current) =>
      current.includes(subjectCode)
        ? current.filter((code) => code !== subjectCode)
        : [...current, subjectCode],
    );
  };

  const handleEnrollSubjects = () => {
    if (!selectedStudent || selectedSubjectCodes.length === 0) return;
    const newEnrollments = availableSubjects
      .filter((subject) => selectedSubjectCodes.includes(subject.code))
      .map((subject) => ({
        code: subject.code,
        title: subject.name,
        instructor: subject.instructor,
        units: subject.units,
      }));
    setStudents((current) =>
      current.map((student) =>
        student.id === selectedStudent.id
          ? { ...student, subjects: [...student.subjects, ...newEnrollments] }
          : student,
      ),
    );
    setPage('details');
  };

  const handleRemoveEnrollment = () => {
    if (!selectedStudent || !subjectToRemove) return;
    setStudents((current) =>
      current.map((student) =>
        student.id === selectedStudent.id
          ? {
              ...student,
              subjects: student.subjects.filter(
                (subject) => subject.code !== subjectToRemove.code,
              ),
            }
          : student,
      ),
    );
    setSubjectToRemove(null);
  };

  const handleArchiveStudent = () => {
    if (!selectedStudent) return;
    setStudents((current) =>
      current.filter((student) => student.id !== selectedStudent.id),
    );
    setActiveCount((current) => Math.max(0, current - 1));
    setArchiveVisible(false);
    setArchiveReasonOpen(false);
    setSelectedStudentId(null);
    setPage('list');
  };

  const handleAddStudent = () => {
    if (!formValues.id.trim() || !formValues.name.trim() || !formValues.email.trim() || !formValues.yearLevel) {
      setFormMessage('Complete all required fields to add the student.');
      return;
    }
    if (!formValues.email.includes('@')) {
      setFormMessage('Enter a valid email address.');
      return;
    }
    if (students.some((student) => student.id === formValues.id.trim())) {
      setFormMessage('A student with this ID already exists.');
      return;
    }

    setStudents((current) => [
      {
        name: formValues.name.trim(),
        id: formValues.id.trim(),
        yearLevel: formValues.yearLevel,
        email: formValues.email.trim(),
        department: 'BS Information Technology',
        status: 'Active',
        subjects: [],
      },
      ...current,
    ]);
    setActiveCount((current) => current + 1);
    setFormValues({ id: '', name: '', email: '', yearLevel: '' });
    setPage('list');
  };

  const startImport = () => {
    setPage('import-select');
  };

  const goBackFromFlow = () => {
    if (page === 'import-review') {
      setPage('import-select');
    } else if (page === 'details' || page === 'edit' || page === 'enroll') {
      setPage(page === 'details' ? 'list' : 'details');
    } else {
      setPage('list');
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

              <View style={styles.actionsRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={startImport}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
                >
                  <Ionicons name="download-outline" size={16} color={colors.blue} />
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
                  <Text style={styles.secondaryButtonText}>Filters</Text>
                </Pressable>
              </View>

              <View style={styles.listHeading}>
                <Text style={styles.activeCount}>{activeCount} active students</Text>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setPage('add')}
                  style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
                >
                  <Ionicons name="add" size={18} color={colors.white} />
                  <Text style={styles.addButtonText}>Add student</Text>
                </Pressable>
              </View>

              <View style={styles.studentList}>
                {visibleStudents.map((student) => (
                  <StudentCard
                    key={student.id}
                    student={student}
                    onOpen={() => openStudentDetails(student)}
                  />
                ))}
                {visibleStudents.length === 0 && (
                  <Text style={styles.emptyState}>No students match your search or filters.</Text>
                )}
              </View>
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
                activeCount={activeCount}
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
            onBack={goBackFromFlow}
            onEdit={openEditStudent}
            onAddEnrollment={openEnrollmentPicker}
            onRemoveEnrollment={setSubjectToRemove}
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
                placeholder="Enter student ID"
                value={editValues.id}
                onChangeText={(value) => updateEditForm('id', value)}
              />
              <Text style={styles.helperText}>Use the unique ID issued by the registrar.</Text>
              <TextFormField
                label="Full name"
                placeholder="Enter full name"
                value={editValues.name}
                onChangeText={(value) => updateEditForm('name', value)}
              />
              <TextFormField
                label="Email address"
                placeholder="Enter email address"
                keyboardType="email-address"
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
                  <Ionicons name="chevron-down" size={17} color={colors.secondary} />
                </Pressable>
                {yearPickerVisible && (
                  <View style={styles.yearOptions}>
                    {['1st year', '2nd year', '3rd year', '4th year'].map((yearLevel) => (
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
                  Update profile details here. Manage subjects from the student’s enrollments.
                </Text>
              </View>
              {editMessage ? <Text style={styles.formMessage}>{editMessage}</Text> : null}
            </ScrollView>
            <View style={styles.flowFooter}>
              <Pressable
                accessibilityRole="button"
                onPress={handleSaveStudentEdit}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryButtonText}>Save changes</Text>
              </Pressable>
            </View>
          </>
        )}

        {page === 'enroll' && selectedStudent && (
          <EnrollmentPage
            student={selectedStudent}
            subjects={subjectsToEnroll}
            search={subjectSearch}
            selectedSubjectCodes={selectedSubjectCodes}
            onBack={goBackFromFlow}
            onSearch={setSubjectSearch}
            onToggleSubject={toggleSubjectSelection}
            onEnroll={handleEnrollSubjects}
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
                placeholder="e.g. 2026-00421"
                value={formValues.id}
                onChangeText={(value) => updateForm('id', value)}
              />
              <Text style={styles.helperText}>Use the unique ID issued by the registrar.</Text>
              <TextFormField
                label="Full name"
                placeholder="e.g. Sofia Ramirez"
                value={formValues.name}
                onChangeText={(value) => updateForm('name', value)}
              />
              <TextFormField
                label="Email address"
                placeholder="student@northfield.edu"
                keyboardType="email-address"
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
                  <Ionicons name="chevron-down" size={17} color={colors.secondary} />
                </Pressable>
                {yearPickerVisible && (
                  <View style={styles.yearOptions}>
                    {['1st year', '2nd year', '3rd year', '4th year'].map((yearLevel) => (
                      <Pressable
                        key={yearLevel}
                        accessibilityRole="button"
                        onPress={() => {
                          updateForm('yearLevel', yearLevel);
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
                  You can enroll this student in subjects after saving.
                </Text>
              </View>
              {formMessage ? <Text style={styles.formMessage}>{formMessage}</Text> : null}
            </ScrollView>
            <View style={styles.flowFooter}>
              <Pressable
                accessibilityRole="button"
                onPress={handleAddStudent}
                style={({ pressed }) => [styles.primaryButton, pressed && styles.pressed]}
              >
                <Text style={styles.primaryButtonText}>Add student</Text>
              </Pressable>
            </View>
          </>
        )}

        {(page === 'import-select' || page === 'import-review' || page === 'import-complete') && (
          <ImportFlow
            page={page}
            activeCount={activeCount}
            templateMessage={templateMessage}
            onDownloadTemplate={() =>
              setTemplateMessage('Template download is not connected yet.')
            }
            onBack={goBackFromFlow}
            onChooseFile={() => setPage('import-review')}
            onImport={() => {
              setActiveCount((current) => current + 24);
              setStudents((current) => {
                const existingIds = new Set(current.map((student) => student.id));
                const importedStudents = previewStudents
                  .filter((student) => !existingIds.has(student.id))
                  .map((student) => ({
                    ...student,
                    department: 'BS Information Technology',
                    status: 'Active',
                    subjects: [],
                  }));
                return [...importedStudents, ...current];
              });
              setPage('import-complete');
            }}
            onViewStudents={() => setPage('list')}
          />
        )}

        {subjectToRemove && selectedStudent && (
          <ConfirmationDialog
            title="Remove enrollment?"
            description={`Remove ${selectedStudent.name} from ${subjectToRemove.code} · ${subjectToRemove.title}? Their profile and other enrollments will stay unchanged.`}
            confirmLabel="Remove enrollment"
            onConfirm={handleRemoveEnrollment}
            onCancel={() => setSubjectToRemove(null)}
          />
        )}

        {archiveVisible && selectedStudent && (
          <ConfirmationDialog
            title={`Archive ${selectedStudent.name.split(' ')[0]}?`}
            description={`${selectedStudent.name} (${selectedStudent.id}) will leave the active list. Their profile and enrollments will be kept in the read-only archive.`}
            confirmLabel="Archive student"
            onConfirm={handleArchiveStudent}
            onCancel={() => {
              setArchiveVisible(false);
              setArchiveReasonOpen(false);
            }}
          >
            <View style={styles.archiveReasonField}>
              <Text style={styles.archiveReasonLabel}>Archive reason</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Archive reason: ${archiveReason}`}
                accessibilityState={{ expanded: archiveReasonOpen }}
                onPress={() => setArchiveReasonOpen((current) => !current)}
                style={styles.archiveReasonSelect}
              >
                <Text style={styles.archiveReasonText}>{archiveReason}</Text>
                <Ionicons
                  name={archiveReasonOpen ? 'chevron-up' : 'chevron-down'}
                  size={16}
                  color={colors.secondary}
                />
              </Pressable>
              {archiveReasonOpen && (
                <View style={styles.archiveReasonOptions}>
                  {archiveReasons.map((reason) => (
                    <Pressable
                      key={reason}
                      accessibilityRole="button"
                      onPress={() => {
                        setArchiveReason(reason);
                        setArchiveReasonOpen(false);
                      }}
                      style={styles.archiveReasonOption}
                    >
                      <Text style={styles.archiveReasonText}>{reason}</Text>
                    </Pressable>
                  ))}
                </View>
              )}
            </View>
          </ConfirmationDialog>
        )}
      </View>
    </SafeAreaView>
  );
}

function ImportFlow({
  page,
  activeCount,
  templateMessage,
  onDownloadTemplate,
  onBack,
  onChooseFile,
  onImport,
  onViewStudents,
}) {
  if (page === 'import-complete') {
    return (
      <>
        <PageHeader title="Import complete" onBack={onBack} />
        <View style={styles.importCompleteContent}>
          <View style={styles.completeCard}>
            <View style={styles.completeIcon}>
              <Ionicons name="checkmark" size={25} color="#16845A" />
            </View>
            <Text style={styles.completeTitle}>24 students added</Text>
            <Text style={styles.completeDescription}>
              Your import is complete. All 24 students are now active in your department.
            </Text>
          </View>
          <View style={styles.importSummary}>
            <SummaryRow label="Imported" value="24 students" />
            <SummaryRow label="Skipped" value="0 rows" />
            <SummaryRow label="Department" value="Information Technology" />
          </View>
          <View style={styles.nextStep}>
            <Ionicons name="information-circle-outline" size={18} color={colors.blue} />
            <View style={styles.nextStepCopy}>
              <Text style={styles.nextStepTitle}>Next: add subject enrollments</Text>
              <Text style={styles.nextStepDescription}>
                Open a student to assign their subjects.
              </Text>
            </View>
          </View>
          <View style={styles.flowFooter}>
            <Pressable
              accessibilityRole="button"
              onPress={onViewStudents}
              style={styles.primaryButton}
            >
              <Text style={styles.primaryButtonText}>View {activeCount} students</Text>
            </Pressable>
          </View>
        </View>
      </>
    );
  }

  return (
    <>
      <PageHeader title={page === 'import-select' ? 'Import students' : 'Review import'} onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.importContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.stepHeader}>
          <Text style={styles.stepText}>STEP {page === 'import-select' ? '1' : '2'} OF 3</Text>
          <Text style={styles.stepAction}>
            {page === 'import-select' ? 'Choose a file' : 'Review students'}
          </Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, page === 'import-review' && styles.progressHalf]} />
        </View>

        {page === 'import-select' ? (
          <>
            <Text style={styles.importHeading}>Bring your student list.</Text>
            <Text style={styles.importDescription}>
              Add students to Information Technology using a CSV file. Existing records will not be
              overwritten.
            </Text>
            <View style={styles.fileCard}>
              <Ionicons name="document-text-outline" size={25} color={colors.blue} />
              <Text style={styles.fileTitle}>Select a CSV from your device</Text>
              <Text style={styles.fileHint}>CSV only · up to 5 MB / 1,000 rows</Text>
              <Pressable
                accessibilityRole="button"
                onPress={onChooseFile}
                style={styles.primaryButton}
              >
                <Ionicons name="cloud-upload-outline" size={17} color={colors.white} />
                <Text style={styles.primaryButtonText}>Choose a file</Text>
              </Pressable>
            </View>
            <View style={styles.requiredCard}>
              <Text style={styles.requiredTitle}>Required columns</Text>
              <Text style={styles.requiredColumns}>student_id, full_name, email, year_level</Text>
              <Text style={styles.helperText}>
                Year level must be 1–4. Student IDs and email addresses must be unique.
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={onDownloadTemplate}
                style={styles.templateButton}
              >
                <Ionicons name="download-outline" size={15} color={colors.blue} />
                <Text style={styles.templateButtonText}>Download CSV template</Text>
              </Pressable>
              {templateMessage ? (
                <Text style={styles.templateMessage}>{templateMessage}</Text>
              ) : null}
            </View>
            <Text style={styles.importNote}>
              Department is assigned automatically. Subjects are managed after import.
            </Text>
            <View style={styles.flowFooter}>
              <Pressable disabled style={[styles.primaryButton, styles.disabledButton]}>
                <Text style={styles.disabledButtonText}>Review file</Text>
              </Pressable>
            </View>
          </>
        ) : (
          <>
            <View style={styles.fileNameCard}>
              <Ionicons name="document-text-outline" size={20} color={colors.blue} />
              <View style={styles.fileNameCopy}>
                <Text style={styles.fileName}>it_students_2026.csv</Text>
                <Text style={styles.fileHint}>24 students · 6.2 KB</Text>
              </View>
            </View>
            <View style={styles.readyNotice}>
              <Ionicons name="checkmark-circle" size={18} color="#16845A" />
              <View>
                <Text style={styles.readyTitle}>All 24 rows are ready</Text>
                <Text style={styles.readyDescription}>No duplicates or missing fields found.</Text>
              </View>
            </View>
            <Text style={styles.previewTitle}>Preview · first 3 students</Text>
            {previewStudents.map((student) => (
              <View key={student.id} style={styles.previewCard}>
                <Text style={styles.previewName}>{student.name}</Text>
                <Text style={styles.previewMeta}>
                  {student.id} · {student.yearLevel}
                </Text>
              </View>
            ))}
            <Text style={styles.importNote}>
              24 new students will be added to Information Technology. Nothing is imported until
              you confirm.
            </Text>
            <View style={styles.flowFooter}>
              <Pressable
                accessibilityRole="button"
                onPress={onImport}
                style={styles.primaryButton}
              >
                <Text style={styles.primaryButtonText}>Import 24 students</Text>
              </Pressable>
            </View>
          </>
        )}
      </ScrollView>
    </>
  );
}

function SummaryRow({ label, value }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={styles.summaryValue}>{value}</Text>
    </View>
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
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(24, 49, 80, 0.3)',
    zIndex: 5,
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
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.white,
    elevation: 8,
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
});