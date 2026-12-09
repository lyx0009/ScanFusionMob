import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function DepartmentDeleteRulesDialog({ department, onClose }) {
  return (
    <Modal
      animationType="fade"
      navigationBarTranslucent
      onRequestClose={onClose}
      statusBarTranslucent
      transparent
      visible
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close department deletion rules"
          onPress={onClose}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.dialog}>
          <Text style={styles.eyebrow}>CONFIRM ACTION</Text>
          <Text style={styles.title}>Department can’t be deleted</Text>
          <Text style={styles.description}>
            {department.name} ({department.code}) still has linked records.
          </Text>
          <View style={styles.warning}>
            <Text style={styles.warningTitle}>Resolve linked records first</Text>
            <Text style={styles.warningText}>
              Move or remove linked students, instructors, and subjects before deleting this
              department.
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={styles.confirmButton}
          >
            <Text style={styles.confirmButtonText}>Got it</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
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
    backgroundColor: 'rgba(24, 49, 80, 0.16)',
    paddingVertical: 20,
  },
  dialog: {
    width: '100%',
    paddingHorizontal: 18,
    paddingVertical: 19,
    borderRadius: 22,
    backgroundColor: colors.white,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 26,
    lineHeight: 33,
    fontWeight: '800',
    marginTop: 12,
  },
  description: {
    color: colors.secondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 11,
  },
  warning: {
    paddingHorizontal: 13,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#F3DDA9',
    borderRadius: 15,
    backgroundColor: '#FFF4D9',
    marginTop: 15,
  },
  warningTitle: {
    color: '#8B5700',
    fontSize: 14,
    fontWeight: '800',
  },
  warningText: {
    color: '#8B5700',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  confirmButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 14,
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
