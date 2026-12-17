import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton, colors, radii } from './InstructorUI';

/* ------------------------------------------------------------------ */
/* Segmented tab switcher (View tabs / Subject workspace tabs)         */
/* ------------------------------------------------------------------ */

export function SegmentedTabs({ tabs, activeKey, onChange, style, fullWidth = true }) {
  return (
    <View style={[styles.segmentRow, style]}>
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        return (
          <Pressable
            key={tab.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={tab.label}
            onPress={() => onChange?.(tab.key)}
            style={({ pressed }) => [
              styles.segment,
              fullWidth && styles.segmentFlex,
              active && styles.segmentActive,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.segmentLabel, active && styles.segmentLabelActive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Compact chip (wraps in a ChipGroup for picking presets)             */
/* ------------------------------------------------------------------ */

export function Chip({ label, selected, onPress, icon, disabled = false }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        disabled && styles.chipDisabled,
        (pressed || disabled) && styles.pressed,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={14}
          color={selected ? '#FFFFFF' : colors.blue}
          style={{ marginRight: 5 }}
        />
      ) : null}
      <Text style={[styles.chipLabel, selected && styles.chipLabelSelected]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}

export function ChipGroup({ children, style }) {
  return <View style={[styles.chipGroup, style]}>{children}</View>;
}

/** Two- or three-way compact pill switcher for inside sheets. */
export function PillTabs({ options, value, onChange, style }) {
  return (
    <View style={[styles.pillTabs, style]}>
      {options.map((option) => {
        const active = option.key === value;
        return (
          <Pressable
            key={option.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            accessibilityLabel={option.label}
            onPress={() => onChange?.(option.key)}
            style={({ pressed }) => [
              styles.pillTab,
              active && styles.pillTabActive,
              pressed && styles.pressed,
            ]}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={14}
                color={active ? colors.blueDark : colors.muted}
                style={{ marginRight: 5 }}
              />
            ) : null}
            <Text style={[styles.pillTabLabel, active && styles.pillTabLabelActive]} numberOfLines={1}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Bottom sheet                                                        */
/* ------------------------------------------------------------------ */

export function BottomSheet({ visible, onClose, title, subtitle, children, testID }) {
  return (
    <Modal
      animationType="slide"
      navigationBarTranslucent
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.sheetOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss sheet"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <SafeAreaView edges={['bottom']} style={styles.sheetSafeArea}>
          <View style={styles.sheet} testID={testID}>
            <View style={styles.sheetHandle} />
            {title ? <Text style={styles.sheetTitle}>{title}</Text> : null}
            {subtitle ? <Text style={styles.sheetSubtitle}>{subtitle}</Text> : null}
            <View style={styles.sheetBody}>{children}</View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Confirmation dialog                                                 */
/* ------------------------------------------------------------------ */

export function ConfirmDialog({
  visible,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={() => !loading && onCancel?.()}
      statusBarTranslucent
      transparent
      visible={visible}
    >
      <View style={styles.dialogOverlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss dialog"
          onPress={() => !loading && onCancel?.()}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.dialog}>
          <Text style={styles.dialogTitle}>{title}</Text>
          {description ? <Text style={styles.dialogDescription}>{description}</Text> : null}
          <AppButton
            label={confirmLabel}
            variant={destructive ? 'destructive' : 'primary'}
            fullWidth
            loading={loading}
            onPress={onConfirm}
            style={styles.dialogButton}
          />
          <AppButton
            label={cancelLabel}
            variant="secondary"
            fullWidth
            disabled={loading}
            onPress={onCancel}
            style={styles.dialogButton}
          />
        </View>
      </View>
    </Modal>
  );
}

/* ------------------------------------------------------------------ */
/* Form field                                                          */
/* ------------------------------------------------------------------ */

export function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  multiline = false,
  editable = true,
  error,
  style,
  inputStyle,
  rightIcon,
  onPressRight,
  keyboardType,
  autoCapitalize,
}) {
  return (
    <View style={[styles.field, style]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          multiline && styles.inputWrapMultiline,
          !editable && styles.inputDisabled,
          error && styles.inputError,
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.mutedStrong}
          style={[styles.input, multiline && styles.inputMultiline, inputStyle]}
          multiline={multiline}
          editable={editable}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          textAlignVertical={multiline ? 'top' : 'center'}
        />
        {rightIcon ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={label ? `Change ${label}` : 'Open picker'}
            onPress={onPressRight}
            style={styles.inputRight}
          >
            <Ionicons name={rightIcon} size={16} color={colors.blue} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Toast (success feedback banner)                                     */
/* ------------------------------------------------------------------ */

export function SuccessToast({ title, message, style }) {
  return (
    <View style={[styles.toast, style]}>
      <Text style={styles.toastTitle}>✓  {title}</Text>
      {message ? <Text style={styles.toastMessage}>{message}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Selectable option row (for sheets)                                  */
/* ------------------------------------------------------------------ */

export function OptionRow({ label, selected, onPress, icon, tone = 'blue' }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.optionRow,
        selected && styles.optionRowSelected,
        pressed && styles.pressed,
      ]}
    >
      {icon ? (
        <Ionicons
          name={icon}
          size={18}
          color={selected ? colors.blueDark : colors.muted}
          style={{ marginRight: 8 }}
        />
      ) : null}
      <Text
        style={[
          styles.optionLabel,
          selected && styles.optionLabelSelected,
          tone === 'muted' && { color: colors.muted },
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
      {selected ? <Ionicons name="checkmark" size={18} color={colors.blueDark} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },

  /* Segments */
  segmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 20,
    paddingVertical: 5,
    backgroundColor: colors.surface,
  },
  segment: {
    height: 48,
    borderRadius: radii.input,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  segmentFlex: { flex: 1 },
  segmentActive: { backgroundColor: colors.blueSoft },
  segmentLabel: { color: colors.muted, fontSize: 12, fontWeight: '500', lineHeight: 16 },
  segmentLabelActive: { color: colors.blueDark, fontWeight: '700' },

  /* Sheet */
  sheetOverlay: { flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' },
  sheetSafeArea: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 20,
    gap: 12,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#94A3B8',
    alignSelf: 'center',
  },
  sheetTitle: { color: colors.text, fontSize: 22, fontWeight: '700', lineHeight: 28 },
  sheetSubtitle: { color: colors.muted, fontSize: 14, lineHeight: 18 },
  sheetBody: { gap: 12 },

  /* Dialog */
  dialogOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: colors.overlay,
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: radii.sheet,
    backgroundColor: colors.surface,
    padding: 20,
  },
  dialogTitle: { color: colors.text, fontSize: 22, fontWeight: '700', lineHeight: 28 },
  dialogDescription: { color: colors.muted, fontSize: 14, lineHeight: 18, marginTop: 12 },
  dialogButton: { marginTop: 16 },

  /* Field */
  field: { gap: 5 },
  fieldLabel: { color: colors.text, fontSize: 12, fontWeight: '700', lineHeight: 16 },
  inputWrap: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.input,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
  },
  inputWrapMultiline: { minHeight: 64, alignItems: 'flex-start', paddingVertical: 10 },
  inputDisabled: { backgroundColor: '#F8FAFC' },
  inputError: { borderColor: colors.red, borderWidth: 2 },
  input: { flex: 1, color: colors.muted, fontSize: 13, paddingVertical: 0, minHeight: 22 },
  inputMultiline: { minHeight: 44 },
  inputRight: { paddingLeft: 8, paddingVertical: 8 },
  fieldError: { color: colors.red, fontSize: 11, lineHeight: 15 },

  /* Toast */
  toast: {
    backgroundColor: colors.greenSoft,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radii.card,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 3,
  },
  toastTitle: { color: colors.green, fontSize: 14, fontWeight: '700', lineHeight: 18 },
  toastMessage: { color: colors.green, fontSize: 12, lineHeight: 16 },

  /* Chip */
  chipGroup: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.blue, borderColor: colors.blue },
  chipDisabled: { opacity: 0.5 },
  chipLabel: { color: colors.text, fontSize: 13, fontWeight: '600', lineHeight: 17 },
  chipLabelSelected: { color: '#FFFFFF' },

  /* Pill tabs (in-sheet) */
  pillTabs: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radii.button,
    backgroundColor: colors.background,
  },
  pillTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: radii.input,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  pillTabActive: { backgroundColor: colors.surface },
  pillTabLabel: { color: colors.muted, fontSize: 13, fontWeight: '600', lineHeight: 17 },
  pillTabLabelActive: { color: colors.blueDark, fontWeight: '700' },

  /* Option */
  optionRow: {
    minHeight: 48,
    borderRadius: radii.button,
    backgroundColor: colors.blueSoft,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionRowSelected: { backgroundColor: colors.bluePlate },
  optionLabel: {
    flex: 1,
    color: colors.blueDark,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  optionLabelSelected: { color: colors.blueDark },
});
