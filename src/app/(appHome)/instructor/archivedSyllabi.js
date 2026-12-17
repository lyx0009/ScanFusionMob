import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  Card,
  EmptyState,
  IconPlate,
  LoadingCard,
  colors,
} from '../../../components/InstructorUI';
import { InstructorScreenHeader } from '../../../components/InstructorScreens';
import { ConfirmDialog } from '../../../components/InstructorControls';
import { useInstructorData } from '../../../components/InstructorDataProvider';

function SyllabusRow({ item, onRestore, isLast }) {
  return (
    <Card style={styles.row}>
      <IconPlate name="archive-outline" size={36} tone="purple" />
      <View style={styles.rowCopy}>
        <Text style={styles.rowTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.rowMeta} numberOfLines={2}>
          {[item.code, item.term, item.archivedAt ? `Archived ${item.archivedAt}` : null]
            .filter(Boolean)
            .join('  ·  ')}
        </Text>
        {item.topics > 0 ? (
          <Text style={styles.rowMeta}>{item.topics} topics</Text>
        ) : null}
      </View>
      <AppButton label="Restore" variant="secondary" compact onPress={onRestore} />
    </Card>
  );
}

export default function ArchivedSyllabi() {
  const { archivedSyllabi, loadArchivedSyllabi, restoreArchivedSyllabus } = useInstructorData();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      await loadArchivedSyllabi();
      if (active) setLoading(false);
    }, 0);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [loadArchivedSyllabi]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadArchivedSyllabi();
    setRefreshing(false);
  };

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="RECORDS"
        title="Archived syllabi"
        subtitle="Subjects from previous terms"
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/instructor/more'))}
      />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.blue} />
        }
      >
        {loading ? (
          <LoadingCard lines={3} />
        ) : archivedSyllabi.length === 0 ? (
          <EmptyState
            icon="archive-outline"
            title="No archived syllabi"
            description="Syllabi from previous terms will be kept here for reference."
          />
        ) : (
          archivedSyllabi.map((item, index) => (
            <SyllabusRow
              key={item.id ?? `syllabus-${index}`}
              item={item}
              isLast={index === archivedSyllabi.length - 1}
              onRestore={() => setConfirm(item)}
            />
          ))
        )}
      </ScrollView>

      <ConfirmDialog
        visible={Boolean(confirm)}
        title="Restore this syllabus?"
        description={confirm ? `“${confirm.title}” will be moved back to an active subject.` : undefined}
        confirmLabel="Restore"
        onConfirm={() => {
          if (confirm) restoreArchivedSyllabus(confirm.id);
          setConfirm(null);
        }}
        onCancel={() => setConfirm(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14 },
  rowCopy: { flex: 1, gap: 3 },
  rowTitle: { color: colors.text, fontSize: 15, fontWeight: '700', lineHeight: 20 },
  rowMeta: { color: colors.muted, fontSize: 12, lineHeight: 16 },
});
