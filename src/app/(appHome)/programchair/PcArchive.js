import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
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
  getApiErrorMessage,
  getAllPcArchivedStudentsAPI,
} from '../../../api/ProgramChair/programchair_api';
import { buildCsv, saveCsvFile } from '../../../helpers/csv';

const colors = {
  background: '#F1F4F9',
  text: '#172A45',
  secondary: '#68778C',
  blue: '#2D63D8',
  border: '#E1E7EF',
  white: '#FFFFFF',
  infoBackground: '#EAF1FF',
  badgeBackground: '#EEF2F7',
};

const initialFilters = {
  yearLevel: 'All year levels',
  archiveDate: 'All dates',
  archiveReason: 'All reasons',
};

const REASON_OPTIONS = ['Graduated', 'Transferred', 'Dropped', 'Inactive', 'Other'];

const navigationItems = [
  { label: 'Home', icon: 'home-outline', route: '/programchair/ProgramChairDashboard' },
  { label: 'Students', icon: 'people-outline', route: '/programchair/PcStudents' },
  { label: 'Subjects', icon: 'book-outline', route: '/programchair/PcSubjects' },
  { label: 'Archive', icon: 'archive-outline', route: '/programchair/PcArchive', active: true },
];

function ArchivedStudentCard({ student, onOpen }) {
  return (
    <View style={styles.studentCard}>
      <View style={styles.studentCopy}>
        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentMeta}>
          {student.studentId || '—'} · {student.yearLevel || '—'}
        </Text>
        <View style={styles.studentFooter}>
          <View style={styles.archivedBadge}>
            <Text style={styles.archivedBadgeText}>Archived</Text>
          </View>
          <Text style={styles.studentDate}>{student.archivedAt}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`View archived record for ${student.name}`}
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

