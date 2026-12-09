import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export const studentTheme = {
  background: '#F0F4F9',
  navy: '#1C3A60',
  text: '#172A45',
  secondary: '#586F8C',
  blue: '#2D63FF',
  border: '#DCE6F2',
  lightBlue: '#E8F0FF',
  white: '#FFFFFF',
  activeBackground: '#E5F5EF',
  activeText: '#167552',
  inactiveBackground: '#F0F4F8',
};

export default function StudentWorkflowShell({ children, onBack }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={onBack || (() => router.back())}
          style={styles.backButton}
        >
          <Ionicons name="chevron-back" size={22} color={studentTheme.navy} />
        </Pressable>
        <View>
          <Text style={styles.brandName}>ScanFusion</Text>
          <Text style={styles.brandCaption}>SUPERADMIN WORKSPACE</Text>
        </View>
      </View>
      {children}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: studentTheme.background,
  },
  header: {
    height: 62,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: studentTheme.white,
    borderBottomWidth: 1,
    borderBottomColor: '#EFF2F6',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: studentTheme.background,
  },
  brandName: {
    color: studentTheme.navy,
    fontSize: 15,
    fontWeight: '800',
  },
  brandCaption: {
    color: studentTheme.secondary,
    fontSize: 9,
    fontWeight: '700',
    marginTop: 2,
  },
});
