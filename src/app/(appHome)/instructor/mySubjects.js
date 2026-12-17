import { useMemo, useState } from 'react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  EmptyState,
  InstructorTabBar,
  LoadingCard,
  NoticeBanner,
  colors,
} from '../../../components/InstructorUI';
import {
  ActionPill,
  InstructorScreenHeader,
  TermsFilterSheet,
} from '../../../components/InstructorScreens';
import { SubjectCard } from '../../../components/InstructorSubjectCards';
import { useInstructor } from '../../../components/InstructorContext';

export default function MySubjects() {
  const { loading, refreshing, errorMessage, subjects, refresh } = useInstructor();
  const [term, setTerm] = useState('All');
  const [filterOpen, setFilterOpen] = useState(false);
  const [dismissedError, setDismissedError] = useState(false);

  const terms = useMemo(() => {
    const set = new Set(['All']);
    subjects.forEach((subject) => {
      const label = [subject.semester, subject.schoolYear].filter(Boolean).join(' · ');
      if (label) set.add(label);
    });
    return Array.from(set);
  }, [subjects]);

  const filtered = useMemo(() => {
    if (term === 'All') return subjects;
    return subjects.filter((subject) => {
      const label = [subject.semester, subject.schoolYear].filter(Boolean).join(' · ');
      return label === term;
    });
  }, [subjects, term]);

  const isInitialLoading = loading && !refreshing;

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="COURSEWORK"
        title="My Subjects"
        subtitle="Your assigned classes and sections"
        rightAction={
          <ActionPill
            icon="options-outline"
            label={term === 'All' ? 'Filter' : term}
            active={term !== 'All'}
            onPress={() => setFilterOpen(true)}
          />
        }
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setDismissedError(false);
              refresh();
            }}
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

        {isInitialLoading ? (
          <LoadingCard lines={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="book-outline"
            title="No subjects assigned"
            description="Your subjects will appear when your department adds them."
          />
        ) : (
          <>
            <Text style={styles.countLabel}>
              {filtered.length} {filtered.length === 1 ? 'subject' : 'subjects'}
              {term !== 'All' ? ` · ${term}` : ''}
            </Text>
            {filtered.map((subject, index) => (
              <SubjectCard
                key={subject.recordKey ?? subject.id ?? `subject-${index}`}
                subject={subject}
                onOpen={() =>
                  router.push({
                    pathname: '/instructor/subjectDetail',
                    params: { id: String(subject.id ?? index) },
                  })
                }
                onAnalytics={() =>
                  router.push({
                    pathname: '/instructor/analytics',
                    params: { subjectId: String(subject.id ?? index) },
                  })
                }
              />
            ))}
          </>
        )}
      </ScrollView>

      <InstructorTabBar activeKey="subjects" />

      <TermsFilterSheet
        visible={filterOpen}
        terms={terms}
        value={term}
        onSelect={setTerm}
        onClose={() => setFilterOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 12 },

  countLabel: { color: colors.muted, fontSize: 12, fontWeight: '600', lineHeight: 16 },
});
