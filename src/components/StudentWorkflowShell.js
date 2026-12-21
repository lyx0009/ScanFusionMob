import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  superAdminColors,
  superAdminIcons,
  superAdminShape,
  superAdminType,
} from '../theme/superadmin';

export const studentTheme = {
  ...superAdminColors,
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
          <Ionicons name="chevron-back" size={superAdminIcons.back} color={studentTheme.navy} />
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
    minHeight: 66,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: studentTheme.white,
  },
  backButton: {
    width: superAdminShape.iconWrapSize,
    height: superAdminShape.iconWrapSize,
    borderRadius: superAdminShape.iconWrapRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: studentTheme.lightBlue,
  },
  brandName: {
    color: studentTheme.text,
    ...superAdminType.brand,
  },
  brandCaption: {
    color: studentTheme.secondary,
    ...superAdminType.brandCaption,
    marginTop: 1,
  },
});
