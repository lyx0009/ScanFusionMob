import { Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function InstructorActionsSheet({
  instructor,
  onClose,
  onEdit,
  onDeactivate,
  onReactivate,
  onDelete,
}) {
  const isActive = instructor.status === 'Active';

  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close instructor actions"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.sheet}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close instructor actions"
          onPress={onClose}
          style={styles.handleButton}
        >
          <View style={styles.handle} />
        </Pressable>
        <Text style={styles.eyebrow}>{isActive ? 'ACTIVE INSTRUCTOR' : 'INACTIVE INSTRUCTOR'}</Text>
        <Text style={styles.title}>{instructor.name}</Text>
        <Text style={styles.details}>{instructor.email}</Text>

        <Pressable
          accessibilityRole="button"
          onPress={onEdit}
          style={styles.actionButton}
        >
          <Text style={styles.actionButtonText}>Edit instructor</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={isActive ? onDeactivate : onReactivate}
          style={styles.actionButton}
        >
          <Text style={styles.actionButtonText}>
            {isActive ? 'Deactivate instructor' : 'Reactivate instructor'}
          </Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onDelete}
          style={styles.actionButton}
        >
          <Text style={styles.actionButtonText}>Delete instructor</Text>
        </Pressable>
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
  handleButton: {
    width: 52,
    height: 24,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#9AAEC6',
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
    marginTop: 8,
  },
  details: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
  actionButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 13,
  },
  actionButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
});
