import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  TextInput,
  Modal,
  RefreshControl,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  archiveStudentAPI,
  bulkArchiveStudentsAPI,
  getArchivedStudentsAPI,
  getInactiveStudentsAPI,
  restoreStudentAPI,
} from '../../api/Archive/archive_students';
import { getSettingsAPI } from '../../api/Settings/settings_superadmin';
import { superAdminColors, superAdminIcons, superAdminType } from '../../theme/superadmin';

const ARCHIVE_REASON_OPTIONS = [
  'Graduated',
  'Transferred',
  'Dropped',
  'Inactive',
  'Other',
];

const formatSchoolYear = (value) =>
  String(value ?? '')
    .trim()
    .replace(/[–—]/g, '-')
    .replace(/^(\d{4})-(\d{4})$/, '$1–$2');

const fetchCurrentSchoolYear = async () => {
  const response = await getSettingsAPI();
  const responseData = response?.data ?? response;
  const settings = responseData?.data ?? responseData;
  const schoolYear =
    settings?.default_school_year ?? settings?.school_year ?? settings?.schoolYear;

  if (typeof schoolYear !== 'string' || !schoolYear.trim()) {
    throw new Error('Settings API did not return the default school year.');
  }

  return formatSchoolYear(schoolYear);
};

const getArchiveRecords = (response) => {
  const responseData = response?.data ?? response;
  const records = Array.isArray(responseData?.data)
    ? responseData.data
    : Array.isArray(responseData)
      ? responseData
      : null;

  if (!records) {
    throw new Error('Archive API returned an invalid student list.');
  }

  return records;
};

const mapArchiveStudent = (student, isArchived) => {
  const id = student?.id;
  const name =
    student?.full_name ??
    student?.fullName ??
    student?.name ??
    [student?.first_name, student?.middle_name, student?.last_name]
      .filter(Boolean)
      .join(' ')
      .trim();

  if (id === null || id === undefined || !name) {
    throw new Error('Archive API returned a student without an ID or name.');
  }

  const department = student.department ?? {};
  const sectionName =
    typeof student.section === 'object'
      ? student.section?.section_name ?? student.section?.name
      : student.section;
  const yearLevel = String(student.year_level ?? student.yearLevel ?? '—');
  const yearSection =
    student.year_section ??
    student.yearSection ??
    [yearLevel === '—' ? '' : yearLevel, sectionName]
      .filter(Boolean)
      .join(' / ') ??
    '—';
  const rawReason = student.archive_reason ?? student.reason;
  const reason = rawReason
    ? String(rawReason)
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (letter) => letter.toUpperCase())
    : '—';
  const archivedByUser = student.archived_by_user ?? {};
  const archivedBy =
    archivedByUser.name ||
    [archivedByUser.first_name, archivedByUser.last_name]
      .filter(Boolean)
      .join(' ') ||
    student.archived_by ||
    '';

  return {
    id: String(id),
    name: String(name),
    studentNo: String(
      student.student_number ??
        student.student_no ??
        student.studentNo ??
        '—'
    ),
    dept: String(
      department.department_code ??
        department.code ??
        department.department_name ??
        student.department_code ??
        student.dept ??
        '—'
    ),
    yearLevel,
    yearSection: String(yearSection || '—'),
    sy: formatSchoolYear(student.school_year ?? student.sy ?? '—'),
    archivedDate: String(
      student.archived_at ??
        student.archived_date ??
        student.archivedDate ??
        '—'
    ),
    reason,
    reasonTag: reason,
    archivedBy: String(archivedBy),
    status: isArchived ? 'Archived' : 'Inactive',
  };
};

const fetchArchiveStudents = async () => {
  const [inactiveResponse, archivedResponse] = await Promise.all([
    getInactiveStudentsAPI(),
    getArchivedStudentsAPI(),
  ]);

  return {
    inactive: getArchiveRecords(inactiveResponse).map((student) =>
      mapArchiveStudent(student, false)
    ),
    archived: getArchiveRecords(archivedResponse).map((student) =>
      mapArchiveStudent(student, true)
    ),
  };
};

const getArchiveErrorMessage = (error) =>
  error?.response?.data?.message ||
  error?.message ||
  'Unable to load archive records. Please try again.';

