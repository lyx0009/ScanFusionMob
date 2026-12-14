import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function InstructorActionDialog({
  action,
  instructor,
  onConfirm,
  onCancel,
  busy = false,
}) {
  const isDelete = action === 'delete';
  const isReactivate = action === 'reactivate';
  const name = instructor?.name || 'this instructor';

  const title = isDelete
    ? 'Delete this instructor?'
    : isReactivate
      ? 'Reactivate this instructor?'
      : 'Deactivate this instructor?';

  const description = isDelete
    ? `${name} will be permanently removed. This cannot be undone.`
    : isReactivate
      ? `${name} will be able to sign in and be assigned again.`
      : `${name} will be marked Inactive. You can reactivate the record later.`;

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
          accessibilityLabel="Cancel instructor action"
          onPress={onCancel}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.dialog}>
          <Text style={[styles.eyebrow, isDelete && styles.deleteEyebrow]}>
            {isDelete ? 'DESTRUCTIVE ACTION' : 'CONFIRM ACTION'}
          </Text>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.description}>{description}</Text>
          {isDelete && (
            <View style={styles.warning}>
              <Text style={styles.warningTitle}>Check dependencies</Text>
              <Text style={styles.warningText}>
                An instructor still assigned to subjects cannot be deleted until
                those assignments are moved.
              </Text>
            </View>
          )}
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={onConfirm}
            style={[
              styles.confirmButton,
              isDelete && styles.deleteButton,
              busy && styles.disabledButton,
            ]}
          >
            {busy ? (
              <ActivityIndicator size="small" color={colors.white} />
            ) : (
              <Text style={styles.confirmButtonText}>
                {isDelete ? 'Delete instructor' : isReactivate ? 'Reactivate' : 'Deactivate'}
              </Text>
            )}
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
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  deleteEyebrow: {
    color: '#B91F35',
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
  confirmButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 14,
  },
  deleteButton: {
    backgroundColor: '#B91F35',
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
