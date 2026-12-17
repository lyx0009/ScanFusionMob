import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, IconPlate, StatusBadge, colors } from './InstructorUI';

/* ------------------------------------------------------------------ */
/* Shared consultation helpers                                         */
/* ------------------------------------------------------------------ */

export function todayISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(value) {
  if (!value) return null;
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

export function prettyDate(value) {
  const date = parseISODate(value);
  if (!date) return value || 'Pick a date';
  try {
    return date.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
  } catch {
    return value;
  }
}

/** Month grid for the mini calendar: 6 rows x 7 columns, Monday-first. */
export function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const startOffset = (first.getDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < 42; i += 1) {
    const day = i - startOffset + 1;
    if (day < 1 || day > daysInMonth) {
      cells.push(null);
    } else {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      cells.push({ day, iso });
    }
  }
  return cells;
}

export function monthLabel(year, month) {
  try {
    return new Date(year, month, 1).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function nextMonth(year, month, delta) {
  const date = new Date(year, month + delta, 1);
  return { year: date.getFullYear(), month: date.getMonth() };
}

/* ------------------------------------------------------------------ */
/* Calendar panel (read-only display on Consultations)                 */
/* ------------------------------------------------------------------ */

const DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function CalendarPanel({ year, month, selectedDate, datesWithSlots, onSelectDate, onChangeMonth }) {
  const cells = buildMonthGrid(year, month);
  const today = todayISO();
  return (
    <Card style={styles.calendarCard}>
      <View style={styles.calendarHeader}>
        <Text style={styles.calendarTitle}>{monthLabel(year, month)}</Text>
        <View style={styles.calendarNav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => onChangeMonth(nextMonth(year, month, -1))}
            style={({ pressed }) => [styles.calendarNavButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={18} color={colors.blue} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => onChangeMonth(nextMonth(year, month, 1))}
            style={({ pressed }) => [styles.calendarNavButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={18} color={colors.blue} />
          </Pressable>
        </View>
      </View>

      <View style={styles.calendarRow}>
        {DAY_LABELS.map((label, index) => (
          <Text key={`${label}-${index}`} style={styles.calendarDayLabel}>
            {label}
          </Text>
        ))}
      </View>

      {Array.from({ length: 6 }).map((_, row) => (
        <View key={row} style={styles.calendarRow}>
          {cells.slice(row * 7, row * 7 + 7).map((cell, col) => {
            if (!cell) return <View key={col} style={styles.calendarCell} />;
            const selected = cell.iso === selectedDate;
            const isToday = cell.iso === today;
            const hasSlots = datesWithSlots?.has(cell.iso);
            return (
              <Pressable
                key={cell.iso}
                accessibilityRole="button"
                accessibilityLabel={`Select ${cell.iso}`}
                accessibilityState={{ selected }}
                onPress={() => onSelectDate(cell.iso)}
                style={styles.calendarCell}
              >
                <View
                  style={[
                    styles.calendarDay,
                    isToday && styles.calendarDayToday,
                    selected && styles.calendarDaySelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.calendarDayText,
                      isToday && styles.calendarDayTextToday,
                      selected && styles.calendarDayTextSelected,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </View>
                {hasSlots ? <View style={styles.calendarDot} /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Date picker (used inside the Add Availability sheet)                */
/* ------------------------------------------------------------------ */

export function DatePickerPanel({ year, month, selectedDate, onChangeMonth, onSelectDate }) {
  const cells = buildMonthGrid(year, month);
  const today = todayISO();
  return (
    <View style={styles.pickerCard}>
      <View style={styles.calendarHeader}>
        <Text style={styles.calendarTitle}>{monthLabel(year, month)}</Text>
        <View style={styles.calendarNav}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous month"
            onPress={() => onChangeMonth(nextMonth(year, month, -1))}
            style={({ pressed }) => [styles.calendarNavButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-back" size={18} color={colors.blue} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next month"
            onPress={() => onChangeMonth(nextMonth(year, month, 1))}
            style={({ pressed }) => [styles.calendarNavButton, pressed && styles.pressed]}
          >
            <Ionicons name="chevron-forward" size={18} color={colors.blue} />
          </Pressable>
        </View>
      </View>

      <View style={styles.calendarRow}>
        {DAY_LABELS.map((label, index) => (
          <Text key={`${label}-${index}`} style={styles.calendarDayLabel}>
            {label}
          </Text>
        ))}
      </View>

      {Array.from({ length: 6 }).map((_, row) => (
        <View key={row} style={styles.calendarRow}>
          {cells.slice(row * 7, row * 7 + 7).map((cell, col) => {
            if (!cell) return <View key={col} style={styles.calendarCell} />;
            const selected = cell.iso === selectedDate;
            const isToday = cell.iso === today;
            const isPast = cell.iso < today;
            return (
              <Pressable
                key={cell.iso}
                accessibilityRole="button"
                accessibilityLabel={`Pick ${cell.iso}`}
                accessibilityState={{ selected, disabled: isPast }}
                disabled={isPast}
                onPress={() => onSelectDate(cell.iso)}
                style={styles.calendarCell}
              >
                <View
                  style={[
                    styles.calendarDay,
                    isToday && styles.calendarDayToday,
                    selected && styles.calendarDaySelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.calendarDayText,
                      isToday && styles.calendarDayTextToday,
                      selected && styles.calendarDayTextSelected,
                      isPast && styles.calendarDayTextPast,
                    ]}
                  >
                    {cell.day}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Slot card (calendar day list + agenda list)                         */
/* ------------------------------------------------------------------ */

export function SlotCard({ slot, onMenu, onPress, showDate = false, style }) {
  return (
    <Card style={[styles.slotCard, style]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={slot.note || 'Consultation slot'}
        onPress={onPress}
        style={({ pressed }) => [styles.slotMain, pressed && styles.pressed]}
      >
        <IconPlate name="time-outline" size={36} />
        <View style={styles.slotCopy}>
          <Text style={styles.slotNote} numberOfLines={2}>
            {slot.note || 'Consultation'}
          </Text>
          <Text style={styles.slotMeta} numberOfLines={2}>
            {[showDate ? slot.dateLabel || prettyDate(slot.date) : null, slot.timeLabel]
              .filter(Boolean)
              .join(' · ')}
          </Text>
          {slot.audience ? (
            <StatusBadge label={slot.audience} tone="blue" icon="people-outline" />
          ) : null}
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Slot actions"
        onPress={onMenu}
        style={({ pressed }) => [styles.slotMenu, pressed && styles.pressed]}
      >
        <Ionicons name="ellipsis-horizontal" size={20} color={colors.blue} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },

  calendarCard: { paddingVertical: 14, paddingHorizontal: 14, gap: 6 },
  pickerCard: { gap: 6 },
  calendarHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  calendarTitle: { color: colors.text, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  calendarNav: { flexDirection: 'row', gap: 6 },
  calendarNavButton: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarRow: { flexDirection: 'row' },
  calendarDayLabel: {
    flex: 1,
    textAlign: 'center',
    color: colors.mutedStrong,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 14,
    paddingVertical: 2,
  },
  calendarCell: { flex: 1, alignItems: 'center', paddingVertical: 3 },
  calendarDay: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarDayToday: { backgroundColor: colors.blueSoft },
  calendarDaySelected: { backgroundColor: colors.blue },
  calendarDayText: { color: colors.text, fontSize: 12, fontWeight: '500' },
  calendarDayTextToday: { color: colors.blueDark, fontWeight: '700' },
  calendarDayTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  calendarDayTextPast: { color: '#CBD5E1' },
  calendarDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.blue,
    marginTop: 2,
  },

  slotCard: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14 },
  slotMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  slotCopy: { flex: 1, gap: 4 },
  slotNote: { color: colors.text, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  slotMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  slotMenu: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
});
