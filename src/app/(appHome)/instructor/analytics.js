import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  Card,
  EmptyState,
  IconPlate,
  InstructorTabBar,
  LoadingCard,
  NoticeBanner,
  StatusBadge,
  colors,
} from '../../../components/InstructorUI';
import { InstructorScreenHeader } from '../../../components/InstructorScreens';
import { BottomSheet, OptionRow } from '../../../components/InstructorControls';
import { useInstructor } from '../../../components/InstructorContext';
import {
  fetchInstructorTopicMaterials,
  fetchInstructorTopics,
} from '../../../api/Instructor/instructor_api';

/** Subject analytics derived from the real instructor endpoints. */
async function loadRealAnalytics(subjectId, subject) {
  const topics = await fetchInstructorTopics(subjectId).catch(() => null);
  const topicList = topics ?? [];
  const perTopic = await Promise.all(
    topicList.map((topic) =>
      fetchInstructorTopicMaterials(subjectId, topic.id).catch(() => null),
    ),
  );
  const materialList = perTopic.flatMap((rows) => rows ?? []);
  const lockedTopics = topicList.filter((t) => t.locked).length;

  // Week-by-week topic distribution.
  const weekly = topicList
    .reduce((acc, topic) => {
      const week = Number(topic.week) || 0;
      if (!week) return acc;
      const existing = acc.find((item) => item.label === `W${week}`);
      if (existing) existing.value += 1;
      else acc.push({ id: `week-${week}`, label: `W${week}`, value: 1 });
      return acc;
    }, [])
    .sort((a, b) => Number(a.label.slice(1)) - Number(b.label.slice(1)));

  const materialsByType = materialList.reduce((acc, material) => {
    const type = material.type || 'pdf';
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  return {
    totalStudents: Number(subject?.students ?? 0),
    topics: topicList.length,
    lockedTopics,
    unlockedTopics: topicList.length - lockedTopics,
    materials: materialList.length,
    materialsByType,
    weekly,
    topicList,
  };
}

function MetricTile({ icon, tone, value, label }) {
  return (
    <View style={styles.metricTile}>
      <IconPlate name={icon} size={34} tone={tone} />
      <View style={styles.metricCopy}>
        <Text style={styles.metricValue} numberOfLines={1}>
          {value}
        </Text>
        <Text style={styles.metricLabel} numberOfLines={2}>
          {label}
        </Text>
      </View>
    </View>
  );
}

function WeeklyChart({ data }) {
  const max = Math.max(1, ...data.map((point) => Number(point.value) || 0));
  return (
    <Card style={styles.panel}>
      <View style={styles.panelHead}>
        <Text style={styles.panelTitle}>Topics per week</Text>
        <StatusBadge label={`${data.length} wk`} tone="blue" />
      </View>
      <Text style={styles.panelSubtitle}>Syllabus topics mapped to each week</Text>
      <View style={styles.chartRow}>
        {data.map((point) => {
          const value = Number(point.value) || 0;
          const height = Math.max(8, Math.round((value / max) * 96));
          const isMax = value === max;
          return (
            <View key={point.id ?? point.label} style={styles.chartColumn}>
              <Text style={[styles.chartValue, isMax && styles.chartValueMax]}>{value}</Text>
              <View style={styles.chartTrack}>
                <View style={[styles.chartBar, isMax && styles.chartBarMax, { height }]} />
              </View>
              <Text style={styles.chartLabel} numberOfLines={1}>
                {point.label}
              </Text>
            </View>
          );
        })}
      </View>
    </Card>
  );
}

function BreakdownRow({ icon, tone, label, value, isLast }) {
  return (
    <View style={[styles.breakdownRow, !isLast && styles.rowBorder]}>
      <IconPlate name={icon} size={34} tone={tone} />
      <Text style={styles.breakdownLabel}>{label}</Text>
      <Text style={styles.breakdownValue}>{value}</Text>
    </View>
  );
}

function TopicStatusRow({ topic, isLast }) {
  return (
    <View style={[styles.topicRow, !isLast && styles.rowBorder]}>
      <View style={styles.topicWeekPlate}>
        <Text style={styles.topicWeekNum}>{topic.week}</Text>
      </View>
      <View style={styles.topicCopy}>
        <Text style={styles.topicTitle} numberOfLines={2}>
          {topic.title}
        </Text>
        <Text style={styles.topicMeta} numberOfLines={1}>
          {topic.locked ? 'Locked — hidden until unlocked' : 'Unlocked — visible to students'}
        </Text>
      </View>
      <StatusBadge
        label={topic.locked ? 'Locked' : 'Open'}
        tone={topic.locked ? 'orange' : 'green'}
        icon={topic.locked ? 'lock-closed-outline' : 'lock-open-outline'}
      />
    </View>
  );
}

const MATERIAL_META = {
  pdf: { label: 'PDF', icon: 'document-text-outline', tone: 'orange' },
  ppt: { label: 'Presentations', icon: 'easel-outline', tone: 'purple' },
  video: { label: 'Videos', icon: 'play-circle-outline', tone: 'blue' },
};

export default function Analytics() {
  const params = useLocalSearchParams();
  const initialSubjectId = params.subjectId ? String(params.subjectId) : '';
  const { loading, refreshing, errorMessage, subjects, refresh } = useInstructor();

  const [subjectId, setSubjectId] = useState(initialSubjectId);
  const [selectorOpen, setSelectorOpen] = useState(false);
  const [dismissedError, setDismissedError] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [refreshingAnalytics, setRefreshingAnalytics] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');

  const subject = useMemo(
    () =>
      subjects.find((item, index) => String(item.id ?? index) === subjectId) ??
      subjects[0] ??
      null,
    [subjects, subjectId],
  );

  const resolvedId = subject ? String(subject.id ?? '') : '';

  useEffect(() => {
    if (!subject && subjects.length > 0) {
      const timer = setTimeout(() => setSubjectId(String(subjects[0].id ?? 0)), 0);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [subject, subjects]);

  const loadAnalytics = useCallback(async (id, subjectRow, isRefresh = false) => {
    if (!id) return;
    if (isRefresh) setRefreshingAnalytics(true);
    else setLoadingAnalytics(true);
    setAnalyticsError('');
    try {
      const data = await loadRealAnalytics(id, subjectRow);
      setAnalytics(data);
    } catch (error) {
      setAnalyticsError(
        error?.response?.data?.message || error?.message || 'Could not load analytics for this subject.',
      );
      setAnalytics(null);
    } finally {
      setLoadingAnalytics(false);
      setRefreshingAnalytics(false);
    }
  }, []);

  useEffect(() => {
    if (!resolvedId) return undefined;
    let active = true;
    const timer = setTimeout(async () => {
      if (!active) return;
      setAnalytics(null);
      await loadAnalytics(resolvedId, subject, false);
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [resolvedId, subject, loadAnalytics]);

  const onRefresh = useCallback(async () => {
    await Promise.all([
      refresh(),
      resolvedId ? loadAnalytics(resolvedId, subject, true) : Promise.resolve(),
    ]);
  }, [refresh, resolvedId, subject, loadAnalytics]);

  const isInitialLoading = (loading && !refreshing) || (loadingAnalytics && !analytics);

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="INSIGHTS"
        title="Analytics"
        subtitle="How your students are progressing"
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing || refreshingAnalytics}
            onRefresh={onRefresh}
            tintColor={colors.blue}
          />
        }
      >
        {errorMessage && !dismissedError ? (
          <NoticeBanner
            tone="red"
            message={errorMessage}
            actionLabel="Dismiss"
            onAction={() => setDismissedError(true)}
          />
        ) : null}

        {analyticsError ? <NoticeBanner tone="red" message={analyticsError} /> : null}

        {subjects.length === 0 && !loading ? (
          <EmptyState
            icon="stats-chart-outline"
            title="No analytics yet"
            description="Analytics will appear once you are assigned subjects and students start studying."
          />
        ) : (
          <>
            {/* Subject selector — tap to switch */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Change subject"
              onPress={() => setSelectorOpen(true)}
              style={({ pressed }) => [styles.selector, pressed && styles.pressed]}
            >
              <IconPlate name="book-outline" size={40} />
              <View style={styles.selectorCopy}>
                <Text style={styles.selectorLabel}>SUBJECT</Text>
                <Text style={styles.selectorValue} numberOfLines={1}>
                  {subject?.title || 'Select a subject'}
                </Text>
                <Text style={styles.selectorMeta} numberOfLines={1}>
                  {[subject?.code, subject?.yearLevel, subject?.section ? `Section ${subject.section}` : '']
                    .filter(Boolean)
                    .join('  ·  ') || 'No subject details'}
                </Text>
              </View>
              <View style={styles.selectorChevron}>
                <Ionicons name="chevron-down" size={18} color={colors.blue} />
              </View>
            </Pressable>

            {isInitialLoading ? (
              <LoadingCard lines={5} />
            ) : analytics ? (
              <>
                {/* 2 x 2 metric grid */}
                <View style={styles.metricRow}>
                  <MetricTile
                    icon="people-outline"
                    tone="blue"
                    value={String(analytics.totalStudents)}
                    label="Enrolled students"
                  />
                  <MetricTile
                    icon="layers-outline"
                    tone="green"
                    value={String(analytics.topics)}
                    label="Syllabus topics"
                  />
                </View>
                <View style={styles.metricRow}>
                  <MetricTile
                    icon="document-text-outline"
                    tone="purple"
                    value={String(analytics.materials)}
                    label="Learning materials"
                  />
                  <MetricTile
                    icon="lock-closed-outline"
                    tone="orange"
                    value={`${analytics.lockedTopics}/${analytics.topics}`}
                    label="Locked topics"
                  />
                </View>

                {analytics.weekly.length > 0 ? (
                  <WeeklyChart data={analytics.weekly} />
                ) : (
                  <EmptyState
                    icon="bar-chart-outline"
                    title="No weekly data"
                    description="Add syllabus topics to see how your weeks are covered."
                  />
                )}

                <Text style={styles.sectionTitle}>Materials</Text>
                <Card style={styles.listCard}>
                  {['pdf', 'ppt', 'video'].map((type, index, arr) => {
                    const meta = MATERIAL_META[type];
                    return (
                      <BreakdownRow
                        key={type}
                        icon={meta.icon}
                        tone={meta.tone}
                        label={meta.label}
                        value={String(analytics.materialsByType[type] ?? 0)}
                        isLast={index === arr.length - 1}
                      />
                    );
                  })}
                </Card>

                <Text style={styles.sectionTitle}>Topics</Text>
                {analytics.topicList.length > 0 ? (
                  <Card style={styles.listCard}>
                    {analytics.topicList.map((topic, index) => (
                      <TopicStatusRow
                        key={topic.id ?? `topic-${index}`}
                        topic={topic}
                        isLast={index === analytics.topicList.length - 1}
                      />
                    ))}
                  </Card>
                ) : (
                  <EmptyState
                    icon="list-outline"
                    title="No topics yet"
                    description="Add topics in the subject workspace to track coverage here."
                  />
                )}

                <Text style={styles.disclaimer}>
                  Student activity and quiz scores are not exposed by the instructor API yet.
                </Text>
              </>
            ) : null}
          </>
        )}
      </ScrollView>

      <InstructorTabBar activeKey="analytics" />

      <BottomSheet
        visible={selectorOpen}
        onClose={() => setSelectorOpen(false)}
        title="Select subject"
        subtitle="Choose which subject to analyse."
      >
        <View style={styles.optionList}>
          {subjects.map((item, index) => (
            <OptionRow
              key={item.recordKey ?? item.id ?? `subject-${index}`}
              label={[item.code, item.title].filter(Boolean).join(' · ') || 'Untitled subject'}
              icon="book-outline"
              selected={String(item.id ?? index) === resolvedId}
              onPress={() => {
                setSubjectId(String(item.id ?? index));
                setSelectorOpen(false);
              }}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.82 },
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 14 },

  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  selectorCopy: { flex: 1, gap: 2 },
  selectorLabel: { color: colors.blueDark, fontSize: 10, fontWeight: '700', lineHeight: 13, letterSpacing: 0.3 },
  selectorValue: { color: colors.text, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  selectorMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  selectorChevron: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },

  metricRow: { flexDirection: 'row', gap: 10 },
  metricTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  metricCopy: { flex: 1, gap: 1 },
  metricValue: { color: colors.text, fontSize: 20, fontWeight: '700', lineHeight: 26 },
  metricLabel: { color: colors.muted, fontSize: 11, fontWeight: '500', lineHeight: 14 },

  panel: { paddingVertical: 14, paddingHorizontal: 16, gap: 4 },
  panelHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  panelTitle: { color: colors.text, fontSize: 16, fontWeight: '700', lineHeight: 21, flex: 1 },
  panelSubtitle: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  chartRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', marginTop: 14, gap: 6 },
  chartColumn: { flex: 1, alignItems: 'center', gap: 6 },
  chartValue: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  chartValueMax: { color: colors.blueDark, fontWeight: '700' },
  chartTrack: { height: 100, width: '100%', justifyContent: 'flex-end', alignItems: 'center' },
  chartBar: { width: '58%', borderRadius: 8, backgroundColor: colors.bluePlate },
  chartBarMax: { backgroundColor: colors.blue },
  chartLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },

  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700', lineHeight: 23 },
  listCard: { paddingVertical: 4, paddingHorizontal: 16 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },

  breakdownRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  breakdownLabel: { color: colors.text, fontSize: 14, fontWeight: '600', lineHeight: 18, flex: 1 },
  breakdownValue: { color: colors.text, fontSize: 16, fontWeight: '700', lineHeight: 21 },

  topicRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12 },
  topicWeekPlate: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.blueSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topicWeekNum: { color: colors.blueDark, fontSize: 13, fontWeight: '700' },
  topicCopy: { flex: 1, gap: 2 },
  topicTitle: { color: colors.text, fontSize: 14, fontWeight: '600', lineHeight: 19 },
  topicMeta: { color: colors.muted, fontSize: 11, lineHeight: 15 },

  disclaimer: { color: colors.mutedStrong, fontSize: 12, lineHeight: 16, textAlign: 'center' },
  optionList: { gap: 8 },
});
