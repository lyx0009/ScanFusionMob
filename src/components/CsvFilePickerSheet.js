import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { studentTheme as colors } from './StudentWorkflowShell';

export default function CsvFilePickerSheet({ onSelect, onClose }) {
  return (
    <View style={styles.overlay}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Close file picker"
        onPress={onClose}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.sheet}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close file picker"
          onPress={onClose}
          style={styles.handleButton}
        >
          <View style={styles.handle} />
        </Pressable>
        <Text style={styles.eyebrow}>DEVICE FILE ACTION</Text>
        <Text style={styles.title}>Browse files</Text>
        <Text style={styles.description}>Example device picker for a CSV document.</Text>

        <View style={styles.fileCard}>
          <View style={styles.fileIcon}>
            <Ionicons name="folder-outline" size={24} color={colors.blue} />
          </View>
          <Text style={styles.location}>On My Device / Downloads</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => onSelect('scanfusion_import.csv')}
            style={styles.fileButton}
          >
            <Text style={styles.fileButtonText}>scanfusion_import.csv</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onClose}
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
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(24, 49, 80, 0.16)',
    zIndex: 5,
  },
  sheet: {
    paddingHorizontal: 19,
    paddingTop: 18,
    paddingBottom: 22,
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
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    marginTop: 16,
  },
  fileIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
  },
  location: {
    color: colors.secondary,
    fontSize: 14,
    marginTop: 8,
  },
  fileButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 6,
  },
  fileButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
  cancelButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.background,
    marginTop: 14,
  },
  cancelButtonText: {
    color: colors.blue,
    fontSize: 14,
    fontWeight: '800',
  },
});
