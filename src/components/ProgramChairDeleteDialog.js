import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function ProgramChairDeleteDialog({ chair, onConfirm, onCancel }) {
  const [deleting, setDeleting] = useState(false);
  const name = chair?.name || 'this program chair';

  const handleConfirm = async () => {
    if (deleting) return;
    try {
      setDeleting(true);
      await onConfirm?.();
    } finally {
      setDeleting(false);
    }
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
          accessibilityLabel="Cancel delete program chair"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.dialog}>
          <Text style={styles.eyebrow}>DESTRUCTIVE ACTION</Text>
          <Text style={styles.title}>Delete this program chair?</Text>
          <Text style={styles.description}>
            {name} will be permanently removed. This action cannot be undone.
          </Text>

          <View style={styles.warning}>
            <Text style={styles.warningTitle}>Check before deleting</Text>
            <Text style={styles.warningText}>
              If this chair manages a department, assign a replacement first so the
              department is not left without oversight.
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            disabled={deleting}
            onPress={handleConfirm}
            style={[styles.deleteButton, deleting && styles.disabledButton]}
          >
            {deleting ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.deleteButtonText}>Delete program chair</Text>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={deleting}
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
    borderColor: '#F1CED5',
    borderRadius: 15,
    backgroundColor: '#FDECEF',
    marginTop: 15,
  },
  warningTitle: {
    color: '#B91F35',
    fontSize: 14,
    fontWeight: '800',
  },
  warningText: {
    color: '#B91F35',
    fontSize: 13,
    lineHeight: 19,
    marginTop: 4,
  },
  deleteButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#B91F35',
    marginTop: 14,
  },
  disabledButton: {
    opacity: 0.6,
  },
  deleteButtonText: {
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