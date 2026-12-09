import { Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function StudentActionsSheet({
  student,
  onClose,
  onEdit,
  onDeactivate,
}) {
  const isActive = student.status === 'Active';

  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close student actions"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.sheet}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close student actions"
          onPress={onClose}
          style={styles.handleButton}
        >
          <View style={styles.handle} />
        </Pressable>
        <Text style={styles.eyebrow}>{isActive ? 'ACTIVE STUDENT' : 'INACTIVE STUDENT'}</Text>
        <Text style={styles.title}>{student.name}</Text>
        <Text style={styles.details}>
          {student.id} · {student.department} · {student.yearLevel} / {student.section}
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={onEdit}
          style={styles.actionButton}
        >
          <Text style={styles.actionButtonText}>Edit student</Text>
        </Pressable>

        {isActive && (
          <Pressable
            accessibilityRole="button"
            onPress={onDeactivate}
            style={styles.actionButton}
          >
            <Text style={styles.actionButtonText}>Deactivate student</Text>
          </Pressable>
        )}

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>Permanent deletion is unavailable</Text>
          <Text style={styles.noticeText}>
            Only inactive students can be permanently deleted.
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(24, 49, 80, 0.16)',
    zIndex: 5,
  },
  sheet: {
    paddingHorizontal: 19,
    paddingTop: 18,
    paddingBottom: 24,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    backgroundColor: colors.white,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9AAEC6',
  },
  handleButton: {
    width: 52,
    height: 24,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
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
    marginTop: 8,
  },
  details: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 5,
  },
  actionButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 14,
  },
  actionButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
  notice: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    marginTop: 14,
  },
  noticeTitle: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 21,
    fontWeight: '800',
  },
  noticeText: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
});
