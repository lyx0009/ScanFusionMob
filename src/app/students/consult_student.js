import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import axiosInstance from '../../helpers/axiosInstance';

const colors = {
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#586F8C',
  blue: '#2D63FF',
  border: '#DCE6F2',
  lightBlue: '#E8F0FF',
  softGreenBg: '#E6F5EC',
  green: '#16A34A',
  white: '#FFFFFF',
  background: '#F7F9FC',
  overlay: 'rgba(15, 23, 42, 0.42)',
};

const WEEKDAY_HEADERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

// December 2026 starts on Tuesday (index 1 in Mon-Sun grid)
const DECEMBER_2026_CELLS = [
  { key: 'pad-0', day: null },
  ...Array.from({ length: 31 }, (_, i) => ({ key: `dec-${i + 1}`, day: i + 1 })),
  { key: 'pad-1', day: null },
  { key: 'pad-2', day: null },
  { key: 'pad-3', day: null },
];

function formatTimeRange(slot) {
  if (typeof slot?.time === 'string' && slot.time.trim()) {
    return slot.time.trim();
  }
  const start = slot?.start_time || slot?.time_start || slot?.startTime;
  const end = slot?.end_time || slot?.time_end || slot?.endTime;
  if (start && end) return `${start}–${end}`;
  return start || 'Available hours';
}

function formatDayLabel(group, dayNumber) {
  if (typeof group?.dayLabel === 'string' && group.dayLabel.trim()) {
    return group.dayLabel.trim();
  }
  if (typeof group?.day_label === 'string' && group.day_label.trim()) {
    return group.day_label.trim();
  }
  const rawDate = group?.date || group?.consultation_date;
  if (rawDate) {
    const parsed = new Date(`${String(rawDate).slice(0, 10)}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }
  }
  return dayNumber ? `Dec ${dayNumber}` : 'Scheduled hours';
}

function resolveDayNumber(group) {
  if (group?.day != null && Number.isFinite(Number(group.day))) {
    return Number(group.day);
  }
  const rawDate = group?.date || group?.consultation_date;
  if (rawDate) {
    const parsed = new Date(`${String(rawDate).slice(0, 10)}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.getDate();
    }
  }
  return null;
}

function normalizeConsultationsPayload(payload) {
  const root = payload?.data ?? payload;
  const rawList = Array.isArray(root)
    ? root
    : Array.isArray(root?.instructors)
      ? root.instructors
      : Array.isArray(root?.data)
        ? root.data
        : null;

  if (!rawList) {
    throw new Error('The consultation response is missing instructor schedules.');
  }

  return rawList.map((inst, instIdx) => {
    const fullName =
      inst?.name ||
      [inst?.first_name, inst?.last_name].filter(Boolean).join(' ').trim() ||
      'Instructor';

    const shortName =
      inst?.shortName ||
      inst?.short_name ||
      fullName.split(/\s+/).slice(-1)[0] ||
      fullName;

    const rawGroups = Array.isArray(inst?.scheduleGroups)
      ? inst.scheduleGroups
      : Array.isArray(inst?.schedule_groups)
        ? inst.schedule_groups
        : Array.isArray(inst?.schedules)
          ? inst.schedules
          : [];

    const scheduleGroups = rawGroups.map((group, grpIdx) => {
      const dayNum = resolveDayNumber(group);
      const rawSlots = Array.isArray(group?.slots) ? group.slots : [];

      return {
        id: group?.id ?? `group-${instIdx}-${grpIdx}`,
        day: dayNum,
        dayLabel: formatDayLabel(group, dayNum),
        slots: rawSlots.map((slot, slotIdx) => ({
          id: slot?.id ?? `slot-${instIdx}-${grpIdx}-${slotIdx}`,
          time: formatTimeRange(slot),
          audience: slot?.audience || slot?.course_code || slot?.subject || 'All students',
          note:
            slot?.note ||
            slot?.notes ||
            [slot?.room || slot?.location, slot?.remarks].filter(Boolean).join(' · ') ||
            'Walk-in consultation hours.',
        })),
      };
    });

    return {
      id: String(inst?.id ?? inst?.instructor_id ?? `inst-${instIdx + 1}`),
      name: fullName,
      shortName,
      department:
        inst?.department || inst?.department_name || inst?.subject || 'Faculty',
      scheduleGroups,
    };
  });
}

