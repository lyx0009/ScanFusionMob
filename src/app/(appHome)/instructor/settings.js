import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Card, IconPlate, colors } from '../../../components/InstructorUI';
import { InstructorScreenHeader } from '../../../components/InstructorScreens';
import { useInstructor } from '../../../components/InstructorContext';

const ITEMS = [
  { icon: 'notifications-outline', title: 'Activity alerts', detail: 'Consultation and course updates appear in your notifications inbox.' },
  { icon: 'calendar-outline', title: 'Consultation reminders', detail: 'Reminders are shown before your scheduled consultation slots.' },
  { icon: 'lock-closed-outline', title: 'Account security', detail: 'Your account is managed by the ScanFusion administrator.' },
];

export default function Settings() {
  const { termLabel } = useInstructor();
  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="PREFERENCES"
        title="Settings"
        subtitle="App and account options"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/instructor/more'))}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {termLabel ? <Text style={styles.term}>Active term · {termLabel}</Text> : null}
        <Card padded={false} style={styles.card}>
          <View style={styles.inner}>
            {ITEMS.map((item, index) => (
              <View
                key={item.title}
                style={[styles.row, index !== ITEMS.length - 1 && styles.rowBorder]}
              >
                <IconPlate name={item.icon} size={36} />
                <View style={styles.copy}>
                  <Text style={styles.title}>{item.title}</Text>
                  <Text style={styles.detail}>{item.detail}</Text>
                </View>
              </View>
            ))}
          </View>
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 12 },
  term: { color: colors.muted, fontSize: 12, fontWeight: '600', lineHeight: 16 },
  card: { paddingVertical: 6, paddingHorizontal: 16 },
  inner: { gap: 0 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, paddingVertical: 12 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  copy: { flex: 1, gap: 3 },
  title: { color: colors.text, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  detail: { color: colors.muted, fontSize: 12, lineHeight: 16 },
});
