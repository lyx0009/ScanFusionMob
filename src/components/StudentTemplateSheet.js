import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function StudentTemplateSheet({
  onClose,
  fileName = 'scanfusion_template.csv',
  saveUnavailable = false,
}) {
  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close template sheet"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.sheet}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close template sheet"
          onPress={onClose}
          style={styles.handleButton}
        >
          <View style={styles.handle} />
        </Pressable>
        <Text style={styles.eyebrow}>DEVICE FILE ACTION</Text>
        <Text style={styles.title}>Save CSV template</Text>
        <Text style={styles.description}>
          {saveUnavailable
            ? 'Template preview only. Saving to Files is not connected in this UI.'
            : 'Use your device’s share sheet to save or share the template.'}
        </Text>

        <View style={styles.fileCard}>
          <View style={styles.fileIcon}>
            <Ionicons name="download-outline" size={24} color={colors.blue} />
          </View>
          <Text style={styles.fileName}>{fileName}</Text>
          <Text style={styles.fileType}>CSV template</Text>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: saveUnavailable }}
          disabled={saveUnavailable}
          style={[styles.saveButton, saveUnavailable && styles.disabledButton]}
        >
          <Text style={styles.saveButtonText}>Save to Files</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={styles.doneButton}
        >
          <Text style={styles.doneButtonText}>Done</Text>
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
    minHeight: 355,
    paddingHorizontal: 19,
    paddingTop: 18,
    paddingBottom: 20,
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
    fontSize: 27,
    lineHeight: 33,
    fontWeight: '800',
    marginTop: 8,
  },
  description: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 7,
  },
  fileCard: {
    minHeight: 116,
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    marginTop: 16,
  },
  fileIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightBlue,
    marginBottom: 8,
  },
  fileName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  fileType: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 4,
  },
  saveButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 14,
  },
  saveButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  disabledButton: {
    opacity: 0.55,
  },
  doneButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
    marginTop: 10,
  },
  doneButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
});
