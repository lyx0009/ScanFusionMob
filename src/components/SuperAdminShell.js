import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { superAdminColors as colors, superAdminIcons, superAdminType } from '../theme/superadmin';

const tabs = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid-outline', route: '/superadmin/saDashboard' },
  { id: 'manage', label: 'Manage', icon: 'options-outline', route: '/superadmin/saManage' },
  { id: 'archive', label: 'Archive', icon: 'archive-outline', route: '/superadmin/archive_superadmin' },
  { id: 'settings', label: 'Settings', icon: 'settings-outline', route: '/superadmin/settings_superadmin' },
];

function NavigationTab({ tab, active }) {
  const content = (
    <>
      <View style={[styles.tabIconWrap, active && styles.activeTabIconWrap]}>
        <Ionicons name={tab.icon} size={superAdminIcons.tab} color={active ? colors.blue : colors.muted} />
      </View>
      <Text style={[styles.tabLabel, active && styles.activeTabLabel]}>{tab.label}</Text>
    </>
  );

  if (!tab.route) {
    return <View style={styles.tabItem}>{content}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      disabled={active}
      onPress={() => router.replace(tab.route)}
      style={styles.tabItem}
    >
      {content}
    </Pressable>
  );
}

export default function SuperAdminShell({ activeTab, children }) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={styles.screen}>
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <View style={styles.brandIcon}>
              <MaterialCommunityIcons
                name="qrcode-scan"
                size={superAdminIcons.brand}
                color={colors.white}
              />
            </View>
            <View>
              <Text style={styles.brandName}>ScanFusion</Text>
              <Text style={styles.brandRole}>SUPERADMIN WORKSPACE</Text>
            </View>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open profile"
            onPress={() => router.push('/superadmin/profile_superadmin')}
            style={styles.profileButton}
          >
            <Ionicons name="person-outline" size={superAdminIcons.profile} color={colors.navy} />
          </Pressable>
        </View>
        {children}
        <View style={styles.bottomBar}>
          {tabs.map((tab) => (
            <NavigationTab key={tab.id} tab={tab} active={activeTab === tab.id} />
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    height: 66,
    paddingHorizontal: 18,
    backgroundColor: colors.white,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    color: colors.text,
    ...superAdminType.brand,
  },
  brandRole: {
    color: colors.secondary,
    ...superAdminType.brandCaption,
    marginTop: 1,
  },
  profileButton: {
    width: 40,
    height: 40,
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomBar: {
    minHeight: 62,
    paddingHorizontal: 8,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    minWidth: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIconWrap: {
    width: 32,
    height: 27,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTabIconWrap: {
    backgroundColor: colors.lightBlue,
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '600',
    marginTop: 1,
  },
  activeTabLabel: {
    color: colors.blue,
    fontWeight: '700',
  },
});
