import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, Card, IconPlate, StatusBadge, colors } from './InstructorUI';

/* ------------------------------------------------------------------ */
/* Subject card (My Subjects list + Card variants)                     */
/* ------------------------------------------------------------------ */

export function subjectIdentity(subject) {
  const parts = [subject?.code, subject?.departmentName || subject?.department].filter(Boolean);
  return parts.join(' · ');
}

export function subjectTermLine(subject) {
  const parts = [];
  if (subject?.yearLevel) parts.push(subject.yearLevel);
  if (subject?.section) parts.push(`Section ${subject.section}`);
  return parts.join('  ·  ');
}

export function subjectStatsLine(subject) {
  const parts = [];
  if (subject?.students) parts.push(`${subject.students} students`);
  if (subject?.topics) parts.push(`${subject.topics} topics`);
  if (subject?.materials) parts.push(`${subject.materials} materials`);
  return parts.join('   ·   ');
}

export function SubjectCard({ subject, onOpen, onAnalytics }) {
  const identity = subjectIdentity(subject);
  const term = subjectTermLine(subject);
  const stats = subjectStatsLine(subject);
  return (
    <Card style={styles.subjectCard}>
      <View style={styles.subjectIdentity}>
        <IconPlate name="book-outline" size={36} />
        <View style={styles.subjectIdentityCopy}>
          <Text style={styles.subjectTitle} numberOfLines={2}>
            {subject.title || 'Untitled subject'}
          </Text>
          {identity ? <Text style={styles.subjectMeta}>{identity}</Text> : null}
        </View>
      </View>
      {term ? <Text style={styles.subjectMeta}>{term}</Text> : null}
      {stats ? <Text style={styles.subjectStats}>{stats}</Text> : null}
      <View style={styles.subjectActions}>
        <AppButton label="Open Subject" onPress={onOpen} style={styles.subjectOpenButton} />
        <AppButton label="Analytics" variant="secondary" onPress={onAnalytics} />
      </View>
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Topic card (Syllabus)                                               */
/* ------------------------------------------------------------------ */

export function TopicCard({ topic, onMenu, onPress }) {
  const weekLabel = topic?.week ? `WEEK ${topic.week}` : topic?.weekLabel ?? '';
  const locked = Boolean(topic?.locked);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={topic?.title ? `Topic ${topic.title}` : 'Topic'}
      onPress={onPress}
      style={({ pressed }) => [pressed && { opacity: 0.85 }]}
    >
      <Card style={styles.topicCard}>
        <View style={styles.topicTop}>
          <View style={styles.topicCopy}>
            {weekLabel ? <Text style={styles.topicWeek}>{weekLabel}</Text> : null}
            <Text style={styles.topicTitle} numberOfLines={2}>
              {topic?.title || 'Untitled topic'}
            </Text>
            {topic?.summary ? (
              <Text style={styles.topicSummary} numberOfLines={3}>
                {topic.summary}
              </Text>
            ) : null}
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Topic actions"
            onPress={onMenu}
            style={({ pressed }) => [styles.topicMenuButton, pressed && styles.pressed]}
          >
            <Ionicons name="ellipsis-horizontal" size={20} color={colors.blue} />
          </Pressable>
        </View>
        <StatusBadge
          label={locked ? 'Locked' : 'Unlocked'}
          tone={locked ? 'orange' : 'green'}
          icon={locked ? 'lock-closed-outline' : 'lock-open-outline'}
        />
      </Card>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Material row (Materials)                                            */
/* ------------------------------------------------------------------ */

const MATERIAL_TONES = {
  pdf: { tone: 'orange', icon: 'document-text-outline' },
  presentation: { tone: 'purple', icon: 'easel-outline' },
  video: { tone: 'blue', icon: 'play-circle-outline' },
  link: { tone: 'blue', icon: 'link-outline' },
};

export function MaterialRow({ material, onOpen, onMenu }) {
  const kind = String(material?.type ?? 'pdf').toLowerCase();
  const palette = MATERIAL_TONES[kind] ?? MATERIAL_TONES.pdf;
  const meta = [material?.sizeLabel, material?.caption].filter(Boolean).join('  ·  ');
  return (
    <Card style={styles.materialCard}>
      <IconPlate name={palette.icon} size={36} tone={palette.tone} />
      <View style={styles.materialCopy}>
        <Text style={styles.materialTitle} numberOfLines={2}>
          {material?.title || 'Untitled material'}
        </Text>
        {meta ? <Text style={styles.materialMeta}>{meta}</Text> : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Material actions"
        onPress={onMenu}
        style={({ pressed }) => [styles.materialMenu, pressed && styles.pressed]}
      >
        <Ionicons name="ellipsis-horizontal" size={20} color={colors.blue} />
      </Pressable>
    </Card>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.78 },

  subjectCard: { paddingVertical: 14, paddingHorizontal: 16, gap: 8 },
  subjectIdentity: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subjectIdentityCopy: { flex: 1, gap: 4 },
  subjectTitle: { color: colors.text, fontSize: 16, fontWeight: '700', lineHeight: 21 },
  subjectMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  subjectStats: { color: colors.text, fontSize: 12, fontWeight: '600', lineHeight: 16 },
  subjectActions: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 },
  subjectOpenButton: { minWidth: 114 },

  topicCard: { paddingVertical: 14, paddingHorizontal: 16, gap: 8 },
  topicTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  topicCopy: { flex: 1, gap: 4 },
  topicWeek: { color: colors.blueDark, fontSize: 10, fontWeight: '700', lineHeight: 13, letterSpacing: 0.3 },
  topicTitle: { color: colors.text, fontSize: 16, fontWeight: '700', lineHeight: 21 },
  topicSummary: { color: colors.muted, fontSize: 13, lineHeight: 17 },
  topicMenuButton: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  materialCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 8,
  },
  materialCopy: { flex: 1, gap: 4 },
  materialTitle: { color: colors.text, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  materialMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  materialMenu: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
