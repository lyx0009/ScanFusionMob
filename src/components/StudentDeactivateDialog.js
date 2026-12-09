import { Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function StudentDeactivateDialog({ onConfirm, onCancel }) {
  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Cancel deactivation"
        onPress={onCancel}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.dialog}>
        <Text style={styles.eyebrow}>CONFIRM ACTION</Text>
        <Text style={styles.title}>Deactivate this record?</Text>
        <Text style={styles.description}>
          This changes the record status to Inactive. You can reactivate the record later.
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={onConfirm}
          style={styles.confirmButton}
        >
          <Text style={styles.confirmButtonText}>Deactivate</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onCancel}
          style={styles.cancelButton}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 23,
    backgroundColor: 'rgba(24, 49, 80, 0.16)',
    zIndex: 6,
  },
  dialog: {
    width: '100%',
    paddingHorizontal: 19,
    paddingVertical: 20,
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
    fontSize: 27,
    lineHeight: 34,
    fontWeight: '800',
    marginTop: 12,
  },
  description: {
    color: colors.secondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 10,
  },
  confirmButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 17,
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