export default function ArchiveSuperadmin() {
  const [activeTab, setActiveTab] = useState('inactive'); // 'inactive' | 'archived'
  const [refreshing, setRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [schoolYearError, setSchoolYearError] = useState('');
  const [defaultSchoolYear, setDefaultSchoolYear] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [inactiveSearch, setInactiveSearch] = useState('');
  const [archivedSearch, setArchivedSearch] = useState('');

  // Restore Modal Flow: null | 'details' | 'confirm' | 'success'
  const [restoreModalStep, setRestoreModalStep] = useState(null);
  const [selectedArchivedStudent, setSelectedArchivedStudent] = useState(null);

  // Single-student archive flow: null | 'sheet' | 'confirm' | 'success'
  const [singleArchiveStep, setSingleArchiveStep] = useState(null);
  const [targetStudent, setTargetStudent] = useState(null);
  const [singleReason, setSingleReason] = useState('Inactive');
  const [singleReasonDropdownOpen, setSingleReasonDropdownOpen] = useState(false);

  // Applied filter states
  const [appliedDept, setAppliedDept] = useState('All');
  const [appliedYearLevel, setAppliedYearLevel] = useState('All');
  const [appliedSchoolYear, setAppliedSchoolYear] = useState('');
  const [appliedReason, setAppliedReason] = useState('All');

  // Filters bottom sheet & draft selections
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);
  const [draftDept, setDraftDept] = useState('All');
  const [draftYearLevel, setDraftYearLevel] = useState('All');
  const [draftSchoolYear, setDraftSchoolYear] = useState('');
  const [draftReason, setDraftReason] = useState('All');
  const [activeDropdown, setActiveDropdown] = useState(null); // 'dept' | 'year' | 'sy' | 'reason' | null

  // Bulk archive 3-step flow state: null | 'setup' | 'confirm' | 'success'
  const [bulkStep, setBulkStep] = useState(null);
  const [bulkSchoolYear, setBulkSchoolYear] = useState('');
  const [bulkReason, setBulkReason] = useState('Inactive');
  const [syDropdownOpen, setSyDropdownOpen] = useState(false);
  const [reasonDropdownOpen, setReasonDropdownOpen] = useState(false);
  const [lastBulkCount, setLastBulkCount] = useState(0);

  const [inactiveStudents, setInactiveStudents] = useState([]);
  const [archivedStudents, setArchivedStudents] = useState([]);

  const applyArchiveStudents = useCallback((students) => {
    setInactiveStudents(students.inactive);
    setArchivedStudents(students.archived);
  }, []);

  const applyDefaultSchoolYear = useCallback((schoolYear) => {
    setDefaultSchoolYear(schoolYear);
    setAppliedSchoolYear(schoolYear);
    setDraftSchoolYear(schoolYear);
    setBulkSchoolYear(schoolYear);
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadStudents = async () => {
      const [studentsResult, schoolYearResult] = await Promise.allSettled([
        fetchArchiveStudents(),
        fetchCurrentSchoolYear(),
      ]);

      if (!isMounted) return;

      if (studentsResult.status === 'fulfilled') {
        applyArchiveStudents(studentsResult.value);
        setLoadError('');
      } else {
        setLoadError(getArchiveErrorMessage(studentsResult.reason));
      }

      if (schoolYearResult.status === 'fulfilled') {
        applyDefaultSchoolYear(schoolYearResult.value);
        setSchoolYearError('');
      } else {
        setSchoolYearError(getArchiveErrorMessage(schoolYearResult.reason));
      }

      setIsLoading(false);
    };

    loadStudents();

    return () => {
      isMounted = false;
    };
  }, [applyArchiveStudents, applyDefaultSchoolYear]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setLoadError('');
    setSchoolYearError('');

    const [studentsResult, schoolYearResult] = await Promise.allSettled([
      fetchArchiveStudents(),
      fetchCurrentSchoolYear(),
    ]);

    if (studentsResult.status === 'fulfilled') {
      applyArchiveStudents(studentsResult.value);
    } else {
      setLoadError(getArchiveErrorMessage(studentsResult.reason));
    }

    if (schoolYearResult.status === 'fulfilled') {
      applyDefaultSchoolYear(schoolYearResult.value);
    } else {
      setSchoolYearError(getArchiveErrorMessage(schoolYearResult.reason));
    }

    setIsLoading(false);
    setRefreshing(false);
  };

  const DEPT_FULL_NAMES = {
    CCS: 'College of Computer Studies',
    COE: 'College of Engineering',
    CBA: 'College of Business Administration',
  };

  const formatFullDate = (dateStr) => {
    if (!dateStr) return '—';
    return dateStr
      .replace('Jan ', 'January ')
      .replace('Feb ', 'February ')
      .replace('Mar ', 'March ')
      .replace('Apr ', 'April ')
      .replace('Jun ', 'June ')
      .replace('Jul ', 'July ')
      .replace('Aug ', 'August ')
      .replace('Sep ', 'September ')
      .replace('Oct ', 'October ')
      .replace('Nov ', 'November ')
      .replace('Dec ', 'December ');
  };

  const schoolYearOptions = useMemo(
    () =>
      Array.from(
        new Set(
          [
            defaultSchoolYear,
            ...inactiveStudents.map((student) => student.sy),
            ...archivedStudents.map((student) => student.sy),
          ].filter((schoolYear) => schoolYear && schoolYear !== '—')
        )
      ),
    [defaultSchoolYear, inactiveStudents, archivedStudents]
  );
  const departmentOptions = useMemo(() => {
    const allDepts = [
      ...inactiveStudents.map((s) => s.dept),
      ...archivedStudents.map((s) => s.dept),
    ];
    return ['All', ...Array.from(new Set(allDepts))];
  }, [inactiveStudents, archivedStudents]);

  const yearLevelOptions = useMemo(() => {
    const allYears = [
      ...inactiveStudents.map((s) => s.yearLevel || 'Year 1'),
      ...archivedStudents.map((s) => s.yearLevel || 'Year 1'),
    ];
    return ['All', ...Array.from(new Set(allYears))];
  }, [inactiveStudents, archivedStudents]);

  const matchesSchoolYearFilter = (studentSy, filterSy) => {
    if (!filterSy || filterSy === 'All') return true;
    const normStudent = (studentSy || '').replace('SY ', '').replace('–', '-');
    const normFilter = filterSy.replace('SY ', '').replace('–', '-');
    return normStudent.includes(normFilter) || normFilter.includes(normStudent);
  };

  const filteredInactiveStudents = useMemo(() => {
    const q = inactiveSearch.trim().toLowerCase();
    return inactiveStudents.filter((student) => {
      const matchesDept =
        appliedDept === 'All' || student.dept === appliedDept;
      const matchesYear =
        appliedYearLevel === 'All' ||
        (student.yearLevel || student.yearSection || '').includes(
          appliedYearLevel
        );
      const matchesSy = matchesSchoolYearFilter(student.sy, appliedSchoolYear);
      const matchesQuery =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.studentNo.toLowerCase().includes(q) ||
        student.dept.toLowerCase().includes(q) ||
        student.yearSection.toLowerCase().includes(q);
      return matchesDept && matchesYear && matchesSy && matchesQuery;
    });
  }, [
    inactiveStudents,
    inactiveSearch,
    appliedDept,
    appliedYearLevel,
    appliedSchoolYear,
  ]);

  const reasonCounts = useMemo(() => {
    const byReason = Object.fromEntries(
      ARCHIVE_REASON_OPTIONS.map((reason) => [reason, 0])
    );

    archivedStudents.forEach((student) => {
      if (Object.prototype.hasOwnProperty.call(byReason, student.reason)) {
        byReason[student.reason] += 1;
      }
    });

    return { total: archivedStudents.length, byReason };
  }, [archivedStudents]);

  const filteredArchivedStudents = useMemo(() => {
    const q = archivedSearch.trim().toLowerCase();
    return archivedStudents.filter((student) => {
      const matchesDept =
        appliedDept === 'All' || student.dept === appliedDept;
      const matchesYear =
        appliedYearLevel === 'All' ||
        (student.yearLevel || student.yearSection || '').includes(
          appliedYearLevel
        );
      const matchesSy = matchesSchoolYearFilter(student.sy, appliedSchoolYear);
      const matchesReason =
        appliedReason === 'All' ||
        student.reasonTag === appliedReason ||
        student.reason === appliedReason;
      const matchesQuery =
        !q ||
        student.name.toLowerCase().includes(q) ||
        student.studentNo.toLowerCase().includes(q) ||
        student.dept.toLowerCase().includes(q) ||
        student.reason.toLowerCase().includes(q);
      return (
        matchesDept &&
        matchesYear &&
        matchesSy &&
        matchesReason &&
        matchesQuery
      );
    });
  }, [
    archivedStudents,
    archivedSearch,
    appliedDept,
    appliedYearLevel,
    appliedSchoolYear,
    appliedReason,
  ]);

  const openFiltersModal = () => {
    setDraftDept(appliedDept);
    setDraftYearLevel(appliedYearLevel);
    setDraftSchoolYear(appliedSchoolYear);
    setDraftReason(appliedReason);
    setActiveDropdown(null);
    setFilterSheetVisible(true);
  };

  const handleResetFilters = () => {
    setDraftDept('All');
    setDraftYearLevel('All');
    setDraftSchoolYear(defaultSchoolYear);
    setDraftReason('All');
    setActiveDropdown(null);
  };

  const handleApplyFilters = () => {
    setAppliedDept(draftDept);
    setAppliedYearLevel(draftYearLevel);
    setAppliedSchoolYear(draftSchoolYear);
    setAppliedReason(draftReason);
    setActiveDropdown(null);
    setFilterSheetVisible(false);
  };

  const mapReasonTag = (reasonText) => reasonText;

  // --- SINGLE-STUDENT ARCHIVE HANDLERS ---
  const handleOpenSingleArchive = (student) => {
    setTargetStudent(student);
    setSingleReason('Inactive');
    setSingleReasonDropdownOpen(false);
    setSingleArchiveStep('sheet');
  };

  const handleCloseSingleArchive = () => {
    setSingleArchiveStep(null);
    setSingleReasonDropdownOpen(false);
    setTargetStudent(null);
  };

  const handleConfirmSingleArchive = async () => {
    if (!targetStudent || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await archiveStudentAPI(targetStudent.id, singleReason);
      setInactiveStudents((previous) =>
        previous.filter((item) => item.id !== targetStudent.id)
      );
      setArchivedStudents((previous) => [
        {
          ...targetStudent,
          archivedDate: new Date().toISOString(),
          reason: singleReason,
          reasonTag: mapReasonTag(singleReason),
          archivedBy: '',
          status: 'Archived',
        },
        ...previous,
      ]);
      setSingleReasonDropdownOpen(false);
      setSingleArchiveStep('success');

      try {
        applyArchiveStudents(await fetchArchiveStudents());
        setLoadError('');
      } catch (error) {
        setLoadError(
          `Archived successfully, but failed to reload records: ${getArchiveErrorMessage(error)}`
        );
      }
    } catch (error) {
      Alert.alert('Archive failed', getArchiveErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDoneSingleArchive = () => {
    setSingleArchiveStep(null);
    setSingleReasonDropdownOpen(false);
    setTargetStudent(null);
  };

  const handleOpenBulkFlow = () => {
    setSyDropdownOpen(false);
    setReasonDropdownOpen(false);
    setBulkStep('setup');
  };

  const handleConfirmBulkArchive = async () => {
    if (isSubmitting) return;

    setIsSubmitting(true);
    try {
      const response = await bulkArchiveStudentsAPI({
        schoolYear: bulkSchoolYear,
        reason: bulkReason,
      });
      const responseData = response?.data ?? response;
      const archivedCount =
        responseData?.data?.archived_count ?? responseData?.archived_count;

      if (typeof archivedCount !== 'number') {
        throw new Error('Bulk archive response is missing archived_count.');
      }

      setLastBulkCount(archivedCount);
      setBulkStep('success');

      try {
        applyArchiveStudents(await fetchArchiveStudents());
        setLoadError('');
      } catch (error) {
        setLoadError(
          `Archived successfully, but failed to reload records: ${getArchiveErrorMessage(error)}`
        );
      }
    } catch (error) {
      Alert.alert('Bulk archive failed', getArchiveErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDoneBulkSuccess = () => {
    setBulkStep(null);
    setActiveTab('archived');
  };

  // --- 3-STEP STUDENT RESTORE MODAL HANDLERS ---
  const handleOpenDetailsModal = (student) => {
    setSelectedArchivedStudent(student);
    setRestoreModalStep('details');
  };

  const handleOpenConfirmModal = (student) => {
    setSelectedArchivedStudent(student);
    setRestoreModalStep('confirm');
  };

  const handleConfirmRestore = async () => {
    if (!selectedArchivedStudent || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await restoreStudentAPI(selectedArchivedStudent.id);
      setArchivedStudents((previous) =>
        previous.filter((item) => item.id !== selectedArchivedStudent.id)
      );
      setInactiveStudents((previous) => [
        { ...selectedArchivedStudent, status: 'Inactive' },
        ...previous,
      ]);
      setRestoreModalStep('success');

      try {
        applyArchiveStudents(await fetchArchiveStudents());
        setLoadError('');
      } catch (error) {
        setLoadError(
          `Restored successfully, but failed to reload records: ${getArchiveErrorMessage(error)}`
        );
      }
    } catch (error) {
      Alert.alert('Restore failed', getArchiveErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseRestoreModal = () => {
    setRestoreModalStep(null);
    setSelectedArchivedStudent(null);
  };

  // Bulk archive setup + confirm screen
  if (bulkStep === 'setup' || bulkStep === 'confirm') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              activeOpacity={0.75}
              onPress={() => setBulkStep(null)}
            >
              <Ionicons name="chevron-back" size={superAdminIcons.back} color="#0F172A" />
            </TouchableOpacity>
            <View>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandWorkspace}>SUPERADMIN WORKSPACE</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.bulkScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>STUDENT ARCHIVE</Text>
          <Text style={styles.title}>Bulk archive students</Text>
          <Text style={styles.subtitle}>
            Archive eligible inactive students from one school year.
          </Text>

          <View style={styles.card}>
            <Text style={styles.fieldLabel}>School year</Text>
            <TouchableOpacity
              style={styles.selectBox}
              activeOpacity={0.8}
              onPress={() => {
                setSyDropdownOpen((prev) => !prev);
                setReasonDropdownOpen(false);
              }}
            >
              <Text style={styles.selectValue}>
                {bulkSchoolYear || 'Select school year'}
              </Text>
              <Ionicons name="chevron-down" size={18} color="#1D5CE5" />
            </TouchableOpacity>

            {syDropdownOpen && (
              <View style={styles.dropdownList}>
                {schoolYearOptions.map((syOpt) => (
                  <TouchableOpacity
                    key={syOpt}
                    style={[
                      styles.dropdownItem,
                      bulkSchoolYear === syOpt && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setBulkSchoolYear(syOpt);
                      setSyDropdownOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        bulkSchoolYear === syOpt && styles.dropdownItemTextActive,
                      ]}
                    >
                      {syOpt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {schoolYearError ? (
              <Text style={{ color: '#B91C1C', fontSize: 12, marginTop: 8 }}>
                Could not load the current school year: {schoolYearError}
              </Text>
            ) : null}

            <Text style={[styles.fieldLabel, { marginTop: 14 }]}>
              Archive reason
            </Text>
            <TouchableOpacity
              style={styles.selectBox}
              activeOpacity={0.8}
              onPress={() => {
                setReasonDropdownOpen((prev) => !prev);
                setSyDropdownOpen(false);
              }}
            >
              <Text style={styles.selectValue}>{bulkReason}</Text>
              <Ionicons name="chevron-down" size={18} color="#1D5CE5" />
            </TouchableOpacity>

            {reasonDropdownOpen && (
              <View style={styles.dropdownList}>
                {ARCHIVE_REASON_OPTIONS.map((rOpt) => (
                  <TouchableOpacity
                    key={rOpt}
                    style={[
                      styles.dropdownItem,
                      bulkReason === rOpt && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setBulkReason(rOpt);
                      setReasonDropdownOpen(false);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        bulkReason === rOpt && styles.dropdownItemTextActive,
                      ]}
                    >
                      {rOpt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.noticeCard}>
            <Text style={styles.noticeTitle}>
              Eligible inactive students will be archived
            </Text>
            <Text style={styles.noticeBody}>
              {bulkSchoolYear
                ? `This affects inactive students in ${bulkSchoolYear} only. `
                : 'Select a school year to continue. '}
              Active students and records already archived are not affected.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.stickyFooter}>
          <TouchableOpacity
            style={styles.reviewPrimaryBtn}
            activeOpacity={0.85}
            disabled={!bulkSchoolYear}
            onPress={() => setBulkStep('confirm')}
          >
            <Text style={styles.reviewPrimaryBtnText}>Review archive</Text>
          </TouchableOpacity>
        </View>

        <Modal
          visible={bulkStep === 'confirm'}
          transparent
          animationType="fade"
          onRequestClose={() => setBulkStep('setup')}
        >
          <View style={styles.confirmBackdrop}>
            <View style={styles.confirmCard}>
              <Text style={styles.confirmEyebrow}>CONFIRM ACTION</Text>
              <Text style={styles.confirmTitle}>
                Archive eligible inactive students?
              </Text>
              <Text style={styles.confirmSubtitle}>
                This moves eligible inactive records from school year{' '}
                {bulkSchoolYear} to Archived.
              </Text>

              <View style={styles.confirmReasonBox}>
                <Text style={styles.confirmReasonLabel}>Archive reason</Text>
                <Text style={styles.confirmReasonValue}>{bulkReason}</Text>
              </View>

              <TouchableOpacity
                style={styles.confirmArchiveBtn}
                activeOpacity={0.85}
                disabled={isSubmitting}
                onPress={handleConfirmBulkArchive}
              >
                <Text style={styles.confirmArchiveBtnText}>
                  {isSubmitting ? 'Archiving...' : 'Archive students'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmCancelBtn}
                activeOpacity={0.8}
                onPress={() => setBulkStep('setup')}
              >
                <Text style={styles.confirmCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  // Bulk archive success screen
  if (bulkStep === 'success') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              style={styles.backBtn}
              activeOpacity={0.75}
              onPress={handleDoneBulkSuccess}
            >
              <Ionicons name="chevron-back" size={superAdminIcons.back} color="#0F172A" />
            </TouchableOpacity>
            <View>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandWorkspace}>SUPERADMIN WORKSPACE</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.successEyebrow}>SUCCESS FEEDBACK</Text>
          <Text style={styles.title}>Students archived</Text>

          <View style={[styles.card, { marginTop: 18 }]}>
            <View style={styles.checkIconCircle}>
              <Ionicons
                name="checkmark-circle-outline"
                size={24}
                color="#15803D"
              />
            </View>
            <Text style={styles.successCardTitle}>Students archived</Text>
            <Text style={styles.successCardDesc}>
              The selected records ({lastBulkCount}) are now in the Archived view.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.donePrimaryBtn}
            activeOpacity={0.85}
            onPress={handleDoneBulkSuccess}
          >
            <Text style={styles.donePrimaryBtnText}>Done</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Main Student Archive Screen
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header */}
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons
              name="qrcode-scan"
              size={superAdminIcons.brand}
              color="#FFFFFF"
            />
          </View>
          <View>
            <Text style={styles.brandName}>ScanFusion</Text>
            <Text style={styles.brandRole}>SUPERADMIN WORKSPACE</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.avatarBtn}
          activeOpacity={0.75}
          onPress={() => router.navigate('/superadmin/profile_superadmin')}
        >
          <Ionicons name="person-outline" size={superAdminIcons.profile} color={superAdminColors.navy} />
        </TouchableOpacity>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={['#2D63D8']}
            tintColor="#2D63D8"
          />
        }
      >
        <Text style={styles.eyebrow}>STUDENT LIFECYCLE</Text>
        <Text style={styles.title}>Student Archive</Text>
        <Text style={styles.subtitle}>
          Review inactive students or restore archived records.
        </Text>

        {loadError ? (
          <View
            style={[
              styles.card,
              {
                marginTop: 16,
                borderColor: '#FECACA',
                backgroundColor: '#FEF2F2',
              },
            ]}
          >
            <Text style={{ color: '#B91C1C', fontSize: 13 }}>{loadError}</Text>
          </View>
        ) : null}

        {schoolYearError ? (
          <View
            style={[
              styles.card,
              {
                marginTop: 12,
                borderColor: '#FECACA',
                backgroundColor: '#FEF2F2',
              },
            ]}
          >
            <Text style={{ color: '#B91C1C', fontSize: 13 }}>
              Could not load the current school year: {schoolYearError}
            </Text>
          </View>
        ) : null}

        {isLoading ? (
          <View style={[styles.card, { marginTop: 16 }]}>
            <Text style={styles.metaLine}>Loading archive records...</Text>
          </View>
        ) : null}

        {/* Segmented Toggle: Inactive | Archived */}
        <View style={styles.segmentRow}>
          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeTab === 'inactive'
                ? styles.segmentBtnActive
                : styles.segmentBtnInactive,
            ]}
            activeOpacity={0.85}
            onPress={() => setActiveTab('inactive')}
          >
            <Text
              style={[
                styles.segmentText,
                activeTab === 'inactive'
                  ? styles.segmentTextActive
                  : styles.segmentTextInactive,
              ]}
            >
              Inactive
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.segmentBtn,
              activeTab === 'archived'
                ? styles.segmentBtnActive
                : styles.segmentBtnInactive,
            ]}
            activeOpacity={0.85}
            onPress={() => setActiveTab('archived')}
          >
            <Text
              style={[
                styles.segmentText,
                activeTab === 'archived'
                  ? styles.segmentTextActive
                  : styles.segmentTextInactive,
              ]}
            >
              Archived
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'inactive' ? (
          <>
            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryIconBox}>
                  <Ionicons name="archive-outline" size={20} color="#1D5CE5" />
                </View>
                <View style={styles.summaryTextWrap}>
                  <Text style={styles.summaryCount}>
                    {filteredInactiveStudents.length} inactive students
                  </Text>
                  <Text style={styles.summarySub}>
                    {appliedSchoolYear} school year
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color="#64748B" />
                <TextInput
                  style={styles.searchInput}
                  value={inactiveSearch}
                  onChangeText={setInactiveSearch}
                  placeholder="Search students"
                  placeholderTextColor="#64748B"
                />
                {inactiveSearch.length > 0 && (
                  <TouchableOpacity
                    onPress={() => setInactiveSearch('')}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={16} color="#94A3B8" />
                  </TouchableOpacity>
                )}
              </View>

              <TouchableOpacity
                style={styles.filterBtn}
                activeOpacity={0.8}
                onPress={openFiltersModal}
              >
                <Text style={styles.filterBtnText}>Filters</Text>
                <Ionicons name="filter-outline" size={16} color="#1D5CE5" />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.bulkBtn}
              activeOpacity={0.85}
              onPress={handleOpenBulkFlow}
            >
              <Text style={styles.bulkBtnText}>
                Bulk archive inactive students
              </Text>
            </TouchableOpacity>

            {!isLoading &&
            !loadError &&
            filteredInactiveStudents.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.metaLine}>No inactive students found.</Text>
              </View>
            ) : null}

            {filteredInactiveStudents.map((student) => (
              <View key={student.id} style={styles.studentCard}>
                <View style={styles.studentTop}>
                  <View>
                    <Text style={styles.studentName}>{student.name}</Text>
                    <Text style={styles.studentNo}>{student.studentNo}</Text>
                  </View>

                  <View style={styles.inactiveBadge}>
                    <Text style={styles.inactiveBadgeText}>{student.status}</Text>
                  </View>
                </View>

                <Text style={styles.metaLine}>
                  {student.dept} · {student.yearSection} · SY {student.sy}
                </Text>

                <View style={styles.cardDivider} />

                <TouchableOpacity
                  style={styles.restoreBtn}
                  activeOpacity={0.8}
                  onPress={() => handleOpenSingleArchive(student)}
                >
                  <Text style={styles.restoreBtnText}>Archive</Text>
                </TouchableOpacity>
              </View>
            ))}
          </>
        ) : (
          <>
            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={styles.summaryIconBox}>
                  <Ionicons name="archive-outline" size={20} color="#1D5CE5" />
                </View>
                <View style={styles.summaryTextWrap}>
                  <Text style={styles.summaryCount}>
                    {reasonCounts.total} archived students
                  </Text>
                  <Text style={styles.summarySub}>
                    Reasons across all archived records
                  </Text>
                </View>
              </View>

              <View style={styles.reasonPillsRow}>
                {ARCHIVE_REASON_OPTIONS.map((reason) => {
                  const isActive = appliedReason === reason;

                  return (
                    <TouchableOpacity
                      key={reason}
                      style={[
                        styles.reasonPill,
                        isActive && styles.reasonPillActive,
                      ]}
                      activeOpacity={0.8}
                      onPress={() =>
                        setAppliedReason((previous) =>
                          previous === reason ? 'All' : reason
                        )
                      }
                    >
                      <Text
                        style={[
                          styles.reasonPillText,
                          isActive && styles.reasonPillTextActive,
                        ]}
                      >
                        {reasonCounts.byReason[reason]} {reason}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.searchRow}>
              <View style={styles.searchBox}>
                <Ionicons name="search-outline" size={18} color="#64748B" />
                <TextInput
                  style={styles.searchInput}
                  value={archivedSearch}
                  onChangeText={setArchivedSearch}
                  placeholder="Search students"
                  placeholderTextColor="#64748B"
                />
              </View>

              <TouchableOpacity
                style={styles.filterBtn}
                activeOpacity={0.8}
                onPress={openFiltersModal}
              >
                <Text style={styles.filterBtnText}>Filters</Text>
                <Ionicons name="filter-outline" size={16} color="#1D5CE5" />
              </TouchableOpacity>
            </View>

            {!isLoading &&
            !loadError &&
            filteredArchivedStudents.length === 0 ? (
              <View style={styles.card}>
                <Text style={styles.metaLine}>No archived students found.</Text>
              </View>
            ) : null}

            {filteredArchivedStudents.map((student) => (
              <View key={student.id} style={styles.studentCard}>
                <View style={styles.studentTop}>
                  <View>
                    <Text style={styles.studentName}>{student.name}</Text>
                    <Text style={styles.studentNo}>{student.studentNo}</Text>
                  </View>

                  <View style={styles.archivedBadge}>
                    <Text style={styles.archivedBadgeText}>{student.status}</Text>
                  </View>
                </View>

                <Text style={styles.metaLine}>
                  {student.dept} · {student.yearSection} · SY {student.sy}
                </Text>
                <Text style={styles.metaLine}>
                  Archived {student.archivedDate} · {student.reason}
                </Text>
                {student.archivedBy ? (
                  <Text style={styles.metaLine}>
                    Archived by {student.archivedBy}
                  </Text>
                ) : null}

                <View style={styles.cardDivider} />

                <View style={styles.cardActionsRow}>
                  <TouchableOpacity
                    style={styles.detailsBtn}
                    activeOpacity={0.75}
                    onPress={() => handleOpenDetailsModal(student)}
                  >
                    <Text style={styles.detailsBtnText}>Details</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.restoreBtn}
                    activeOpacity={0.8}
                    onPress={() => handleOpenConfirmModal(student)}
                  >
                    <Text style={styles.restoreBtnText}>Restore</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </>
        )}
      </ScrollView>

      {/* Bottom Tab Navigation */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/superadmin/saDashboard')}
        >
          <Ionicons name="grid-outline" size={20} color="#64748B" />
          <Text style={styles.tabText}>Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/superadmin/saManage')}
        >
          <Ionicons name="options-outline" size={20} color="#64748B" />
          <Text style={styles.tabText}>Manage</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} activeOpacity={0.75}>
          <View style={styles.activeTabPill}>
            <Ionicons name="archive-outline" size={20} color="#1D5CE5" />
          </View>
          <Text style={[styles.tabText, styles.activeTabText]}>Archive</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/superadmin/settings_superadmin')}
        >
          <Ionicons name="settings-outline" size={20} color="#64748B" />
          <Text style={styles.tabText}>Settings</Text>
        </TouchableOpacity>
      </View>

      {/* ==================================================================== */}
      {/* SINGLE-STUDENT ARCHIVE MODAL FLOW                                    */}
      {/* ==================================================================== */}
      <Modal
        visible={singleArchiveStep !== null && targetStudent !== null}
        transparent={singleArchiveStep !== 'success'}
        animationType={singleArchiveStep === 'success' ? 'slide' : 'fade'}
        onRequestClose={() => {
          if (singleArchiveStep === 'sheet') {
            handleCloseSingleArchive();
          } else if (singleArchiveStep === 'confirm') {
            setSingleArchiveStep('sheet');
          } else {
            handleDoneSingleArchive();
          }
        }}
      >
        {singleArchiveStep === 'success' ? (
          <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <TouchableOpacity
                  style={styles.backBtn}
                  activeOpacity={0.75}
                  onPress={handleDoneSingleArchive}
                >
                  <Ionicons name="chevron-back" size={superAdminIcons.back} color="#0F172A" />
                </TouchableOpacity>
                <View>
                  <Text style={styles.brandName}>ScanFusion</Text>
                  <Text style={styles.brandWorkspace}>SUPERADMIN WORKSPACE</Text>
                </View>
              </View>
            </View>

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              <Text style={styles.successEyebrow}>SUCCESS FEEDBACK</Text>
              <Text style={styles.title}>Students archived</Text>

              <View style={[styles.card, { marginTop: 18 }]}>
                <View style={styles.checkIconCircle}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={24}
                    color="#15803D"
                  />
                </View>
                <Text style={styles.successCardTitle}>Students archived</Text>
                <Text style={styles.successCardDesc}>
                  The selected records are now in the Archived view.
                </Text>
              </View>

              <TouchableOpacity
                style={styles.donePrimaryBtn}
                activeOpacity={0.85}
                onPress={handleDoneSingleArchive}
              >
                <Text style={styles.donePrimaryBtnText}>Done</Text>
              </TouchableOpacity>
            </ScrollView>
          </SafeAreaView>
        ) : (
          <View
            style={[
              styles.singleArchiveBackdrop,
              singleArchiveStep === 'confirm' && styles.singleConfirmWrapper,
            ]}
          >
            {singleArchiveStep === 'sheet' ? (
              <View style={styles.singleBottomSheet}>
                <View style={styles.sheetHandle} />

                <Text style={styles.eyebrow}>INACTIVE STUDENT</Text>
                <Text style={styles.singleSheetTitle}>Archive student</Text>
                <Text style={styles.singleSheetSubtitle}>
                  {targetStudent?.name} · {targetStudent?.studentNo}
                </Text>

                <Text style={styles.fieldLabel}>Archive reason</Text>
                <TouchableOpacity
                  style={styles.selectBox}
                  activeOpacity={0.8}
                  onPress={() => setSingleReasonDropdownOpen((prev) => !prev)}
                >
                  <Text style={styles.selectValue}>{singleReason}</Text>
                  <Ionicons name="chevron-down" size={18} color="#1D5CE5" />
                </TouchableOpacity>

                {singleReasonDropdownOpen && (
                  <View style={styles.dropdownList}>
                    {ARCHIVE_REASON_OPTIONS.map((rOpt) => (
                      <TouchableOpacity
                        key={rOpt}
                        style={[
                          styles.dropdownItem,
                          singleReason === rOpt && styles.dropdownItemActive,
                        ]}
                        onPress={() => {
                          setSingleReason(rOpt);
                          setSingleReasonDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            singleReason === rOpt &&
                              styles.dropdownItemTextActive,
                          ]}
                        >
                          {rOpt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}

                <View style={styles.singleReasonChipsRow}>
                  {ARCHIVE_REASON_OPTIONS.map((rOpt) => {
                    const isSelected = singleReason === rOpt;
                    return (
                      <TouchableOpacity
                        key={rOpt}
                        style={[
                          styles.singleReasonChip,
                          isSelected && styles.singleReasonChipActive,
                        ]}
                        activeOpacity={0.8}
                        onPress={() => {
                          setSingleReason(rOpt);
                          setSingleReasonDropdownOpen(false);
                        }}
                      >
                        <Text
                          style={[
                            styles.singleReasonChipText,
                            isSelected && styles.singleReasonChipTextActive,
                          ]}
                        >
                          {rOpt}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <TouchableOpacity
                  style={styles.confirmArchiveBtn}
                  activeOpacity={0.85}
                  onPress={() => {
                    setSingleReasonDropdownOpen(false);
                    setSingleArchiveStep('confirm');
                  }}
                >
                  <Text style={styles.confirmArchiveBtnText}>
                    Review archive
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmCancelBtn}
                  activeOpacity={0.8}
                  onPress={handleCloseSingleArchive}
                >
                  <Text style={styles.confirmCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.confirmCard}>
                <Text style={styles.confirmEyebrow}>CONFIRM ACTION</Text>
                <Text style={styles.confirmTitle}>
                  Archive {targetStudent?.name}?
                </Text>
                <Text style={styles.confirmSubtitle}>
                  This moves {targetStudent?.studentNo} from Inactive to
                  Archived. You can restore the record later.
                </Text>

                <View style={styles.amberReasonBox}>
                  <Text style={styles.amberReasonLabel}>Archive reason</Text>
                  <Text style={styles.amberReasonValue}>{singleReason}</Text>
                </View>

                <TouchableOpacity
                  style={styles.confirmArchiveBtn}
                  activeOpacity={0.85}
                  disabled={isSubmitting}
                  onPress={handleConfirmSingleArchive}
                >
                  <Text style={styles.confirmArchiveBtnText}>
                    {isSubmitting ? 'Archiving...' : 'Archive student'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmCancelBtn}
                  activeOpacity={0.8}
                  onPress={() => setSingleArchiveStep('sheet')}
                >
                  <Text style={styles.confirmCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </Modal>

      {/* Filters Modal */}
      <Modal
        visible={filterSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFilterSheetVisible(false)}
      >
        <View style={styles.sheetBackdrop}>
          <View style={styles.sheetCard}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Filter records</Text>
              <TouchableOpacity onPress={() => setFilterSheetVisible(false)}>
                <Ionicons name="close" size={22} color="#64748B" />
              </TouchableOpacity>
            </View>

            <Text style={styles.fieldLabel}>Department</Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                setActiveDropdown(activeDropdown === 'dept' ? null : 'dept')
              }
            >
              <Text style={styles.selectValue}>{draftDept}</Text>
              <Ionicons name="chevron-down" size={18} color="#1D5CE5" />
            </TouchableOpacity>
            {activeDropdown === 'dept' && (
              <View style={styles.dropdownList}>
                {departmentOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.dropdownItem,
                      draftDept === opt && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setDraftDept(opt);
                      setActiveDropdown(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        draftDept === opt && styles.dropdownItemTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
              Year level
            </Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                setActiveDropdown(activeDropdown === 'year' ? null : 'year')
              }
            >
              <Text style={styles.selectValue}>{draftYearLevel}</Text>
              <Ionicons name="chevron-down" size={18} color="#1D5CE5" />
            </TouchableOpacity>
            {activeDropdown === 'year' && (
              <View style={styles.dropdownList}>
                {yearLevelOptions.map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.dropdownItem,
                      draftYearLevel === opt && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setDraftYearLevel(opt);
                      setActiveDropdown(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        draftYearLevel === opt && styles.dropdownItemTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
              School year
            </Text>
            <TouchableOpacity
              style={styles.selectBox}
              onPress={() =>
                setActiveDropdown(activeDropdown === 'sy' ? null : 'sy')
              }
            >
              <Text style={styles.selectValue}>{draftSchoolYear}</Text>
              <Ionicons name="chevron-down" size={18} color="#1D5CE5" />
            </TouchableOpacity>
            {activeDropdown === 'sy' && (
              <View style={styles.dropdownList}>
                {['All', ...schoolYearOptions].map((opt) => (
                  <TouchableOpacity
                    key={opt}
                    style={[
                      styles.dropdownItem,
                      draftSchoolYear === opt && styles.dropdownItemActive,
                    ]}
                    onPress={() => {
                      setDraftSchoolYear(opt);
                      setActiveDropdown(null);
                    }}
                  >
                    <Text
                      style={[
                        styles.dropdownItemText,
                        draftSchoolYear === opt &&
                          styles.dropdownItemTextActive,
                      ]}
                    >
                      {opt}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {activeTab === 'archived' && (
              <>
                <Text style={[styles.fieldLabel, { marginTop: 12 }]}>
                  Archive reason
                </Text>
                <TouchableOpacity
                  style={styles.selectBox}
                  onPress={() =>
                    setActiveDropdown(
                      activeDropdown === 'reason' ? null : 'reason'
                    )
                  }
                >
                  <Text style={styles.selectValue}>{draftReason}</Text>
                  <Ionicons name="chevron-down" size={18} color="#1D5CE5" />
                </TouchableOpacity>
                {activeDropdown === 'reason' && (
                  <View style={styles.dropdownList}>
                    {['All', ...ARCHIVE_REASON_OPTIONS].map((opt) => (
                      <TouchableOpacity
                        key={opt}
                        style={[
                          styles.dropdownItem,
                          draftReason === opt && styles.dropdownItemActive,
                        ]}
                        onPress={() => {
                          setDraftReason(opt);
                          setActiveDropdown(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.dropdownItemText,
                            draftReason === opt &&
                              styles.dropdownItemTextActive,
                          ]}
                        >
                          {opt}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                )}
              </>
            )}

            <View style={styles.sheetFooter}>
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={handleResetFilters}
              >
                <Text style={styles.resetBtnText}>Reset</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.applyBtn}
                onPress={handleApplyFilters}
              >
                <Text style={styles.applyBtnText}>Apply filters</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ==================================================================== */}
      {/* 3-STEP STUDENT DETAILS & RESTORE MODAL                               */}
      {/* ==================================================================== */}
      <Modal
        visible={restoreModalStep !== null && selectedArchivedStudent !== null}
        animationType={restoreModalStep === 'confirm' ? 'fade' : 'slide'}
        transparent={restoreModalStep === 'confirm'}
        onRequestClose={() => {
          if (restoreModalStep === 'confirm') {
            setRestoreModalStep('details');
          } else {
            handleCloseRestoreModal();
          }
        }}
      >
        {restoreModalStep === 'confirm' ? (
          <View style={styles.restoreConfirmBackdrop}>
            <View style={styles.restoreConfirmCenter}>
              <View style={styles.confirmCard}>
                <Text style={styles.confirmEyebrow}>CONFIRM ACTION</Text>
                <Text style={styles.confirmTitle}>
                  Restore {selectedArchivedStudent?.name}?
                </Text>
                <Text style={styles.confirmSubtitle}>
                  This returns {selectedArchivedStudent?.studentNo} to the
                  Inactive view. It will not activate the student.
                </Text>

                <TouchableOpacity
                  style={styles.confirmArchiveBtn}
                  activeOpacity={0.85}
                  disabled={isSubmitting}
                  onPress={handleConfirmRestore}
                >
                  <Text style={styles.confirmArchiveBtnText}>
                    {isSubmitting ? 'Restoring...' : 'Restore student'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.confirmCancelBtn}
                  activeOpacity={0.8}
                  onPress={() => setRestoreModalStep('details')}
                >
                  <Text style={styles.confirmCancelBtnText}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
            <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

            {/* Modal Header */}
            <View style={styles.header}>
              <View style={styles.headerLeft}>
                <TouchableOpacity
                  style={styles.backBtn}
                  activeOpacity={0.75}
                  onPress={handleCloseRestoreModal}
                >
                  <Ionicons name="chevron-back" size={superAdminIcons.back} color="#0F172A" />
                </TouchableOpacity>
                <View>
                  <Text style={styles.brandName}>ScanFusion</Text>
                  <Text style={styles.brandWorkspace}>SUPERADMIN WORKSPACE</Text>
                </View>
              </View>
            </View>

            {restoreModalStep === 'success' ? (
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.successEyebrow}>SUCCESS FEEDBACK</Text>
                <Text style={styles.title}>Student restored</Text>

                <View style={[styles.card, { marginTop: 18 }]}>
                  <View style={styles.checkIconCircle}>
                    <Ionicons
                      name="checkmark-circle-outline"
                      size={24}
                      color="#15803D"
                    />
                  </View>
                  <Text style={styles.successCardTitle}>Student restored</Text>
                  <Text style={styles.successCardDesc}>
                    The student is back in the Inactive view and has not been
                    activated.
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.donePrimaryBtn}
                  activeOpacity={0.85}
                  onPress={handleCloseRestoreModal}
                >
                  <Text style={styles.donePrimaryBtnText}>Done</Text>
                </TouchableOpacity>
              </ScrollView>
            ) : (
              <ScrollView
                style={styles.scroll}
                contentContainerStyle={styles.scrollContent}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.eyebrow}>READ-ONLY RECORD</Text>
                <Text style={styles.title}>Student details</Text>
                <Text style={styles.subtitle}>
                  Archived records can&apos;t be edited. Restore the student to use
                  management actions.
                </Text>

                <View style={[styles.card, { marginTop: 18 }]}>
                  <Text style={styles.detailStudentName}>
                    {selectedArchivedStudent?.name}
                  </Text>

                  <Text style={styles.detailFieldLabel}>Student ID</Text>
                  <Text style={styles.detailFieldValue}>
                    {selectedArchivedStudent?.studentNo}
                  </Text>

                  <Text style={styles.detailFieldLabel}>Department</Text>
                  <Text style={styles.detailFieldValue}>
                    {DEPT_FULL_NAMES[selectedArchivedStudent?.dept]
                      ? `${selectedArchivedStudent?.dept} · ${
                          DEPT_FULL_NAMES[selectedArchivedStudent?.dept]
                        }`
                      : selectedArchivedStudent?.dept}
                  </Text>

                  <Text style={styles.detailFieldLabel}>Year / section</Text>
                  <Text style={styles.detailFieldValue}>
                    {selectedArchivedStudent?.yearSection}
                  </Text>

                  <Text style={styles.detailFieldLabel}>School year</Text>
                  <Text style={styles.detailFieldValue}>
                    {selectedArchivedStudent?.sy}
                  </Text>

                  <Text style={styles.detailFieldLabel}>Status</Text>
                  <Text style={styles.detailFieldValue}>
                    {selectedArchivedStudent?.status}
                  </Text>

                  <Text style={styles.detailFieldLabel}>Archive date</Text>
                  <Text style={styles.detailFieldValue}>
                    {formatFullDate(selectedArchivedStudent?.archivedDate)}
                  </Text>

                  <Text style={styles.detailFieldLabel}>Reason</Text>
                  <Text style={styles.detailFieldValue}>
                    {selectedArchivedStudent?.reason}
                  </Text>

                  <Text style={styles.detailFieldLabel}>Archived by</Text>
                  <Text style={[styles.detailFieldValue, { marginBottom: 0 }]}>
                    {selectedArchivedStudent?.archivedBy || '—'}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.donePrimaryBtn}
                  activeOpacity={0.85}
                  onPress={() => setRestoreModalStep('confirm')}
                >
                  <Text style={styles.donePrimaryBtnText}>Restore student</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </SafeAreaView>
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: superAdminColors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: superAdminColors.white,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: superAdminColors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: superAdminColors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: superAdminColors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: superAdminColors.text,
    ...superAdminType.brand,
  },
  brandRole: {
    color: superAdminColors.secondary,
    ...superAdminType.brandCaption,
    marginTop: 1,
  },
  brandWorkspace: {
    color: superAdminColors.secondary,
    ...superAdminType.brandCaption,
    marginTop: 1,
  },
  avatarBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: superAdminColors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 22,
  },
  bulkScrollContent: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 100,
  },
  eyebrow: {
    color: superAdminColors.blue,
    ...superAdminType.eyebrow,
    marginBottom: 4,
  },
  successEyebrow: {
    color: superAdminColors.blue,
    ...superAdminType.eyebrow,
    marginBottom: 4,
  },
  title: {
    color: superAdminColors.text,
    ...superAdminType.title,
    marginBottom: 3,
  },
  subtitle: {
    color: superAdminColors.secondary,
    ...superAdminType.subtitle,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    marginBottom: 16,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: '#1D5CE5',
  },
  segmentBtnInactive: {
    backgroundColor: '#E9EEF6',
  },
  segmentText: {
    fontSize: 14,
    fontWeight: '700',
  },
  segmentTextActive: {
    color: '#FFFFFF',
  },
  segmentTextInactive: {
    color: '#1D5CE5',
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  summaryIconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryTextWrap: {
    flex: 1,
  },
  summaryCount: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  summarySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  reasonPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 14,
  },
  reasonPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  reasonPillActive: {
    backgroundColor: '#1D5CE5',
  },
  reasonPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1D5CE5',
  },
  reasonPillTextActive: {
    color: '#FFFFFF',
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 14,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  filterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#E9EEF6',
    paddingHorizontal: 14,
    borderRadius: 12,
    height: 44,
  },
  filterBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1D5CE5',
  },
  bulkBtn: {
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 14,
  },
  bulkBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  studentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  studentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  studentNo: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  inactiveBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  inactiveBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  archivedBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  archivedBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  metaLine: {
    fontSize: 13,
    color: '#475569',
    marginTop: 3,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 12,
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  detailsBtn: {
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  detailsBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1D5CE5',
  },
  restoreBtn: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  restoreBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1D5CE5',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  detailStudentName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },
  detailFieldLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 2,
  },
  detailFieldValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  selectBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
  },
  selectValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  dropdownList: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  dropdownItem: {
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  dropdownItemActive: {
    backgroundColor: '#EFF6FF',
  },
  dropdownItemText: {
    fontSize: 14,
    color: '#334155',
  },
  dropdownItemTextActive: {
    fontWeight: '700',
    color: '#1D5CE5',
  },
  noticeCard: {
    marginTop: 14,
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  noticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E3A8A',
    marginBottom: 4,
  },
  noticeBody: {
    fontSize: 13,
    color: '#1E40AF',
    lineHeight: 19,
  },
  stickyFooter: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  reviewPrimaryBtn: {
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  reviewPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  singleArchiveBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'flex-end',
  },
  singleBottomSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 26,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 999,
    backgroundColor: '#94A3B8',
    alignSelf: 'center',
    marginBottom: 16,
  },
  singleSheetTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  singleSheetSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginBottom: 16,
  },
  singleReasonChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    marginBottom: 18,
  },
  singleReasonChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 10,
  },
  singleReasonChipActive: {
    backgroundColor: '#EFF6FF',
  },
  singleReasonChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  singleReasonChipTextActive: {
    fontWeight: '700',
    color: '#1D5CE5',
  },
  singleConfirmWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  amberReasonBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  amberReasonLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 2,
  },
  amberReasonValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
  },
  restoreConfirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
  },
  restoreConfirmCenter: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  confirmBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  confirmCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 22,
  },
  confirmEyebrow: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1D5CE5',
    letterSpacing: 0.8,
    marginBottom: 6,
  },
  confirmTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  confirmSubtitle: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 18,
  },
  confirmReasonBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  confirmReasonLabel: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 2,
  },
  confirmReasonValue: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  confirmArchiveBtn: {
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  confirmArchiveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  confirmCancelBtn: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmCancelBtnText: {
    color: '#1D5CE5',
    fontSize: 15,
    fontWeight: '700',
  },
  checkIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  successCardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  successCardDesc: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
  },
  donePrimaryBtn: {
    marginTop: 18,
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  donePrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  sheetBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.4)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  sheetFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
  },
  resetBtn: {
    flex: 1,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  resetBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  applyBtn: {
    flex: 2,
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  applyBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  bottomBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  activeTabPill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  activeTabText: {
    color: '#1D5CE5',
    fontWeight: '700',
  },
});