async function requestStudentConsultations() {
  const response = await axiosInstance.get('/student/consultations');
  return normalizeConsultationsPayload(response.data);
}

function getConsultationsErrorMessage(error) {
  return (
    error?.response?.data?.message ||
    error?.message ||
    'Could not load consultation schedules. Check your connection and try again.'
  );
}

export default function ConsultStudent() {
  const [instructors, setInstructors] = useState([]);
  const [consultLoading, setConsultLoading] = useState(true);
  const [consultError, setConsultError] = useState('');

  const [selectedInstructorId, setSelectedInstructorId] = useState(null);
  const [instructorSheetOpen, setInstructorSheetOpen] = useState(false);

  const [viewMode, setViewMode] = useState('List');
  const [selectedDay, setSelectedDay] = useState(null);

  const [accountInfo, setAccountInfo] = useState({
    fullName: 'Student User',
    email: 'student@scanfusion.edu',
  });

  const [accountSheetOpen, setAccountSheetOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadConsultations = useCallback(async () => {
    try {
      const list = await requestStudentConsultations();
      setInstructors(list);
      setSelectedInstructorId((prev) => {
        if (prev && list.some((inst) => inst.id === prev)) return prev;
        return list[0]?.id ?? null;
      });
      setConsultError('');
    } catch (error) {
      console.error('Could not load consultations:', error);
      setConsultError(getConsultationsErrorMessage(error));
    } finally {
      setConsultLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    requestStudentConsultations()
      .then((list) => {
        if (!isMounted) return;
        setInstructors(list);
        setSelectedInstructorId(list[0]?.id ?? null);
        setConsultError('');
      })
      .catch((error) => {
        if (!isMounted) return;
        console.error('Could not load consultations:', error);
        setConsultError(getConsultationsErrorMessage(error));
      })
      .finally(() => {
        if (isMounted) setConsultLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const selectedInstructor = useMemo(
    () =>
      instructors.find((inst) => inst.id === selectedInstructorId) ||
      instructors[0] ||
      null,
    [instructors, selectedInstructorId],
  );

  const scheduleGroups = selectedInstructor?.scheduleGroups || [];
  const hasAvailability = scheduleGroups.length > 0;

  const availableByDay = useMemo(() => {
    const map = {};
    scheduleGroups.forEach((group) => {
      if (group.day != null) {
        map[group.day] = group;
      }
    });
    return map;
  }, [scheduleGroups]);

  const calendarRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < DECEMBER_2026_CELLS.length; i += 7) {
      rows.push(DECEMBER_2026_CELLS.slice(i, i + 7));
    }
    return rows;
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadStudentProfile = async () => {
      try {
        const storedUser = await AsyncStorage.getItem('user');
        if (!storedUser) return;

        const user = JSON.parse(storedUser);
        const fullName =
          typeof user?.name === 'string' && user.name.trim()
            ? user.name.trim()
            : [user?.first_name ?? user?.firstName, user?.last_name ?? user?.lastName]
                .filter((v) => typeof v === 'string' && v.trim())
                .join(' ')
                .trim();

        const resolvedFirst =
          user?.first_name ??
          user?.firstName ??
          (fullName ? fullName.split(/\s+/)[0] : '');

        if (!isMounted) return;

        setAccountInfo({
          fullName: fullName || resolvedFirst || 'Student User',
          email:
            typeof user?.email === 'string' && user.email.trim()
              ? user.email.trim()
              : 'student@scanfusion.edu',
        });
      } catch (error) {
        console.error('Could not load student profile:', error);
      }
    };

    loadStudentProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleSelectInstructor = (instructorId) => {
    setSelectedInstructorId(instructorId);
    setSelectedDay(null);
    setInstructorSheetOpen(false);
  };

  const openAccountSheet = () => {
    setLogoutConfirmOpen(false);
    setAccountSheetOpen(true);
  };

  const closeAccountFlow = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(false);
  };

  const handleOpenLogoutConfirm = () => {
    setAccountSheetOpen(false);
    setLogoutConfirmOpen(true);
  };

  const handleStaySignedIn = () => {
    setLogoutConfirmOpen(false);
  };

  const handleConfirmLogout = async () => {
    try {
      setLoggingOut(true);
      await AsyncStorage.multiRemove(['user', 'token', 'auth_token']).catch(
        () => null,
      );
      setLogoutConfirmOpen(false);
      setAccountSheetOpen(false);
      setSignedOut(true);
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setLoggingOut(false);
    }
  };

  const handleSignInAgain = () => {
    setSignedOut(false);
    router.replace('/login');
  };

  const selectedGroup = selectedDay ? availableByDay[selectedDay] : null;

  if (signedOut) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.brandMark}>
              <Ionicons name="scan-outline" size={20} color={colors.white} />
            </View>
            <View style={styles.brandCopy}>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandRole}>STUDENT</Text>
            </View>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>SCANFUSION</Text>
          <Text style={styles.title}>You&apos;re signed out</Text>
          <Text style={styles.subtitle}>Your learning progress is saved.</Text>

          <View style={styles.signedOutCard}>
            <View style={styles.checkCircle}>
              <Ionicons name="checkmark" size={21} color={colors.green} />
            </View>
            <Text style={styles.signedOutTitle}>See you soon</Text>
            <Text style={styles.signedOutText}>
              Sign in again to explore the student experience again.
            </Text>

            <Pressable
              accessibilityRole="button"
              onPress={handleSignInAgain}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>Sign in again</Text>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.white} />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <View style={styles.brandMark}>
            <Ionicons name="scan-outline" size={20} color={colors.white} />
          </View>
          <View style={styles.brandCopy}>
            <Text style={styles.brandName}>ScanFusion</Text>
            <Text style={styles.brandRole}>STUDENT</Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open account menu"
          onPress={openAccountSheet}
          hitSlop={8}
          style={({ pressed }) => [
            styles.profileButton,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="person-outline" size={20} color={colors.text} />
        </Pressable>
      </View>

      {/* Content */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>INSTRUCTOR SUPPORT</Text>
        <Text style={styles.title}>Consultation</Text>
        <Text style={styles.subtitle}>Find a time to speak with your instructor.</Text>

        {consultError ? (
          <View style={styles.errorCard}>
            <Text style={styles.errorText}>{consultError}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setConsultLoading(true);
                setConsultError('');
                loadConsultations();
              }}
              style={({ pressed }) => [styles.retryBtn, pressed && styles.pressed]}
            >
              <Text style={styles.retryBtnText}>Try again</Text>
            </Pressable>
          </View>
        ) : null}

        {/* Instructor Selector */}
        <TouchableOpacity
          style={styles.selectorCard}
          activeOpacity={0.85}
          disabled={consultLoading || instructors.length === 0}
          onPress={() => setInstructorSheetOpen(true)}
        >
          <View style={styles.selectorIconBox}>
            <Ionicons name="chatbox-outline" size={20} color={colors.blue} />
          </View>
          <View style={styles.selectorBody}>
            <Text style={styles.instructorName}>
              {consultLoading
                ? 'Loading instructors…'
                : selectedInstructor?.name || 'No instructors available'}
            </Text>
            <Text style={styles.selectHint}>SELECT INSTRUCTOR</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.blue} />
        </TouchableOpacity>

        {/* Walk-in Notice */}
        <View style={styles.walkInCard}>
          <Text style={styles.walkInTitle}>Walk-in consultation</Text>
          <Text style={styles.walkInDesc}>
            No appointment needed. Visit the instructor during these available hours.
          </Text>
        </View>

        {consultLoading ? (
          <View style={styles.emptyAvailabilityCard}>
            <Text style={styles.emptyAvailabilityDesc}>
              Loading consultation hours…
            </Text>
          </View>
        ) : hasAvailability ? (
          <>
            {/* List / Calendar Toggle */}
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[
                  styles.toggleBtn,
                  viewMode === 'List' ? styles.toggleActive : styles.toggleInactive,
                ]}
                activeOpacity={0.85}
                onPress={() => setViewMode('List')}
              >
                <Text
                  style={[
                    styles.toggleText,
                    viewMode === 'List'
                      ? styles.toggleTextActive
                      : styles.toggleTextInactive,
                  ]}
                >
                  List
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.toggleBtn,
                  viewMode === 'Calendar'
                    ? styles.toggleActive
                    : styles.toggleInactive,
                ]}
                activeOpacity={0.85}
                onPress={() => setViewMode('Calendar')}
              >
                <Text
                  style={[
                    styles.toggleText,
                    viewMode === 'Calendar'
                      ? styles.toggleTextActive
                      : styles.toggleTextInactive,
                  ]}
                >
                  Calendar
                </Text>
              </TouchableOpacity>
            </View>

            {viewMode === 'List' ? (
              <View style={styles.groupsWrap}>
                {scheduleGroups.map((group) => (
                  <View key={group.id} style={styles.dayBlock}>
                    <Text style={styles.dayLabel}>{group.dayLabel}</Text>
                    {group.slots.map((slot) => (
                      <View key={slot.id} style={styles.slotCard}>
                        <View style={styles.clockBox}>
                          <Ionicons name="time-outline" size={20} color={colors.blue} />
                        </View>
                        <View style={styles.slotBody}>
                          <Text style={styles.slotTime}>{slot.time}</Text>
                          <Text style={styles.slotAudience}>{slot.audience}</Text>
                          <Text style={styles.slotNote}>{slot.note}</Text>
                        </View>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.calendarCard}>
                <Text style={styles.calendarMonthTitle}>December 2026</Text>

                <View style={styles.weekdayRow}>
                  {WEEKDAY_HEADERS.map((label, idx) => (
                    <Text key={`wd-${idx}`} style={styles.weekdayText}>
                      {label}
                    </Text>
                  ))}
                </View>

                {calendarRows.map((row, rIdx) => (
                  <View key={`row-${rIdx}`} style={styles.weekRow}>
                    {row.map((cell) => {
                      if (!cell.day) {
                        return (
                          <View key={cell.key} style={styles.dayCell}>
                            <Text style={styles.emptyDot}>·</Text>
                          </View>
                        );
                      }

                      const hasSlot = Boolean(availableByDay[cell.day]);
                      const isSelected = selectedDay === cell.day;

                      return (
                        <TouchableOpacity
                          key={cell.key}
                          activeOpacity={0.8}
                          onPress={() =>
                            setSelectedDay((prev) =>
                              prev === cell.day ? null : cell.day,
                            )
                          }
                          style={[
                            styles.dayCell,
                            hasSlot && styles.availableDayCell,
                            isSelected && styles.selectedDayCell,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayNumberText,
                              hasSlot && styles.availableDayText,
                              isSelected && styles.selectedDayText,
                            ]}
                          >
                            {cell.day}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                ))}

                <Text style={styles.calendarHint}>
                  Blue dates have available hours. Tap a date for details.
                </Text>

                {selectedDay ? (
                  <View style={styles.dayDetailBox}>
                    <Text style={styles.dayDetailHeading}>
                      {selectedGroup
                        ? `${selectedGroup.dayLabel} · Available hours`
                        : `Dec ${selectedDay}, 2026`}
                    </Text>
                    {selectedGroup ? (
                      selectedGroup.slots.map((slot) => (
                        <View key={slot.id} style={styles.dayDetailSlot}>
                          <Text style={styles.dayDetailTime}>{slot.time}</Text>
                          <Text style={styles.dayDetailMeta}>{slot.audience}</Text>
                          <Text style={styles.dayDetailMeta}>{slot.note}</Text>
                        </View>
                      ))
                    ) : (
                      <Text style={styles.dayDetailMeta}>
                        No walk-in consultation hours scheduled on this date.
                      </Text>
                    )}
                  </View>
                ) : null}
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyAvailabilityCard}>
            <View style={styles.emptyClockIcon}>
              <Ionicons name="time-outline" size={22} color={colors.blue} />
            </View>
            <Text style={styles.emptyAvailabilityTitle}>
              No upcoming availability
            </Text>
            <Text style={styles.emptyAvailabilityDesc}>
              {selectedInstructor
                ? `${selectedInstructor.shortName} hasn't posted consultation hours. Check back later or choose another instructor.`
                : 'No consultation schedules are available right now.'}
            </Text>

            {instructors.length > 0 ? (
              <TouchableOpacity
                style={styles.chooseInstructorBtn}
                activeOpacity={0.85}
                onPress={() => setInstructorSheetOpen(true)}
              >
                <Text style={styles.chooseInstructorBtnText}>Choose instructor</Text>
              </TouchableOpacity>
            ) : null}
          </View>
        )}
      </ScrollView>

      {/* Bottom Navigation */}
      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/dashboard_student')}
        >
          <Ionicons name="home-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Home</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/learn_student')}
        >
          <Ionicons name="book-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Learn</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/scan_student')}
        >
          <View style={styles.scanTabBox}>
            <Ionicons name="scan" size={20} color={colors.white} />
          </View>
          <Text style={styles.tabText}>Scan</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.tabItem}
          activeOpacity={0.75}
          onPress={() => router.replace('/students/progress_student')}
        >
          <Ionicons name="bar-chart-outline" size={20} color={colors.secondary} />
          <Text style={styles.tabText}>Progress</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.tabItem} activeOpacity={1}>
          <View style={styles.activePill}>
            <Ionicons name="chatbox" size={20} color={colors.blue} />
          </View>
          <Text style={styles.activeTabText}>Consult</Text>
        </TouchableOpacity>
      </View>

      {/* Sheet: Choose an instructor */}
      <Modal
        visible={instructorSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setInstructorSheetOpen(false)}
      >
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalDismiss}
            onPress={() => setInstructorSheetOpen(false)}
          />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Choose an instructor</Text>
            <Text style={styles.sheetSubtitle}>
              Select an instructor to see their walk-in hours.
            </Text>

            <View style={styles.instructorOptionList}>
              {instructors.map((inst) => (
                <TouchableOpacity
                  key={inst.id}
                  style={styles.instructorOptionCard}
                  activeOpacity={0.85}
                  onPress={() => handleSelectInstructor(inst.id)}
                >
                  <View style={styles.selectorIconBox}>
                    <Ionicons
                      name="chatbox-outline"
                      size={18}
                      color={colors.blue}
                    />
                  </View>
                  <View style={styles.selectorBody}>
                    <Text style={styles.instructorOptionName}>{inst.name}</Text>
                    <Text style={styles.instructorOptionDept}>
                      {inst.department}
                    </Text>
                  </View>
                  <Ionicons
                    name="chevron-forward"
                    size={18}
                    color={colors.blue}
                  />
                </TouchableOpacity>
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setInstructorSheetOpen(false)}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.cancelSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Sheet 1: Your account */}
      <Modal
        visible={accountSheetOpen}
        transparent
        animationType="fade"
        onRequestClose={closeAccountFlow}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={closeAccountFlow} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Your account</Text>

            <View style={styles.profileCard}>
              <Text style={styles.profileName}>{accountInfo.fullName}</Text>
              <Text style={styles.profileEmail}>{accountInfo.email}</Text>
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={handleOpenLogoutConfirm}
              style={({ pressed }) => [
                styles.secondaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Logout</Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={closeAccountFlow}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Close</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Sheet 2: Log out of ScanFusion? */}
      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={handleStaySignedIn}
      >
        <View style={styles.modalBackdrop}>
          <Pressable style={styles.modalDismiss} onPress={handleStaySignedIn} />
          <View style={styles.sheetContainer}>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Log out of ScanFusion?</Text>
            <Text style={styles.sheetSubtitle}>
              Your learning progress will be here when you return.
            </Text>

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleConfirmLogout}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.primaryButtonText}>
                {loggingOut ? 'Logging out...' : 'Log out'}
              </Text>
            </Pressable>

            <Pressable
              accessibilityRole="button"
              disabled={loggingOut}
              onPress={handleStaySignedIn}
              style={({ pressed }) => [
                styles.secondaryButton,
                styles.buttonSpacing,
                pressed && styles.pressed,
              ]}
            >
              <Text style={styles.secondaryButtonText}>Stay signed in</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.white,
    paddingHorizontal: 19,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  brandMark: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: colors.navy,
    marginRight: 12,
  },
  brandCopy: {
    flex: 1,
  },
  brandName: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
    lineHeight: 21,
  },
  brandRole: {
    color: colors.secondary,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    marginTop: 2,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightBlue,
    marginLeft: 12,
  },
  pressed: {
    opacity: 0.78,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 26,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
    color: colors.blue,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 38,
    marginTop: 5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colors.secondary,
    marginTop: 4,
    marginBottom: 15,
  },
  errorCard: {
    backgroundColor: '#FEF2F2',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 14,
    marginBottom: 14,
  },
  errorText: {
    color: '#991B1B',
    fontSize: 13,
    lineHeight: 19,
  },
  retryBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    paddingVertical: 4,
  },
  retryBtnText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '700',
  },
  selectorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
    marginBottom: 12,
  },
  selectorIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectorBody: {
    flex: 1,
  },
  instructorName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 20,
  },
  selectHint: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
    color: colors.secondary,
    marginTop: 2,
  },
  walkInCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 14,
  },
  walkInTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.blue,
    marginBottom: 4,
  },
  walkInDesc: {
    fontSize: 13,
    color: colors.text,
    lineHeight: 19,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  toggleBtn: {
    flex: 1,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleActive: {
    backgroundColor: colors.blue,
  },
  toggleInactive: {
    backgroundColor: colors.lightBlue,
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '700',
  },
  toggleTextActive: {
    color: colors.white,
  },
  toggleTextInactive: {
    color: colors.blue,
  },
  groupsWrap: {
    gap: 14,
  },
  dayBlock: {
    gap: 8,
  },
  dayLabel: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
  },
  slotCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  clockBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slotBody: {
    flex: 1,
  },
  slotTime: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 2,
  },
  slotAudience: {
    fontSize: 12,
    color: colors.secondary,
    marginBottom: 2,
  },
  slotNote: {
    fontSize: 12,
    lineHeight: 17,
    color: colors.secondary,
  },
  calendarCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 15,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
  },
  calendarMonthTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 10,
  },
  weekdayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  weekdayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: colors.secondary,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  dayCell: {
    width: '14.28%',
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  availableDayCell: {
    backgroundColor: colors.lightBlue,
  },
  selectedDayCell: {
    backgroundColor: colors.blue,
  },
  dayNumberText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
  },
  availableDayText: {
    color: colors.blue,
    fontWeight: '800',
  },
  selectedDayText: {
    color: colors.white,
    fontWeight: '800',
  },
  emptyDot: {
    fontSize: 13,
    fontWeight: '700',
    color: '#94A3B8',
  },
  calendarHint: {
    fontSize: 12,
    color: colors.secondary,
    textAlign: 'center',
    marginTop: 8,
  },
  dayDetailBox: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  dayDetailHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.text,
    marginBottom: 4,
  },
  dayDetailSlot: {
    gap: 2,
  },
  dayDetailTime: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.blue,
  },
  dayDetailMeta: {
    fontSize: 12,
    color: colors.secondary,
    lineHeight: 17,
  },
  emptyAvailabilityCard: {
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 18,
    paddingVertical: 24,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  emptyClockIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyAvailabilityTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.text,
    textAlign: 'center',
    marginBottom: 6,
  },
  emptyAvailabilityDesc: {
    fontSize: 13,
    lineHeight: 19,
    color: colors.secondary,
    textAlign: 'center',
    marginBottom: 16,
  },
  chooseInstructorBtn: {
    alignSelf: 'stretch',
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chooseInstructorBtnText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '700',
  },
  instructorOptionList: {
    marginTop: 12,
    gap: 10,
  },
  instructorOptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: 17,
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 10,
  },
  instructorOptionName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
    lineHeight: 20,
  },
  instructorOptionDept: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  cancelSpacing: {
    marginTop: 12,
  },
  bottomBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 8,
    paddingBottom: 12,
  },
  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 58,
  },
  activePill: {
    backgroundColor: colors.lightBlue,
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 2,
  },
  scanTabBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  tabText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.secondary,
  },
  activeTabText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.blue,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-end',
  },
  modalDismiss: {
    flex: 1,
  },
  sheetContainer: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 19,
    paddingTop: 10,
    paddingBottom: 22,
    borderTopWidth: 1,
    borderColor: colors.border,
  },
  sheetHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetTitle: {
    fontSize: 19,
    fontWeight: '800',
    lineHeight: 24,
    color: colors.text,
  },
  sheetSubtitle: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondary,
  },
  profileCard: {
    marginTop: 12,
    marginBottom: 12,
    paddingHorizontal: 13,
    paddingVertical: 13,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  profileName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.text,
  },
  profileEmail: {
    fontSize: 12,
    color: colors.secondary,
    marginTop: 2,
  },
  primaryButton: {
    alignSelf: 'stretch',
    marginTop: 14,
    paddingVertical: 13,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.blue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.white,
  },
  secondaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonSpacing: {
    marginTop: 8,
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.blue,
  },
  signedOutCard: {
    paddingHorizontal: 15,
    paddingVertical: 18,
    borderRadius: 17,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  checkCircle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.softGreenBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signedOutTitle: {
    marginTop: 12,
    fontSize: 19,
    fontWeight: '800',
    color: colors.text,
  },
  signedOutText: {
    marginTop: 4,
    fontSize: 13,
    lineHeight: 18,
    color: colors.secondary,
    textAlign: 'center',
  },
});