function InfoBanner({ text, style }) {
  return (
    <View style={[styles.infoBanner, style]}>
      <Ionicons name="information-circle-outline" size={18} color={colors.blue} />
      <Text style={styles.infoText}>{text}</Text>
    </View>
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

function FilterSheet({ fields, filters, matchCount, onChange, onReset, onApply, onClose }) {
  const [openField, setOpenField] = useState(null);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close filters"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.sheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Filter archive</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close filters"
              onPress={onClose}
              style={styles.sheetCloseButton}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>
          <Text style={styles.sheetDescription}>
            Read-only records in your department.
          </Text>
          <View style={styles.filterFields}>
            {fields.map((field) => (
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
          <View style={styles.sheetActions}>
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
            <Pressable accessibilityRole="button" onPress={onApply} style={styles.applyButton}>
              <Text style={styles.applyButtonText}>Show {matchCount} records</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function ExportSheet({
  recordCount,
  scope,
  scopeOptions,
  exporting,
  message,
  onScopeChange,
  onExport,
  onClose,
}) {
  const [scopeOpen, setScopeOpen] = useState(false);

  const handleClose = () => {
    setScopeOpen(false);
    onClose();
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={handleClose}>
      <View style={styles.sheetOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close export"
          onPress={handleClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.exportSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <Text style={styles.sheetTitle}>Export archived students</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close export"
              onPress={handleClose}
              style={styles.sheetCloseButton}
            >
              <Ionicons name="close" size={20} color={colors.text} />
            </Pressable>
          </View>
          <Text style={styles.sheetDescription}>
            Export the records currently in your archive view. The archive itself stays unchanged.
          </Text>

          <View style={styles.fileSummary}>
            <View style={styles.fileSummaryIcon}>
              <Ionicons name="document-text-outline" size={20} color={colors.blue} />
            </View>
            <View style={styles.fileSummaryCopy}>
              <Text style={styles.fileSummaryName}>archived_students.csv</Text>
              <Text style={styles.fileSummaryMeta}>{recordCount} records · CSV format</Text>
            </View>
          </View>

          <Text style={styles.exportScopeLabel}>Export scope</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Export scope: ${scope}`}
            accessibilityState={{ expanded: scopeOpen }}
            onPress={() => setScopeOpen((current) => !current)}
            style={styles.filterSelect}
          >
            <Text style={styles.filterValue}>{scope}</Text>
            <Ionicons
              name={scopeOpen ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.secondary}
            />
          </Pressable>
          {scopeOpen && (
            <View style={styles.scopeOptions}>
              {scopeOptions.map((option) => (
                <Pressable
                  key={option}
                  accessibilityRole="button"
                  onPress={() => {
                    onScopeChange(option);
                    setScopeOpen(false);
                  }}
                  style={styles.filterOption}
                >
                  <Text style={styles.filterOptionText}>{option}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Text style={styles.exportNote}>
            Includes student details, archive date, reason, and program.
          </Text>
          <Text style={styles.exportConfidence}>
            Student data is confidential. Share only with authorized recipients.
          </Text>
          {message ? <Text style={styles.exportMessage}>{message}</Text> : null}

          <Pressable
            accessibilityRole="button"
            disabled={exporting || recordCount === 0}
            onPress={onExport}
            style={({ pressed }) => [
              styles.exportButton,
              (pressed || exporting || recordCount === 0) && styles.pressed,
            ]}
          >
            {exporting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <>
                <Ionicons name="download-outline" size={18} color={colors.white} />
                <Text style={styles.exportButtonText}>Export and share CSV</Text>
              </>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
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
        <Ionicons name="arrow-back" size={21} color={colors.text} />
      </Pressable>
      <Text style={styles.flowTitle}>{title}</Text>
    </View>
  );
}

function ArchivedDetailsPage({ student, onBack, onExport, exporting, message }) {
  return (
    <>
      <PageHeader title="Archived details" onBack={onBack} />
      <ScrollView
        contentContainerStyle={styles.detailContent}
        showsVerticalScrollIndicator={false}
      >
        <InfoBanner text="Archived record · read-only" />
        <View style={styles.profileCard}>
          <View style={styles.archivedBadge}>
            <Text style={styles.archivedBadgeText}>Archived</Text>
          </View>
          <Text style={styles.profileName}>{student.name}</Text>
          <Text style={styles.profileLine}>
            {student.studentId || '—'} · {student.yearLevel || '—'}
            {student.section ? ` · Section ${student.section}` : ''}
          </Text>
          <Text style={styles.profileLine}>{student.department}</Text>
          {student.email ? <Text style={styles.profileEmail}>{student.email}</Text> : null}
        </View>

        <View style={styles.archiveInfoCard}>
          <Text style={styles.archiveInfoTitle}>Archived {student.archivedAt}</Text>
          <Text style={styles.archiveInfoMeta}>Reason: {student.reason}</Text>
          {student.schoolYear ? (
            <Text style={styles.archiveInfoMeta}>School year: {student.schoolYear}</Text>
          ) : null}
        </View>

        <Text style={styles.enrollmentsTitle}>
          Final enrollments ({student.enrollments.length})
        </Text>
        <View style={styles.enrollmentList}>
          {student.enrollments.map((subject) => (
            <View key={subject.code} style={styles.enrollmentCard}>
              <Text style={styles.subjectCode}>{subject.code}</Text>
              <Text style={styles.subjectTitle}>{subject.title}</Text>
              <Text style={styles.subjectMeta}>
                {subject.instructor} · {subject.units} units
              </Text>
            </View>
          ))}
          {student.enrollments.length === 0 && (
            <Text style={styles.emptyState}>No final enrollments on record.</Text>
          )}
        </View>
        {message ? <Text style={styles.exportMessage}>{message}</Text> : null}
      </ScrollView>
      <View style={styles.detailFooter}>
        <Pressable
          accessibilityRole="button"
          disabled={exporting}
          onPress={onExport}
          style={({ pressed }) => [styles.detailExportButton, pressed && styles.pressed]}
        >
          {exporting ? (
            <ActivityIndicator size="small" color={colors.blue} />
          ) : (
            <>
              <Ionicons name="download-outline" size={17} color={colors.blue} />
              <Text style={styles.detailExportButtonText}>Export student record</Text>
            </>
          )}
        </Pressable>
      </View>
    </>
  );
}

function recordsToCsv(records) {
  const headers = [
    'student_id',
    'full_name',
    'email',
    'year_level',
    'section',
    'department',
    'archive_date',
    'archive_reason',
    'final_enrollments',
  ];
  const rows = records.map((student) => [
    student.studentId,
    student.name,
    student.email,
    student.yearLevel,
    student.section,
    student.department,
    student.archivedAt,
    student.reason,
    student.enrollments
      .map(
        (subject) =>
          `${subject.code} ${subject.title} (${subject.instructor}, ${subject.units} units)`,
      )
      .join('; '),
  ]);
  return buildCsv(headers, rows);
}

export default function PcArchive() {
  const [page, setPage] = useState('list');
  const [search, setSearch] = useState('');
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [listError, setListError] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [filters, setFilters] = useState(initialFilters);
  const [draftFilters, setDraftFilters] = useState(initialFilters);
  const [exportVisible, setExportVisible] = useState(false);
  const [exportScope, setExportScope] = useState('all');
  const [exporting, setExporting] = useState(false);
  const [detailExporting, setDetailExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState('');
  const [detailMessage, setDetailMessage] = useState('');

  const loadArchive = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setListError('');
    try {
      const rows = await getAllPcArchivedStudentsAPI();
      setStudents(rows);
    } catch (error) {
      setListError(getApiErrorMessage(error, 'Could not load archived students.'));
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
          const rows = await getAllPcArchivedStudentsAPI();
          if (active) setStudents(rows);
        } catch (error) {
          if (active) setListError(getApiErrorMessage(error, 'Could not load archived students.'));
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

  const matchesFilters = (student, activeFilters) => {
    const query = search.trim().toLowerCase();
    const matchesSearch =
      !query ||
      student.name.toLowerCase().includes(query) ||
      student.studentId.toLowerCase().includes(query);
    const matchesYear =
      activeFilters.yearLevel === 'All year levels' ||
      student.yearLevel === activeFilters.yearLevel;
    const matchesDate =
      activeFilters.archiveDate === 'All dates' ||
      student.archivedMonth === activeFilters.archiveDate;
    const matchesReason =
      activeFilters.archiveReason === 'All reasons' ||
      student.reason === activeFilters.archiveReason;
    return matchesSearch && matchesYear && matchesDate && matchesReason;
  };

  const visibleStudents = useMemo(
    () => students.filter((student) => matchesFilters(student, filters)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [filters, search, students],
  );

  const draftMatchCount = students.filter((student) =>
    matchesFilters(student, draftFilters),
  ).length;

  const dateOptions = useMemo(() => {
    const months = Array.from(
      new Set(students.map((student) => student.archivedMonth).filter(Boolean)),
    );
    return ['All dates', ...months];
  }, [students]);

  const filterFieldDefs = useMemo(
    () => [
      {
        key: 'yearLevel',
        label: 'Year level',
        options: ['All year levels', ...YEAR_LEVELS],
      },
      {
        key: 'archiveDate',
        label: 'Archive date',
        options: dateOptions,
      },
      {
        key: 'archiveReason',
        label: 'Archive reason',
        options: ['All reasons', ...REASON_OPTIONS],
      },
    ],
    [dateOptions],
  );

  const selectedStudent = students.find((student) => student.id === selectedId);

  const exportOptions = useMemo(
    () => [
      { key: 'all', label: `All ${students.length} archived students` },
      { key: 'view', label: `Current view (${visibleStudents.length} records)` },
    ],
    [students.length, visibleStudents.length],
  );

  const exportRecords = exportScope === 'view' ? visibleStudents : students;
  const exportScopeLabel =
    exportOptions.find((option) => option.key === exportScope)?.label ||
    exportOptions[0].label;

  const openDetails = (student) => {
    setSelectedId(student.id);
    setDetailMessage('');
    setPage('details');
  };

  const openExport = () => {
    setExportScope('all');
    setExportMessage('');
    setExportVisible(true);
  };

  const handleExport = async () => {
    if (exportRecords.length === 0) return;
    setExporting(true);
    setExportMessage('');
    try {
      const csv = recordsToCsv(exportRecords);
      const result = await saveCsvFile('archived_students.csv', csv, 'Export archived students');
      setExportMessage(
        result?.shared
          ? 'Archive CSV is ready. Choose where to save or share it.'
          : 'Archive CSV was saved to this device.',
      );
    } catch (error) {
      setExportMessage(error?.message || 'Could not export the archived students right now.');
    } finally {
      setExporting(false);
    }
  };

  const handleExportStudent = async () => {
    if (!selectedStudent) return;
    setDetailExporting(true);
    setDetailMessage('');
    try {
      const fileName = `archived_${selectedStudent.studentId || selectedStudent.id}.csv`;
      const csv = recordsToCsv([selectedStudent]);
      const result = await saveCsvFile(fileName, csv, 'Export student record');
      setDetailMessage(
        result?.shared
          ? 'Student record is ready. Choose where to save or share it.'
          : 'Student record was saved to this device.',
      );
    } catch (error) {
      setDetailMessage(error?.message || 'Could not export this student record right now.');
    } finally {
      setDetailExporting(false);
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
                  onRefresh={() => loadArchive(true)}
                  tintColor={colors.blue}
                />
              }
            >
              <Text style={styles.pageTitle}>Archived students</Text>
              <InfoBanner
                style={styles.topBanner}
                text="Read-only archive. You can inspect and export records, but cannot edit or restore them."
              />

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
                  onPress={openExport}
                  style={({ pressed }) => [styles.secondaryButton, pressed && styles.pressed]}
                >
                  <Ionicons name="download-outline" size={16} color={colors.blue} />
                  <Text style={styles.secondaryButtonText}>Export CSV</Text>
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

              <Text style={styles.archiveCount}>
                {loading
                  ? 'Loading archived students…'
                  : `${visibleStudents.length} archived students`}
              </Text>

              {listError ? (
                <View style={styles.errorBanner}>
                  <Text style={styles.errorText}>{listError}</Text>
                  <Pressable accessibilityRole="button" onPress={() => loadArchive(false)}>
                    <Text style={styles.retryText}>Retry</Text>
                  </Pressable>
                </View>
              ) : null}

              {loading && students.length === 0 ? (
                <ActivityIndicator style={styles.loader} size="small" color={colors.blue} />
              ) : (
                <View style={styles.studentList}>
                  {visibleStudents.map((student) => (
                    <ArchivedStudentCard
                      key={student.id}
                      student={student}
                      onOpen={() => openDetails(student)}
                    />
                  ))}
                  {!loading && visibleStudents.length === 0 && (
                    <Text style={styles.emptyState}>
                      {students.length === 0
                        ? 'No archived students in your department yet.'
                        : 'No archived students match your search or filters.'}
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
                fields={filterFieldDefs}
                filters={draftFilters}
                matchCount={draftMatchCount}
                onChange={(key, value) =>
                  setDraftFilters((current) => ({ ...current, [key]: value }))
                }
                onReset={() =>
                  setDraftFilters({
                    ...initialFilters,
                    archiveDate: initialFilters.archiveDate,
                  })
                }
                onApply={() => {
                  setFilters(draftFilters);
                  setFiltersVisible(false);
                }}
                onClose={() => setFiltersVisible(false)}
              />
            )}

            {exportVisible && (
              <ExportSheet
                recordCount={exportRecords.length}
                scope={exportScopeLabel}
                scopeOptions={exportOptions.map((option) => option.label)}
                exporting={exporting}
                message={exportMessage}
                onScopeChange={(label) => {
                  const match = exportOptions.find((option) => option.label === label);
                  setExportScope(match?.key || 'all');
                }}
                onExport={handleExport}
                onClose={() => {
                  if (exporting) return;
                  setExportVisible(false);
                  setExportMessage('');
                }}
              />
            )}
          </>
        ) : null}

        {page === 'details' && selectedStudent && (
          <ArchivedDetailsPage
            student={selectedStudent}
            onBack={() => {
              setDetailMessage('');
              setPage('list');
            }}
            onExport={handleExportStudent}
            exporting={detailExporting}
            message={detailMessage}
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
  topBanner: {
    marginBottom: 10,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 11,
    backgroundColor: colors.infoBackground,
  },
  infoText: {
    flex: 1,
    color: colors.text,
    fontSize: 10,
    lineHeight: 14,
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
    borderRadius: 11,
    backgroundColor: colors.white,
  },
  secondaryButtonText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '700',
  },
  archiveCount: {
    color: colors.secondary,
    fontSize: 11,
    marginTop: 12,
    marginBottom: 8,
  },
  errorBanner: {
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
  errorText: {
    flex: 1,
    color: '#B4233A',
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
  studentList: {
    gap: 9,
  },
  studentCard: {
    minHeight: 70,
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
  studentCopy: {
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
    marginTop: 5,
  },
  archivedBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: colors.badgeBackground,
  },
  archivedBadgeText: {
    color: colors.secondary,
    fontSize: 9,
    lineHeight: 12,
    fontWeight: '600',
  },
  studentDate: {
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
  sheetOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(24, 49, 80, 0.3)',
  },
  sheet: {
    paddingHorizontal: 16,
    paddingTop: 9,
    paddingBottom: 18,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    backgroundColor: colors.white,
  },
  exportSheet: {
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
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700',
  },
  sheetCloseButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetDescription: {
    color: colors.secondary,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 3,
    marginBottom: 10,
  },
  filterFields: {
    gap: 9,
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
    fontWeight: '700',
    marginBottom: 5,
  },
  filterSelect: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 11,
    borderRadius: 9,
    backgroundColor: '#EAF0F7',
  },
  filterValue: {
    color: colors.text,
    fontSize: 12,
  },
  filterOptions: {
    position: 'absolute',
    top: 60,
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
  sheetActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 22,
  },
  resetButton: {
    flex: 1,
    minHeight: 44,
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
  applyButton: {
    flex: 1.15,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: colors.blue,
  },
  applyButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  fileSummary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 11,
    borderRadius: 10,
    backgroundColor: '#EAF0F7',
    marginBottom: 12,
  },
  fileSummaryIcon: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileSummaryCopy: {
    flex: 1,
  },
  fileSummaryName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: '700',
  },
  fileSummaryMeta: {
    color: colors.secondary,
    fontSize: 10,
    marginTop: 2,
  },
  exportScopeLabel: {
    color: colors.text,
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 5,
  },
  scopeOptions: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 9,
    backgroundColor: colors.white,
    marginTop: 4,
    zIndex: 20,
    elevation: 20,
  },
  exportNote: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
  },
  exportConfidence: {
    color: colors.text,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 8,
  },
  exportMessage: {
    color: colors.blue,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 10,
  },
  exportButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 10,
    backgroundColor: colors.blue,
    marginTop: 14,
  },
  exportButtonText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.8,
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
  detailContent: {
    paddingHorizontal: 13,
    paddingTop: 3,
    paddingBottom: 16,
  },
  profileCard: {
    padding: 11,
    borderRadius: 14,
    backgroundColor: colors.white,
    marginTop: 10,
  },
  profileName: {
    color: colors.text,
    fontSize: 17,
    lineHeight: 22,
    fontWeight: '800',
    marginTop: 7,
  },
  profileLine: {
    color: colors.secondary,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 4,
  },
  profileEmail: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 5,
  },
  archiveInfoCard: {
    padding: 11,
    borderRadius: 14,
    backgroundColor: colors.white,
    marginTop: 9,
  },
  archiveInfoTitle: {
    color: colors.text,
    fontSize: 11,
    lineHeight: 15,
    fontWeight: '700',
  },
  archiveInfoMeta: {
    color: colors.secondary,
    fontSize: 10,
    lineHeight: 14,
    marginTop: 3,
  },
  enrollmentsTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 12,
    marginBottom: 7,
  },
  enrollmentList: {
    gap: 8,
  },
  enrollmentCard: {
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor: colors.white,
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
  subjectMeta: {
    color: colors.secondary,
    fontSize: 8,
    lineHeight: 11,
    marginTop: 2,
  },
  detailFooter: {
    paddingHorizontal: 13,
    paddingTop: 8,
    paddingBottom: 10,
  },
  detailExportButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 10,
    backgroundColor: colors.white,
  },
  detailExportButtonText: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '700',
  },
});
