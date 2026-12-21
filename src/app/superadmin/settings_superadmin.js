import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  RefreshControl,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Modal,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  getSettingsAPI,
  getSettingsSummaryAPI,
  updateAcademicDefaultsAPI,
} from '../../api/Settings/settings_superadmin';
import { superAdminColors, superAdminIcons, superAdminType } from '../../theme/superadmin';

const SEMESTER_OPTIONS = ['1st Semester', '2nd Semester', 'Summer'];
let cachedSettingsData = null;

const normalizeSchoolYear = (value) =>
  String(value ?? '').trim().replace(/[–—]/g, '-');

const getSettingsErrorMessage = (error) => {
  const validationErrors = error?.response?.data?.errors;
  if (validationErrors) {
    for (const messages of Object.values(validationErrors)) {
      if (Array.isArray(messages) && messages[0]) {
        return messages[0];
      }
    }
  }

  return (
    error?.response?.data?.message ||
    error?.message ||
    'Failed to save academic defaults. Please try again.'
  );
};

export default function SettingsSuperadmin() {
  const initialSettings = cachedSettingsData;
  const [schoolYear, setSchoolYear] = useState(
    initialSettings?.default_school_year ??
      initialSettings?.schoolYear ??
      initialSettings?.school_year ??
      '2026–2027'
  );
  const [semester, setSemester] = useState(
    initialSettings?.default_semester ??
      initialSettings?.semester ??
      '1st Semester'
  );
  const [isLoading, setIsLoading] = useState(!initialSettings);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [loadError, setLoadError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  // Edit School Year 3-step flow: null | 'edit' | 'confirm' | 'success'
  const [syFlowStep, setSyFlowStep] = useState(null);
  const [tempSchoolYear, setTempSchoolYear] = useState('2027–2028');
  const [tempSemester, setTempSemester] = useState('1st Semester');

  // Edit Semester 3-step flow: null | 'edit' | 'confirm' | 'success'
  const [semFlowStep, setSemFlowStep] = useState(null);
  const [draftSemesterOnly, setDraftSemesterOnly] = useState('1st Semester');

  const [summary, setSummary] = useState(() => ({
    departments: 0,
    programChairs: 0,
    activeInstructors: 0,
    activeStudents: '0',
    subjects: 0,
    ...(initialSettings?.summary ?? {}),
  }));
  const [studentsBySchoolYear, setStudentsBySchoolYear] = useState(() => {
    if (Array.isArray(initialSettings?.studentsBySchoolYear)) {
      return initialSettings.studentsBySchoolYear;
    }
    if (Array.isArray(initialSettings?.students_by_school_year)) {
      return initialSettings.students_by_school_year;
    }
    return [];
  });

  useEffect(() => {
    let isMounted = true;

    const loadSettings = async () => {
      if (!cachedSettingsData) {
        setIsLoading(true);
      }
      setLoadError('');

      try {
        const [response, summaryResponse] = await Promise.all([
          getSettingsAPI(),
          getSettingsSummaryAPI(),
        ]);
        const responseData = response?.data ?? response;
        const data = responseData?.data ?? responseData;
        const summaryResponseData =
          summaryResponse?.data ?? summaryResponse;
        const summaryData =
          summaryResponseData?.data ?? summaryResponseData;

        if (!isMounted) {
          return;
        }

        if (
          !summaryData ||
          typeof summaryData.departments !== 'number' ||
          typeof summaryData.program_chairs !== 'number' ||
          typeof summaryData.active_instructors !== 'number' ||
          typeof summaryData.active_students !== 'number' ||
          typeof summaryData.subjects !== 'number' ||
          !Array.isArray(summaryData.students_by_school_year)
        ) {
          throw new Error('Settings summary response is missing expected fields.');
        }

        const currentSchoolYear =
          data?.default_school_year ??
          data?.schoolYear ??
          data?.school_year;
        if (currentSchoolYear) {
          setSchoolYear(currentSchoolYear);
        }
        const currentSemester = data?.default_semester ?? data?.semester;
        if (currentSemester) {
          setSemester(currentSemester);
        }

        const loadedSummary = {
          departments: summaryData.departments,
          programChairs: summaryData.program_chairs,
          activeInstructors: summaryData.active_instructors,
          activeStudents: summaryData.active_students,
          subjects: summaryData.subjects,
        };
        const loadedStudentsBySchoolYear =
          summaryData.students_by_school_year.map((record) => ({
            year: record.school_year,
            total: record.count,
            active: record.active ?? '—',
            inactive: record.inactive ?? '—',
          }));

        setSummary(loadedSummary);
        setStudentsBySchoolYear(loadedStudentsBySchoolYear);
        cachedSettingsData = {
          ...data,
          summary: loadedSummary,
          studentsBySchoolYear: loadedStudentsBySchoolYear,
        };
      } catch (error) {
        if (!isMounted) {
          return;
        }
        setLoadError(
          error?.message || 'Failed to load settings. Please try again.'
        );
      } finally {
        if (isMounted) {
          setIsLoading(false);
          setIsRefreshing(false);
        }
      }
    };

    loadSettings();

    return () => {
      isMounted = false;
    };
  }, [refreshKey]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setRefreshKey((key) => key + 1);
  };

  const handleOpenEditSchoolYear = () => {
    setSaveError('');
    setTempSchoolYear(schoolYear);
    setTempSemester(semester);
    setSemFlowStep(null);
    setSyFlowStep('edit');
  };

  const handleConfirmSchoolYearChange = async () => {
    if (isSaving) {
      return;
    }

    const updatedSchoolYear = normalizeSchoolYear(tempSchoolYear);
    const schoolYearChanged =
      updatedSchoolYear !== normalizeSchoolYear(schoolYear);

    setIsSaving(true);
    setSaveError('');

    try {
      const response = await updateAcademicDefaultsAPI({
        default_school_year: updatedSchoolYear,
        default_semester: tempSemester,
        confirm_school_year_change: schoolYearChanged,
      });
      const responseData = response?.data ?? response;
      const data = responseData?.data ?? responseData;
      const savedSchoolYear =
        data?.default_school_year ?? updatedSchoolYear;
      const savedSemester = data?.default_semester ?? tempSemester;

      setSchoolYear(savedSchoolYear);
      setSemester(savedSemester);
      cachedSettingsData = {
        ...(cachedSettingsData ?? {}),
        ...data,
        default_school_year: savedSchoolYear,
        default_semester: savedSemester,
        schoolYear: savedSchoolYear,
        semester: savedSemester,
      };
      setSyFlowStep('success');
    } catch (error) {
      console.error('Failed to update academic defaults:', error?.message);
      setSaveError(getSettingsErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDoneSchoolYearFlow = () => {
    setSyFlowStep(null);
  };

  const handleOpenEditSemester = () => {
    setSaveError('');
    setDraftSemesterOnly(semester);
    setSyFlowStep(null);
    setSemFlowStep('edit');
  };

  const handleConfirmSemesterChange = async () => {
    if (isSaving) {
      return;
    }

    setIsSaving(true);
    setSaveError('');

    try {
      const response = await updateAcademicDefaultsAPI({
        default_school_year: normalizeSchoolYear(schoolYear),
        default_semester: draftSemesterOnly,
      });
      const responseData = response?.data ?? response;
      const data = responseData?.data ?? responseData;
      const savedSchoolYear =
        data?.default_school_year ?? normalizeSchoolYear(schoolYear);
      const savedSemester = data?.default_semester ?? draftSemesterOnly;

      setSchoolYear(savedSchoolYear);
      setSemester(savedSemester);
      cachedSettingsData = {
        ...(cachedSettingsData ?? {}),
        ...data,
        default_school_year: savedSchoolYear,
        default_semester: savedSemester,
        schoolYear: savedSchoolYear,
        semester: savedSemester,
      };
      setSemFlowStep('success');
    } catch (error) {
      console.error('Failed to update academic defaults:', error?.message);
      setSaveError(getSettingsErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  const handleDoneSemesterFlow = () => {
    setSemFlowStep(null);
  };

  // --- UPDATE SCHOOL YEAR SCREEN + CONFIRM MODAL ---
  if (syFlowStep === 'edit' || syFlowStep === 'confirm') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => {
              setSyFlowStep(null);
            }}
          >
            <Ionicons name="chevron-back" size={superAdminIcons.back} color={superAdminColors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.subBrandName}>ScanFusion</Text>
            <Text style={styles.subBrandWorkspace}>SUPERADMIN WORKSPACE</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.editScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>ACADEMIC DEFAULTS</Text>
          <Text style={styles.title}>Update school year</Text>
          <Text style={styles.subtitle}>
            These defaults apply across all departments.
          </Text>

          <View style={styles.editCard}>
            <Text style={styles.fieldLabel}>Default School Year</Text>
            <TextInput
              style={styles.schoolYearInput}
              value={tempSchoolYear}
              onChangeText={setTempSchoolYear}
              placeholder="e.g. 2027-2028"
              placeholderTextColor="#94A3B8"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
            />

            <Text style={[styles.fieldLabel, { marginTop: 18 }]}>
              Default Semester
            </Text>
            <View style={styles.radioGroup}>
              {SEMESTER_OPTIONS.map((semOpt) => {
                const isSelected = tempSemester === semOpt;
                return (
                  <TouchableOpacity
                    key={semOpt}
                    style={[
                      styles.radioPill,
                      isSelected && styles.radioPillSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setTempSemester(semOpt)}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        isSelected && styles.radioOuterSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <Text
                      style={[
                        styles.radioLabel,
                        isSelected && styles.radioLabelSelected,
                      ]}
                    >
                      {semOpt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.amberNoticeCard}>
            <Text style={styles.amberNoticeTitle}>
              Previous-year students become inactive
            </Text>
            <Text style={styles.amberNoticeBody}>
              Changing from {schoolYear} to {tempSchoolYear} automatically marks
              students from previous school years inactive.
            </Text>
          </View>
        </ScrollView>

        <View style={styles.stickyFooter}>
          <TouchableOpacity
            style={styles.stickyPrimaryBtn}
            activeOpacity={0.85}
            onPress={() => setSyFlowStep('confirm')}
          >
            <Text style={styles.primaryBtnText}>Confirm school-year change</Text>
          </TouchableOpacity>
        </View>

        {/* Confirm Action Modal */}
        <Modal
          visible={syFlowStep === 'confirm'}
          transparent
          animationType="fade"
          onRequestClose={() => setSyFlowStep('edit')}
        >
          <View style={styles.confirmBackdrop}>
            <View style={styles.confirmCard}>
              <Text style={styles.confirmEyebrow}>CONFIRM ACTION</Text>
              <Text style={styles.confirmTitle}>
                Change school year to {tempSchoolYear}?
              </Text>
              <Text style={styles.confirmSubtitle}>
                The default school year will change for every department.
              </Text>

              <View style={styles.amberModalBox}>
                <Text style={styles.amberNoticeTitle}>
                  Previous-year students become inactive
                </Text>
                <Text style={styles.amberNoticeBody}>
                  This automatically marks students from earlier school years as
                  inactive.
                </Text>
              </View>

              {saveError ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorText}>{saveError}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.confirmPrimaryBtn}
                activeOpacity={0.85}
                onPress={handleConfirmSchoolYearChange}
                disabled={isSaving}
              >
                <Text style={styles.primaryBtnText}>
                  {isSaving ? 'Saving...' : 'Change school year'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmCancelBtn}
                activeOpacity={0.8}
                onPress={() => setSyFlowStep('edit')}
                disabled={isSaving}
              >
                <Text style={styles.confirmCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  // --- ACADEMIC DEFAULTS UPDATED SUCCESS SCREEN (SCHOOL YEAR) ---
  if (syFlowStep === 'success') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={handleDoneSchoolYearFlow}
          >
            <Ionicons name="chevron-back" size={superAdminIcons.back} color={superAdminColors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.subBrandName}>ScanFusion</Text>
            <Text style={styles.subBrandWorkspace}>SUPERADMIN WORKSPACE</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>SUCCESS FEEDBACK</Text>
          <Text style={styles.successTitle}>Academic defaults updated</Text>

          <View style={[styles.card, { marginTop: 18 }]}>
            <View style={styles.checkIconBox}>
              <Ionicons
                name="checkmark-circle-outline"
                size={24}
                color="#15803D"
              />
            </View>
            <Text style={styles.successCardTitle}>Academic defaults updated</Text>
            <Text style={styles.successCardDesc}>
              The new academic defaults have been saved.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={handleDoneSchoolYearFlow}
          >
            <Text style={styles.primaryBtnText}>Done</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // --- UPDATE SEMESTER SCREEN + CONFIRM MODAL ---
  if (semFlowStep === 'edit' || semFlowStep === 'confirm') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={() => setSemFlowStep(null)}
          >
            <Ionicons name="chevron-back" size={superAdminIcons.back} color={superAdminColors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.subBrandName}>ScanFusion</Text>
            <Text style={styles.subBrandWorkspace}>SUPERADMIN WORKSPACE</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.editScrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>ACADEMIC DEFAULTS</Text>
          <Text style={styles.title}>Update semester</Text>
          <Text style={styles.subtitle}>
            These defaults apply across all departments.
          </Text>

          <View style={styles.editCard}>
            <Text style={styles.fieldLabel}>Default School Year</Text>
            <View style={styles.readonlyBox}>
              <Text style={styles.readonlyValue}>{schoolYear}</Text>
            </View>

            <Text style={[styles.fieldLabel, { marginTop: 18 }]}>
              Default Semester
            </Text>
            <View style={styles.radioGroup}>
              {SEMESTER_OPTIONS.map((semOpt) => {
                const isSelected = draftSemesterOnly === semOpt;
                return (
                  <TouchableOpacity
                    key={semOpt}
                    style={[
                      styles.radioPill,
                      isSelected && styles.radioPillSelected,
                    ]}
                    activeOpacity={0.8}
                    onPress={() => setDraftSemesterOnly(semOpt)}
                  >
                    <View
                      style={[
                        styles.radioOuter,
                        isSelected && styles.radioOuterSelected,
                      ]}
                    >
                      {isSelected && <View style={styles.radioInner} />}
                    </View>
                    <Text
                      style={[
                        styles.radioLabel,
                        isSelected && styles.radioLabelSelected,
                      ]}
                    >
                      {semOpt}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>

        <View style={styles.stickyFooter}>
          <TouchableOpacity
            style={styles.stickyPrimaryBtn}
            activeOpacity={0.85}
            onPress={() => setSemFlowStep('confirm')}
          >
            <Text style={styles.primaryBtnText}>Confirm semester change</Text>
          </TouchableOpacity>
        </View>

        {/* Confirm Semester Modal */}
        <Modal
          visible={semFlowStep === 'confirm'}
          transparent
          animationType="fade"
          onRequestClose={() => setSemFlowStep('edit')}
        >
          <View style={styles.confirmBackdrop}>
            <View style={styles.confirmCard}>
              <Text style={styles.confirmEyebrow}>CONFIRM ACTION</Text>
              <Text style={styles.confirmTitle}>
                Change semester to {draftSemesterOnly}?
              </Text>
              <Text style={styles.confirmSubtitle}>
                The default semester will change for every department.
              </Text>

              {saveError ? (
                <View style={styles.errorCard}>
                  <Text style={styles.errorText}>{saveError}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.confirmPrimaryBtn}
                activeOpacity={0.85}
                onPress={handleConfirmSemesterChange}
                disabled={isSaving}
              >
                <Text style={styles.primaryBtnText}>
                  {isSaving ? 'Saving...' : 'Change semester'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.confirmCancelBtn}
                activeOpacity={0.8}
                onPress={() => setSemFlowStep('edit')}
                disabled={isSaving}
              >
                <Text style={styles.confirmCancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    );
  }

  // --- ACADEMIC DEFAULTS UPDATED SUCCESS SCREEN (SEMESTER) ---
  if (semFlowStep === 'success') {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

        <View style={styles.subHeader}>
          <TouchableOpacity
            style={styles.backBtn}
            activeOpacity={0.75}
            onPress={handleDoneSemesterFlow}
          >
            <Ionicons name="chevron-back" size={superAdminIcons.back} color={superAdminColors.text} />
          </TouchableOpacity>
          <View>
            <Text style={styles.subBrandName}>ScanFusion</Text>
            <Text style={styles.subBrandWorkspace}>SUPERADMIN WORKSPACE</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>SUCCESS FEEDBACK</Text>
          <Text style={styles.successTitle}>Academic defaults updated</Text>

          <View style={[styles.card, { marginTop: 18 }]}>
            <View style={styles.checkIconBox}>
              <Ionicons
                name="checkmark-circle-outline"
                size={24}
                color="#15803D"
              />
            </View>
            <Text style={styles.successCardTitle}>Academic defaults updated</Text>
            <Text style={styles.successCardDesc}>
              The new academic defaults have been saved.
            </Text>
          </View>

          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={handleDoneSemesterFlow}
          >
            <Text style={styles.primaryBtnText}>Done</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // --- MAIN SETTINGS SCREEN ---
  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.brandGroup}>
          <View style={styles.logoBox}>
            <MaterialCommunityIcons name="qrcode-scan" size={superAdminIcons.brand} color="#FFFFFF" />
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
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[superAdminColors.blue]}
            tintColor={superAdminColors.blue}
          />
        }
      >
        <Text style={styles.eyebrow}>SYSTEM CONFIGURATION</Text>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>
          Manage the academic defaults for all departments.
        </Text>

        {isLoading ? (
          <View style={styles.card}>
            <Text style={styles.statusText}>Loading settings...</Text>
          </View>
        ) : null}

        {loadError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{loadError}</Text>
          </View>
        ) : null}

        {/* Academic Defaults Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeading}>Academic defaults</Text>

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Default School Year</Text>
            <Text style={styles.rowValue}>{schoolYear}</Text>
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.row}>
            <Text style={styles.rowLabel}>Default Semester</Text>
            <Text style={styles.rowValue}>{semester}</Text>
          </View>

          <TouchableOpacity
            style={styles.primaryBtn}
            activeOpacity={0.85}
            onPress={handleOpenEditSchoolYear}
          >
            <Text style={styles.primaryBtnText}>Edit school year</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.secondaryBtn}
            activeOpacity={0.85}
            onPress={handleOpenEditSemester}
          >
            <Text style={styles.secondaryBtnText}>Edit semester</Text>
          </TouchableOpacity>
        </View>

        {/* Notice Banner */}
        <View style={styles.noticeCard}>
          <Text style={styles.noticeTitle}>Changing the school year</Text>
          <Text style={styles.noticeBody}>
            Students from previous school years will automatically become inactive.
          </Text>
        </View>

        {/* System Summary Card */}
        <View style={[styles.card, styles.summaryCard]}>
          <Text style={[styles.cardHeading, styles.summaryHeading]}>
            System summary
          </Text>

          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Departments</Text>
            <Text style={styles.summaryValue}>{summary.departments}</Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Program Chairs</Text>
            <Text style={styles.summaryValue}>{summary.programChairs}</Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Active instructors</Text>
            <Text style={styles.summaryValue}>{summary.activeInstructors}</Text>
          </View>

          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Active students</Text>
            <Text style={styles.summaryValue}>{summary.activeStudents}</Text>
          </View>

          <View style={[styles.summaryItem, styles.lastSummaryItem]}>
            <Text style={styles.summaryLabel}>Subjects</Text>
            <Text style={styles.summaryValue}>{summary.subjects}</Text>
          </View>
        </View>

        <Text style={styles.schoolYearSectionTitle}>Students by School Year</Text>
        {studentsBySchoolYear.length === 0 && !isLoading ? (
          <View style={styles.schoolYearCard}>
            <Text style={styles.statusText}>No school year records found.</Text>
          </View>
        ) : (
          studentsBySchoolYear.map((schoolYearSummary) => {
            const isCurrentYear = schoolYearSummary.year === schoolYear;

            return (
              <View style={styles.schoolYearCard} key={schoolYearSummary.year}>
                <View style={styles.schoolYearCardHeader}>
                  <Text style={styles.schoolYearName}>
                    {schoolYearSummary.year}
                  </Text>
                  <View
                    style={[
                      styles.schoolYearBadge,
                      !isCurrentYear && styles.previousYearBadge,
                    ]}
                  >
                    <Text
                      style={[
                        styles.schoolYearBadgeText,
                        !isCurrentYear && styles.previousYearBadgeText,
                      ]}
                    >
                      {isCurrentYear ? 'Current year' : 'Previous year'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.schoolYearStats}>
                  {schoolYearSummary.total} total · {schoolYearSummary.active} active ·{' '}
                  {schoolYearSummary.inactive} inactive
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/superadmin/saDashboard')}
        >
          <Ionicons name="grid-outline" size={superAdminIcons.tab} color={superAdminColors.muted} />
          <Text style={styles.tabText}>Dashboard</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/superadmin/saManage')}
        >
          <Ionicons name="options-outline" size={superAdminIcons.tab} color={superAdminColors.muted} />
          <Text style={styles.tabText}>Manage</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/superadmin/archive_superadmin')}
        >
          <Ionicons name="archive-outline" size={superAdminIcons.tab} color={superAdminColors.muted} />
          <Text style={styles.tabText}>Archive</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.activePill}>
            <Ionicons name="settings-outline" size={superAdminIcons.tab} color={superAdminColors.blue} />
          </View>
          <Text style={styles.activeTabText}>Settings</Text>
        </TouchableOpacity>
      </View>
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
  subHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: superAdminColors.white,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: superAdminColors.border,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: superAdminColors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subBrandName: {
    color: superAdminColors.text,
    ...superAdminType.brand,
  },
  subBrandWorkspace: {
    color: superAdminColors.secondary,
    ...superAdminType.brandCaption,
    marginTop: 1,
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
  editScrollContent: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 104,
  },
  eyebrow: {
    color: superAdminColors.blue,
    ...superAdminType.eyebrow,
    marginBottom: 4,
  },
  title: {
    color: superAdminColors.text,
    ...superAdminType.title,
    marginBottom: 3,
  },
  successTitle: {
    color: superAdminColors.text,
    ...superAdminType.title,
    marginBottom: 3,
  },
  subtitle: {
    color: superAdminColors.secondary,
    ...superAdminType.subtitle,
    marginBottom: 18,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  errorText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#B91C1C',
    lineHeight: 19,
  },
  statusText: {
    fontSize: 14,
    color: '#64748B',
    lineHeight: 20,
  },
  editCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  cardHeading: {
    color: superAdminColors.text,
    ...superAdminType.sectionTitle,
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  schoolYearInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
    fontSize: 15,
    fontWeight: '500',
    color: '#0F172A',
  },
  readonlyBox: {
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 48,
  },
  readonlyValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#475569',
  },
  radioGroup: {
    gap: 10,
  },
  radioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  radioPillSelected: {
    backgroundColor: '#EFF6FF',
  },
  radioOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#475569',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#1D5CE5',
  },
  radioInner: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#1D5CE5',
  },
  radioLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  radioLabelSelected: {
    fontWeight: '700',
    color: '#1D5CE5',
  },
  amberNoticeCard: {
    marginTop: 14,
    backgroundColor: '#FEF3C7',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  amberModalBox: {
    backgroundColor: '#FEF3C7',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    marginBottom: 18,
  },
  amberNoticeTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#92400E',
    marginBottom: 4,
  },
  amberNoticeBody: {
    fontSize: 13,
    color: '#92400E',
    lineHeight: 19,
  },
  stickyFooter: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  stickyPrimaryBtn: {
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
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
    lineHeight: 28,
    marginBottom: 8,
  },
  confirmSubtitle: {
    fontSize: 14,
    color: '#475569',
    lineHeight: 20,
    marginBottom: 16,
  },
  confirmPrimaryBtn: {
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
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
  checkIconBox: {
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
  summaryCard: {
    padding: 12,
    marginBottom: 8,
  },
  summaryHeading: {
    fontSize: 14,
    marginBottom: 8,
  },
  summaryLabel: {
    fontSize: 11,
    color: '#64748B',
  },
  summaryValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  rowDivider: {
    height: 1,
    backgroundColor: '#EEF2F6',
    marginVertical: 10,
  },
  rowLabel: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '400',
  },
  rowValue: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  primaryBtn: {
    backgroundColor: '#1D5CE5',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 14,
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 10,
  },
  secondaryBtnText: {
    color: '#0F172A',
    fontSize: 14.5,
    fontWeight: '700',
  },
  noticeCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  noticeTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#1E3A8A',
    marginBottom: 3,
  },
  noticeBody: {
    fontSize: 12.5,
    color: '#1E40AF',
    lineHeight: 18,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  lastSummaryItem: {
    borderBottomWidth: 0,
  },
  schoolYearSectionTitle: {
    color: superAdminColors.text,
    ...superAdminType.sectionTitle,
    marginTop: 10,
    marginBottom: 10,
  },
  schoolYearCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  schoolYearCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  schoolYearName: {
    color: superAdminColors.text,
    ...superAdminType.cardTitle,
  },
  schoolYearBadge: {
    backgroundColor: superAdminColors.activeBackground,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 9,
  },
  previousYearBadge: {
    backgroundColor: superAdminColors.inactiveBackground,
  },
  schoolYearBadgeText: {
    ...superAdminType.pill,
    color: superAdminColors.activeText,
  },
  previousYearBadgeText: {
    color: superAdminColors.secondary,
  },
  schoolYearStats: {
    fontSize: 13,
    color: '#475569',
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    paddingVertical: 8,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activePill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tabText: {
    fontSize: 10,
    fontWeight: '600',
    color: superAdminColors.muted,
  },
  activeTabText: {
    fontSize: 10,
    fontWeight: '700',
    color: superAdminColors.blue,
  },
});