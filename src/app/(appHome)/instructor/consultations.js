import { useCallback, useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  EmptyState,
  InstructorTabBar,
  LoadingCard,
  NoticeBanner,
  colors,
} from '../../../components/InstructorUI';
import { ActionPill, InstructorScreenHeader, useTimedFlag } from '../../../components/InstructorScreens';
import {
  BottomSheet,
  Chip,
  ChipGroup,
  ConfirmDialog,
  FormField,
  OptionRow,
  PillTabs,
  SegmentedTabs,
  SuccessToast,
} from '../../../components/InstructorControls';
import {
  CalendarPanel,
  DatePickerPanel,
  SlotCard,
  prettyDate,
  todayISO,
} from '../../../components/InstructorConsultationParts';
import { useInstructor } from '../../../components/InstructorContext';
import { INSTRUCTOR_YEAR_LEVELS } from '../../../api/Instructor/instructor_api';

const VIEW_TABS = [
  { key: 'calendar', label: 'Calendar' },
  { key: 'agenda', label: 'Agenda' },
];

const START_TIMES = [
  { label: '7:00 AM', value: '07:00' },
  { label: '8:00 AM', value: '08:00' },
  { label: '9:00 AM', value: '09:00' },
  { label: '10:00 AM', value: '10:00' },
  { label: '11:00 AM', value: '11:00' },
  { label: '12:00 PM', value: '12:00' },
  { label: '1:00 PM', value: '13:00' },
  { label: '2:00 PM', value: '14:00' },
  { label: '3:00 PM', value: '15:00' },
  { label: '4:00 PM', value: '16:00' },
  { label: '5:00 PM', value: '17:00' },
];

const DURATION_PRESETS = [
  { label: '30 min', minutes: 30 },
  { label: '45 min', minutes: 45 },
  { label: '60 min', minutes: 60 },
  { label: '90 min', minutes: 90 },
];

