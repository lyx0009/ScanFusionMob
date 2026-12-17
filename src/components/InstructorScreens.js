import { useEffect, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BottomSheet, OptionRow } from './InstructorControls';
import { PageIntro } from './InstructorScreenShell';
import { colors } from './InstructorUI';

/* ------------------------------------------------------------------ */
/* Page header with optional right action (title bar + 48px buttons)   */
/* ------------------------------------------------------------------ */

// All non-dashboard instructor screens share the same title block and have
// NO app-bar (see InstructorScreenShell for the layout rule).
export function InstructorScreenHeader(props) {
  return <PageIntro {...props} />;
}

/* ------------------------------------------------------------------ */
/* Small icon action button used in title bars                         */
/* ------------------------------------------------------------------ */

export function IconAction({ icon, label, active, onPress, tone = 'blue', size = 48 }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.iconAction,
        { width: size, height: size, borderRadius: 12 },
        tone === 'navy' && styles.iconActionNavy,
        pressed && styles.pressed,
      ]}
    >
      <Ionicons name={icon} size={20} color={tone === 'navy' ? '#FFFFFF' : colors.blue} />
    </Pressable>
  );
}

export function ActionPill({ icon, label, active, onPress, tone = 'blue' }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        active && styles.pillActive,
        pressed && styles.pressed,
      ]}
    >
      {icon ? (
        <Ionicons name={icon} size={16} color={active ? colors.blueDark : colors.blue} />
      ) : null}
      <Text style={[styles.pillLabel, active && styles.pillLabelActive]}>{label}</Text>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Term filter sheet (My Subjects)                                     */
/* ------------------------------------------------------------------ */

export function TermsFilterSheet({ visible, terms, value, onSelect, onClose }) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Filter by term"
      subtitle="Show subjects from a specific semester and school year."
    >
      <View style={styles.optionList}>
        {terms.map((term) => (
          <OptionRow
            key={term}
            label={term}
            selected={term === value}
            icon={term === 'All' ? 'apps-outline' : 'calendar-outline'}
            onPress={() => {
              onSelect(term);
              onClose();
            }}
          />
        ))}
      </View>
    </BottomSheet>
  );
}

/* ------------------------------------------------------------------ */
/* Toast that auto-dismisses after saving                              */
/* ------------------------------------------------------------------ */

export function useTimedFlag(duration = 2600) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!visible) return undefined;
    const timer = setTimeout(() => setVisible(false), duration);
    return () => clearTimeout(timer);
  }, [visible, duration]);
  return [visible, setVisible];
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },

  header: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerTop: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 6,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  headerBack: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  headerMark: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  headerCopy: { flex: 1, gap: 2 },
  eyebrow: {
    color: colors.blueDark,
    fontSize: 10,
    fontWeight: '700',
    lineHeight: 13,
    letterSpacing: 0.3,
  },
  title: { color: colors.text, fontSize: 26, fontWeight: '700', lineHeight: 32 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  headerAction: {
    paddingHorizontal: 20,
    paddingBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerInlineAction: {
    marginLeft: 8,
    alignSelf: 'center',
  },

  iconAction: {
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconActionNavy: { backgroundColor: colors.navy },

  pill: {
    minHeight: 48,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillActive: { backgroundColor: colors.bluePlate },
  pillLabel: { color: colors.blue, fontSize: 13, fontWeight: '600', lineHeight: 17 },
  pillLabelActive: { color: colors.blueDark },

  optionList: { gap: 8 },
});
