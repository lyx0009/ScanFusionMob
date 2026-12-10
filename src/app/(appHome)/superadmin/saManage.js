import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import SuperAdminShell from '../../../components/SuperAdminShell';

const directories = [
  {
    title: 'Students',
    description: 'Manage enrollment and student status',
    icon: 'school-outline',
    iconSet: 'material',
    route: '/superadmin/saStudents',
  },
  {
    title: 'Departments',
    description: 'Maintain departments and linked records',
    icon: 'bank-outline',
    iconSet: 'material',
    route: '/superadmin/saDepartments',
  },
  {
    title: 'Instructors',
    description: 'Manage instructors and assignments',
    icon: 'people-outline',
    route: '/superadmin/saInstructors',
  },
  {
    title: 'Program Chairs',
    description: 'Assign department leadership',
    icon: 'shield-checkmark-outline',
    route: '/superadmin/saProgramChairs',
  },
  {
    title: 'Sections',
    description: 'Configure sections by year level',
    icon: 'grid-outline',
    route: '/superadmin/saSections',
  },
];

function DirectoryCard({ directory }) {
  const DirectoryIcon =
    directory.iconSet === 'material' ? MaterialCommunityIcons : Ionicons;

  return (
    <View style={styles.directoryCard}>
      <View style={styles.directoryIcon}>
        <DirectoryIcon name={directory.icon} size={21} color={colors.blue} />
      </View>
      <View style={styles.directoryCopy}>
        <Text style={styles.directoryTitle}>{directory.title}</Text>
        <Text style={styles.directoryDescription}>{directory.description}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open ${directory.title}`}
        disabled={!directory.route}
        onPress={() => router.push(directory.route)}
        style={styles.directoryArrow}
      >
        <Ionicons name="chevron-forward" size={20} color={colors.secondary} />
      </Pressable>
    </View>
  );
}

const colors = {
  text: '#172A45',
  secondary: '#586F8C',
  blue: '#2D63FF',
  border: '#DCE6F2',
  lightBlue: '#E8F0FF',
  white: '#FFFFFF',
};

export default function SuperAdminManage() {
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 350);
  };

  return (
    <SuperAdminShell activeTab="manage">
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            colors={[colors.blue]}
            tintColor={colors.blue}
          />
        }
      >
        <Text style={styles.eyebrow}>DATA MANAGEMENT</Text>
        <Text style={styles.title}>Manage</Text>
        <Text style={styles.description}>
          Choose a directory to view or update system records.
        </Text>

        <View style={styles.directoryNotice}>
          <Text style={styles.noticeTitle}>DIRECTORIES</Text>
          <Text style={styles.noticeDescription}>
            Add records individually or import them from a CSV.
          </Text>
        </View>

        <View style={styles.directoryList}>
          {directories.map((directory) => (
            <DirectoryCard key={directory.title} directory={directory} />
          ))}
        </View>
      </ScrollView>
    </SuperAdminShell>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 19,
    paddingTop: 20,
    paddingBottom: 22,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  title: {
    color: colors.text,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 5,
  },
  description: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  directoryNotice: {
    minHeight: 60,
    justifyContent: 'center',
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.lightBlue,
    marginTop: 14,
  },
  noticeTitle: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  noticeDescription: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 4,
  },
  directoryList: {
    gap: 12,
    marginTop: 13,
  },
  directoryCard: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
  },
  directoryIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.lightBlue,
    marginRight: 10,
  },
  directoryCopy: {
    flex: 1,
  },
  directoryArrow: {
    width: 40,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -8,
  },
  directoryTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  directoryDescription: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
});
