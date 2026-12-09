import { Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function SectionActionsSheet({
  section,
  onClose,
  onEdit,
  onDelete,
}) {
  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close section actions"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.sheet}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close section actions"
          onPress={onClose}
          style={styles.handleButton}
        >
          <View style={styles.handle} />
        </Pressable>
        <Text style={styles.eyebrow}>SECTION CONFIGURATION</Text>
        <Text style={styles.title}>
          {section.departmentCode} · Year {section.yearLevel}
        </Text>
        <Text style={styles.subtitle}>
          {section.sectionLetters.length} sections
        </Text>

        <Pressable
          accessibilityRole="button"
          onPress={onEdit}
          style={styles.actionButton}
        >
          <Text style={styles.actionButtonText}>Edit section</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onDelete}
          style={styles.actionButton}
        >
          <Text style={styles.actionButtonText}>Delete section</Text>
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
    fontSize: 25,
    lineHeight: 32,
    fontWeight: '800',
    marginTop: 8,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 13,
    marginTop: 4,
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
