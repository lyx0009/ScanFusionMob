import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, DetailRow, colors } from '../../../components/InstructorUI';
import { InstructorScreenHeader } from '../../../components/InstructorScreens';
import { useInstructor } from '../../../components/InstructorContext';

function initialsOf(name) {
  const parts = String(name ?? '').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function Profile() {
  const { profile } = useInstructor();
  const roleLabel = profile.roleLabel
    ? profile.roleLabel.replace(/\b\w/g, (letter) => letter.toUpperCase())
    : 'Instructor';

  const rows = [
    { label: 'Full name', value: profile.fullName || profile.displayName || '—' },
    { label: 'Email', value: profile.email || '—' },
    { label: 'Role', value: roleLabel },
    { label: 'Department', value: profile.departmentName || '—' },
    { label: 'Institution', value: profile.institution || 'BSU Meneses Campus' },
  ];

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="ACCOUNT"
        title="Profile"
        subtitle="Your instructor account details"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/instructor/more'))}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Card style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initialsOf(profile.fullName || profile.displayName)}</Text>
          </View>
          <Text style={styles.name}>{profile.fullName || profile.displayName}</Text>
          <Text style={styles.meta}>
            {[roleLabel, profile.departmentName].filter(Boolean).join('  ·  ')}
          </Text>
        </Card>

        <Card style={styles.detailCard}>
          {rows.map((row, index) => (
            <DetailRow
              key={row.label}
              label={row.label}
              value={row.value}
              isLast={index === rows.length - 1}
            />
          ))}
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 14 },

  profileCard: { alignItems: 'center', gap: 8, paddingVertical: 22 },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 20,
    backgroundColor: colors.navy,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },
  name: { color: colors.text, fontSize: 18, fontWeight: '700', lineHeight: 24 },
  meta: { color: colors.muted, fontSize: 12, lineHeight: 16 },

  detailCard: { paddingVertical: 4 },
});