function addMinutes(time, minutes) {
  const match = String(time ?? '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return '';
  const total = Number(match[1]) * 60 + Number(match[2]) + minutes;
  const hours = Math.floor(total / 60) % 24;
  const mins = total % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

function durationBetween(start, end) {
  const a = String(start ?? '').match(/^(\d{1,2}):(\d{2})/);
  const b = String(end ?? '').match(/^(\d{1,2}):(\d{2})/);
  if (!a || !b) return 30;
  const diff = Number(b[1]) * 60 + Number(b[2]) - (Number(a[1]) * 60 + Number(a[2]));
  return diff > 0 ? diff : 30;
}

/** Find the nearest preset at or before a backend start time. */
function nearestStartTime(value) {
  const target = String(value ?? '').slice(0, 5);
  let best = START_TIMES[0].value;
  for (const preset of START_TIMES) {
    if (preset.value <= target) best = preset.value;
  }
  return best;
}

function initialDraft(date) {
  return {
    date: date || todayISO(),
    startTime: '09:00',
    duration: 60,
    note: '',
    audienceType: 'all', // 'all' | 'subject' | 'section'
    subjectId: '',
    yearLevel: '',
    section: '',
  };
}

/** Mirror the draft into the shape the backend payload builder expects. */
function draftToSlot(draft) {
  const subject = draft.__subjects?.find((item) => String(item.id) === String(draft.subjectId));
  const isForAll = draft.audienceType === 'all';
  return {
    date: draft.date,
    startTime: draft.startTime,
    endTime: addMinutes(draft.startTime, draft.duration),
    note: draft.note,
    isForAll,
    subjectId: !isForAll && draft.subjectId ? Number(draft.subjectId) : undefined,
    yearLevel: !isForAll ? draft.yearLevel || undefined : undefined,
    section: !isForAll && draft.section ? draft.section.toUpperCase() : undefined,
    departmentId: subject?.departmentId ?? undefined,
    audience: isForAll
      ? 'All students'
      : subject
        ? `Subject ${subject.code || subject.title}`
        : [draft.yearLevel, draft.section ? `Section ${draft.section.toUpperCase()}` : '']
            .filter(Boolean)
            .join(' · ') || 'Selected students',
  };
}

export default function Consultations() {
  const {
    loading,
    refreshing,
    errorMessage,
    consultations,
    subjects,
    addConsultation,
    updateConsultation,
    removeConsultation,
    refresh,
  } = useInstructor();

  const [view, setView] = useState('calendar');
  const now = useMemo(() => new Date(), []);
  const [visibleMonth, setVisibleMonth] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [selectedDate, setSelectedDate] = useState(todayISO(now));
  const [dismissedError, setDismissedError] = useState(false);
  const [toast, setToast] = useTimedFlag();

  const slots = useMemo(() => {
    const list = consultations?.list ?? [];
    if (list.length > 0) return list;
    return consultations?.next ? [consultations.next] : [];
  }, [consultations]);

  const datesWithSlots = useMemo(() => {
    const set = new Set();
    slots.forEach((slot) => {
      if (slot.date) set.add(slot.date);
    });
    return set;
  }, [slots]);

  const daySlots = useMemo(
    () => slots.filter((slot) => slot.date === selectedDate),
    [slots, selectedDate],
  );

  const agendaSorted = useMemo(
    () =>
      [...slots].sort(
        (a, b) =>
          String(a.date).localeCompare(String(b.date)) ||
          String(a.startTime).localeCompare(String(b.startTime)),
      ),
    [slots],
  );

  const isInitialLoading = loading && !refreshing;

  /* ------------------------------ slot sheets ------------------------------ */

  const [sheet, setSheet] = useState({ visible: false, mode: 'add', slot: null });
  const [draft, setDraft] = useState(() => initialDraft(todayISO(now)));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [pickerDate, setPickerDate] = useState({
    open: false,
    year: now.getFullYear(),
    month: now.getMonth(),
  });
  const [pickerTarget, setPickerTarget] = useState(null); // 'subject' | 'year' | 'section' | null
  const [menuSlot, setMenuSlot] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const openAddSlot = (date = selectedDate) => {
    setFormError('');
    setDraft({ ...initialDraft(date), __subjects: subjects });
    setSheet({ visible: true, mode: 'add', slot: null });
    setPickerDate({ open: false, year: now.getFullYear(), month: now.getMonth() });
    setPickerTarget(null);
  };

  const openEditSlot = (slot) => {
    setFormError('');
    const hasSubject = Boolean(slot.subjectId);
    const hasRestriction = !slot.isForAll;
    setDraft({
      date: slot.date || selectedDate,
      startTime: nearestStartTime(slot.startTime),
      duration: durationBetween(slot.startTime, slot.endTime),
      note: slot.note ?? '',
      audienceType: hasSubject ? 'subject' : hasRestriction ? 'section' : 'all',
      subjectId: slot.subjectId ? String(slot.subjectId) : '',
      yearLevel: slot.yearLevel || '',
      section: slot.section || '',
      __subjects: subjects,
      __originalStartTime: slot.startTime,
    });
    setSheet({ visible: true, mode: 'edit', slot });
    setPickerDate({ open: false, year: now.getFullYear(), month: now.getMonth() });
    setPickerTarget(null);
  };

  const closeSheet = () => {
    setSheet({ visible: false, mode: 'add', slot: null });
    setPickerDate((prev) => ({ ...prev, open: false }));
    setPickerTarget(null);
  };

  const validate = () => {
    if (!draft.date) return 'Pick a date for this availability.';
    if (!draft.startTime) return 'Pick a start time.';
    if (sheet.mode === 'edit' && draft.date && draft.date < todayISO()) {
      // Backend allows updating a past slot, but warn only for new slots.
      return '';
    }
    if (draft.audienceType === 'subject' && !draft.subjectId) {
      return 'Pick the subject that can book this slot.';
    }
    if (draft.audienceType === 'section' && !draft.yearLevel && !draft.section) {
      return 'Pick a year level or section for this slot.';
    }
    return '';
  };

  const saveSlot = async () => {
    const message = validate();
    if (message) {
      setFormError(message);
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const slot = draftToSlot(draft);
      if (sheet.mode === 'edit' && sheet.slot?.id) {
        // Keep the original start time if the user did not change the preset.
        const nextSlot =
          sheet.slot.startTime &&
          draft.startTime === nearestStartTime(sheet.slot.startTime) &&
          draft.duration === durationBetween(sheet.slot.startTime, sheet.slot.endTime)
            ? { ...slot, startTime: sheet.slot.startTime }
            : slot;
        await updateConsultation(sheet.slot.id, nextSlot);
      } else {
        await addConsultation(slot);
      }
      setSheet({ visible: false, mode: 'add', slot: null });
      setToast(true);
    } catch (error) {
      const first = Array.isArray(error?.response?.data?.errors)
        ? error.response.data.errors[0]
        : Object.values(error?.response?.data?.errors ?? {})?.[0]?.[0];
      setFormError(
        first ||
          error?.response?.data?.message ||
          error?.message ||
          'Could not save availability. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = async () => {
    if (!confirmDelete) return;
    try {
      await removeConsultation(confirmDelete.id);
    } catch (error) {
      setFormError(error?.response?.data?.message || error?.message || 'Could not delete the slot.');
    }
    setConfirmDelete(null);
    setMenuSlot(null);
  };

  const selectDate = useCallback((iso) => {
    setSelectedDate(iso);
    const date = new Date(`${iso}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      setVisibleMonth({ year: date.getFullYear(), month: date.getMonth() });
    }
  }, []);

  /* --------------------------- picker + options --------------------------- */

  const openDatePicker = () => {
    const base = new Date(`${draft.date || todayISO()}T00:00:00`);
    const valid = !Number.isNaN(base.getTime());
    setPickerDate({
      open: !pickerDate.open,
      year: valid ? base.getFullYear() : now.getFullYear(),
      month: valid ? base.getMonth() : now.getMonth(),
    });
    setPickerTarget(null);
  };

  const subjectOptions = draft.__subjects ?? subjects;
  const subjectLabel = (() => {
    const found = subjectOptions.find((item) => String(item.id) === String(draft.subjectId));
    return found ? found.code || found.title : '';
  })();

  const sectionValue = draft.section ? draft.section.toUpperCase() : '';

  const pickDate = (iso) => {
    setDraft((d) => ({ ...d, date: iso }));
    setPickerDate((prev) => ({ ...prev, open: false }));
    const date = new Date(`${iso}T00:00:00`);
    if (!Number.isNaN(date.getTime())) {
      setSelectedDate(iso);
      setVisibleMonth({ year: date.getFullYear(), month: date.getMonth() });
    }
  };

  /* --------------------------------- render -------------------------------- */

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="CONSULTATION HOURS"
        title="Consultations"
        subtitle="Set when students can book time with you"
        rightAction={<ActionPill icon="add" label="Add" onPress={() => openAddSlot()} />}
      />
      <SegmentedTabs tabs={VIEW_TABS} activeKey={view} onChange={setView} />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setDismissedError(false);
              refresh();
            }}
            tintColor={colors.blue}
          />
        }
      >
        {toast ? <SuccessToast title="Saved" message="Your availability is updated." /> : null}

        {errorMessage && !dismissedError ? (
          <NoticeBanner
            tone="red"
            message={errorMessage}
            actionLabel="Dismiss"
            onAction={() => setDismissedError(true)}
          />
        ) : null}

        {isInitialLoading ? (
          <LoadingCard lines={3} />
        ) : view === 'calendar' ? (
          <>
            <CalendarPanel
              year={visibleMonth.year}
              month={visibleMonth.month}
              selectedDate={selectedDate}
              datesWithSlots={datesWithSlots}
              onSelectDate={selectDate}
              onChangeMonth={setVisibleMonth}
            />
            <Text style={styles.dayHeading}>
              {daySlots.length > 0
                ? `${daySlots.length} slot${daySlots.length === 1 ? '' : 's'} on this day`
                : 'No availability on this day'}
            </Text>
            {daySlots.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="Nothing scheduled"
                description="Add a consultation slot so students can book this day."
                actionLabel="Add slot"
                onAction={() => openAddSlot(selectedDate)}
              />
            ) : (
              daySlots.map((slot) => (
                <SlotCard
                  key={slot.id ?? `${slot.date}-${slot.startTime}`}
                  slot={slot}
                  onPress={() => openEditSlot(slot)}
                  onMenu={() => setMenuSlot(slot)}
                />
              ))
            )}
          </>
        ) : (
          <>
            {agendaSorted.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No consultation slots"
                description="Set your availability so students know when to reach you."
                actionLabel="Add availability"
                onAction={() => openAddSlot()}
              />
            ) : (
              agendaSorted.map((slot) => (
                <SlotCard
                  key={slot.id ?? `${slot.date}-${slot.startTime}`}
                  slot={slot}
                  showDate
                  onPress={() => openEditSlot(slot)}
                  onMenu={() => setMenuSlot(slot)}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      <InstructorTabBar activeKey="consult" />

      {/* Add / edit availability sheet */}
      <BottomSheet
        visible={sheet.visible}
        onClose={closeSheet}
        title={sheet.mode === 'edit' ? 'Edit availability' : 'Add availability'}
        subtitle="Students will be able to book this time slot."
      >
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Date ------------------------------------------------------- */}
          <Text style={styles.fieldLabel}>Date</Text>
          <View style={styles.dateField}>
            <View style={styles.dateIcon}>
              <Ionicons name="calendar-outline" size={18} color={colors.blue} />
            </View>
            <View style={styles.dateCopy}>
              <Text style={styles.dateValue} numberOfLines={1}>
                {prettyDate(draft.date)}
              </Text>
              <Text style={styles.dateMeta} numberOfLines={1}>
                {draft.date || 'YYYY-MM-DD'}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={pickerDate.open ? 'Close date picker' : 'Change date'}
              onPress={openDatePicker}
              style={({ pressed }) => [styles.dateChange, pressed && styles.pressed]}
            >
              <Text style={styles.dateChangeLabel}>
                {pickerDate.open ? 'Done' : 'Change'}
              </Text>
            </Pressable>
          </View>
          {pickerDate.open ? (
            <DatePickerPanel
              year={pickerDate.year}
              month={pickerDate.month}
              selectedDate={draft.date}
              onChangeMonth={(next) =>
                setPickerDate((prev) => ({ ...prev, year: next.year, month: next.month }))
              }
              onSelectDate={pickDate}
            />
          ) : null}

          {/* Start time ------------------------------------------------ */}
          <Text style={styles.fieldLabel}>Start time</Text>
          <ChipGroup>
            {START_TIMES.map((preset) => (
              <Chip
                key={preset.value}
                label={preset.label}
                selected={draft.startTime === preset.value}
                onPress={() => setDraft((d) => ({ ...d, startTime: preset.value }))}
              />
            ))}
          </ChipGroup>

          {/* Duration -------------------------------------------------- */}
          <Text style={styles.fieldLabel}>Duration</Text>
          <ChipGroup>
            {DURATION_PRESETS.map((preset) => (
              <Chip
                key={preset.minutes}
                label={preset.label}
                selected={draft.duration === preset.minutes}
                onPress={() => setDraft((d) => ({ ...d, duration: preset.minutes }))}
              />
            ))}
          </ChipGroup>
          <Text style={styles.helperText}>
            Ends at {addMinutes(draft.startTime, draft.duration) ? formatClock(addMinutes(draft.startTime, draft.duration)) : '—'}
          </Text>

          {/* Who can book --------------------------------------------- */}
          <Text style={styles.fieldLabel}>Who can book</Text>
          <PillTabs
            options={[
              { key: 'all', label: 'Everyone', icon: 'people-outline' },
              { key: 'subject', label: 'Subject', icon: 'book-outline' },
              { key: 'section', label: 'Section', icon: 'school-outline' },
            ]}
            value={draft.audienceType}
            onChange={(key) => {
              setDraft((d) => ({ ...d, audienceType: key }));
              setPickerTarget(null);
            }}
          />

          {draft.audienceType === 'subject' ? (
            <>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Choose a subject"
                onPress={() => setPickerTarget((target) => (target === 'subject' ? null : 'subject'))}
                style={({ pressed }) => [styles.selectField, pressed && styles.pressed]}
              >
                <Ionicons name="book-outline" size={18} color={colors.blue} />
                <Text
                  style={[styles.selectValue, !subjectLabel && styles.selectPlaceholder]}
                  numberOfLines={1}
                >
                  {subjectLabel || 'Choose a subject'}
                </Text>
                <Ionicons
                  name={pickerTarget === 'subject' ? 'chevron-up' : 'chevron-down'}
                  size={18}
                  color={colors.mutedStrong}
                />
              </Pressable>
              {pickerTarget === 'subject' ? (
                <View style={styles.optionList}>
                  {subjectOptions.length === 0 ? (
                    <Text style={styles.helperText}>No subjects assigned to you yet.</Text>
                  ) : (
                    subjectOptions.map((item, index) => (
                      <OptionRow
                        key={item.recordKey ?? item.id ?? `subject-${index}`}
                        label={[item.code, item.title].filter(Boolean).join(' · ') || 'Untitled subject'}
                        icon="book-outline"
                        selected={String(item.id) === String(draft.subjectId)}
                        onPress={() => {
                          setDraft((d) => ({
                            ...d,
                            subjectId: String(item.id ?? index),
                            yearLevel: item.yearLevel ?? '',
                            section: item.section ?? '',
                          }));
                          setPickerTarget(null);
                        }}
                      />
                    ))
                  )}
                </View>
              ) : null}
            </>
          ) : null}

          {draft.audienceType === 'section' ? (
            <>
              <Text style={styles.fieldLabel}>Year level</Text>
              <ChipGroup>
                {INSTRUCTOR_YEAR_LEVELS.map((level) => (
                  <Chip
                    key={level}
                    label={level}
                    selected={draft.yearLevel === level}
                    onPress={() =>
                      setDraft((d) => ({ ...d, yearLevel: d.yearLevel === level ? '' : level }))
                    }
                  />
                ))}
              </ChipGroup>
              <FormField
                label="Section"
                value={sectionValue}
                onChangeText={(text) =>
                  setDraft((d) => ({ ...d, section: text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() }))
                }
                placeholder="e.g. A"
                autoCapitalize="characters"
              />
            </>
          ) : null}

          {/* Note ------------------------------------------------------ */}
          <FormField
            label="Note (optional)"
            value={draft.note}
            onChangeText={(note) => setDraft((d) => ({ ...d, note }))}
            placeholder="e.g. Thesis consultation"
          />

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
        </ScrollView>

        <View style={styles.sheetFooter}>
          <AppButton
            label="Cancel"
            variant="secondary"
            disabled={saving}
            onPress={closeSheet}
            style={styles.sheetFooterButton}
          />
          <AppButton
            label={sheet.mode === 'edit' ? 'Save changes' : 'Add slot'}
            loading={saving}
            onPress={saveSlot}
            style={[styles.sheetFooterButton, styles.sheetFooterPrimary]}
          />
        </View>
      </BottomSheet>

      {/* Slot options sheet */}
      <BottomSheet
        visible={Boolean(menuSlot)}
        onClose={() => setMenuSlot(null)}
        title={menuSlot?.note || 'Consultation slot'}
        subtitle={menuSlot ? [menuSlot.dateLabel, menuSlot.timeLabel].filter(Boolean).join(' · ') : undefined}
      >
        <View style={styles.optionList}>
          <OptionRow
            label="Edit slot"
            icon="create-outline"
            onPress={() => {
              const target = menuSlot;
              setMenuSlot(null);
              openEditSlot(target);
            }}
          />
          <OptionRow
            label="Delete slot"
            icon="trash-outline"
            onPress={() => setConfirmDelete({ id: menuSlot?.id, label: menuSlot?.note || 'this slot' })}
          />
        </View>
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(confirmDelete)}
        title="Delete this slot?"
        description={
          confirmDelete
            ? `Students will no longer be able to book “${confirmDelete.label}”.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        onConfirm={confirmRemove}
        onCancel={() => setConfirmDelete(null)}
      />
    </View>
  );
}

function formatClock(time) {
  const match = String(time ?? '').match(/^(\d{1,2}):(\d{2})/);
  if (!match) return time;
  let hours = Number(match[1]);
  const minutes = match[2];
  const suffix = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${hours}:${minutes} ${suffix}`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 14 },
  dayHeading: { color: colors.muted, fontSize: 12, fontWeight: '600', lineHeight: 16 },

  fieldLabel: { color: colors.text, fontSize: 12, fontWeight: '700', lineHeight: 16 },
  helperText: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  dateField: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dateIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateCopy: { flex: 1, gap: 2 },
  dateValue: { color: colors.text, fontSize: 14, fontWeight: '700', lineHeight: 19 },
  dateMeta: { color: colors.muted, fontSize: 11, lineHeight: 15 },
  dateChange: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateChangeLabel: { color: colors.blueDark, fontSize: 13, fontWeight: '700' },

  selectField: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.background,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  selectValue: { flex: 1, color: colors.text, fontSize: 14, fontWeight: '600' },
  selectPlaceholder: { color: colors.mutedStrong, fontWeight: '500' },

  sheetScroll: { flexGrow: 0 },
  sheetContent: { gap: 10, paddingBottom: 12 },
  optionList: { gap: 8 },
  sheetFooter: { flexDirection: 'row', gap: 10, marginTop: 4 },
  sheetFooterButton: { flex: 1 },
  sheetFooterPrimary: { flex: 1.3 },
  formError: { color: colors.red, fontSize: 12, lineHeight: 16 },
});
