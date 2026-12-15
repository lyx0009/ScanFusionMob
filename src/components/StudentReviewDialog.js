import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

const REASONS = [
  { value: 'inactive', label: 'Inactive' },
  { value: 'graduated', label: 'Graduated' },
  { value: 'transferred', label: 'Transferred' },
  { value: 'dropped', label: 'Dropped' },
  { value: 'other', label: 'Other' },
];

export default function StudentReviewDialog({
  students = [],
  archiving = false,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState('inactive');
  const [reasonOpen, setReasonOpen] = useState(false);
  const selectedReason = REASONS.find((item) => item.value === reason) || REASONS[0];

  const handleConfirm = () => {
    onConfirm?.({ reason });
  };

  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={onCancel}
      statusBarTranslucent
      transparent
      visible
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cancel review"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.dialog}>
          <Text style={styles.eyebrow}>REVIEW ACTION</Text>
          <Text style={styles.title}>
            Archive {students.length} {students.length === 1 ? 'student' : 'students'}?
          </Text>
          <Text style={styles.description}>
            These records will be moved to the archive and hidden from the active
            students list. You can restore them later.
          </Text>

          <ScrollView
            style={styles.list}
            nestedScrollEnabled
            showsVerticalScrollIndicator={false}
          >
            {students.map((student) => (
              <View key={String(student.recordId ?? student.id)} style={styles.listItem}>
                <Ionicons
                  name="person-outline"
                  size={15}
                  color={colors.secondary}
                />
                <View style={styles.listCopy}>
                  <Text style={styles.listName}>{student.name}</Text>
                  <Text style={styles.listSub}>
                    {student.id}
                    {student.department ? ` · ${student.department}` : ''}
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <Text style={styles.fieldLabel}>Archive reason</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: reasonOpen }}
            onPress={() => setReasonOpen((open) => !open)}
            style={styles.selectButton}
          >
            <Text style={styles.selectValue}>{selectedReason.label}</Text>
            <Ionicons
              name={reasonOpen ? 'chevron-up' : 'chevron-down'}
              size={17}
              color={colors.blue}
            />
          </Pressable>
          {reasonOpen && (
            <View style={styles.optionsMenu}>
              {REASONS.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  onPress={() => {
                    setReason(option.value);
                    setReasonOpen(false);
                  }}
                  style={styles.option}
                >
                  <Text style={styles.optionText}>{option.label}</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Pressable
            accessibilityRole="button"
            disabled={archiving}
            onPress={handleConfirm}
            style={[styles.confirmButton, archiving && styles.disabledButton]}
          >
            {archiving ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.confirmButtonText}>
                Archive {students.length} {students.length === 1 ? 'student' : 'students'}
              </Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={archiving}
            onPress={onCancel}
            style={styles.cancelButton}
          >
            <Text style={styles.cancelButtonText}>Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
    paddingVertical: 20,
    backgroundColor: 'rgba(24, 49, 80, 0.16)',
  },
  dialog: {
    width: '100%',
    maxHeight: '90%',
    paddingHorizontal: 18,
    paddingVertical: 19,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  eyebrow: {
    color: '#B91F35',
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 31,
    fontWeight: '800',
    marginTop: 12,
  },
  description: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 10,
  },
  list: {
    maxHeight: 180,
    marginTop: 14,
  },
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingVertical: 8,
    paddingHorizontal: 11,
    borderRadius: 12,
    backgroundColor: colors.background,
    marginBottom: 7,
  },
  listCopy: {
    flex: 1,
  },
  listName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
  },
  listSub: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 1,
  },
  fieldLabel: {
    color: colors.text,
    fontSize: 13,
    fontWeight: '700',
    marginTop: 14,
    marginBottom: 7,
  },
  selectButton: {
    height: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
  },
  selectValue: {
    color: colors.text,
    fontSize: 14,
  },
  optionsMenu: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    marginTop: 6,
    backgroundColor: colors.white,
  },
  option: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  optionText: {
    color: colors.text,
    fontSize: 14,
  },
  confirmButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#B91F35',
    marginTop: 16,
  },
  disabledButton: {
    opacity: 0.6,
  },
  confirmButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  cancelButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
    marginTop: 10,
  },
  cancelButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
});
