import { useCallback, useEffect, useMemo, useState } from 'react';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  AppButton,
  Card,
  EmptyState,
  LoadingCard,
  NoticeBanner,
  colors,
} from '../../../components/InstructorUI';
import { InstructorScreenHeader, useTimedFlag } from '../../../components/InstructorScreens';
import {
  BottomSheet,
  ConfirmDialog,
  FormField,
  OptionRow,
  SegmentedTabs,
  SuccessToast,
} from '../../../components/InstructorControls';
import {
  MaterialRow,
  TopicCard,
  subjectIdentity,
  subjectTermLine,
} from '../../../components/InstructorSubjectCards';
import { useInstructor } from '../../../components/InstructorContext';
import { useInstructorData } from '../../../components/InstructorDataProvider';

const WORKSPACE_TABS = [
  { key: 'overview', label: 'Overview' },
  { key: 'syllabus', label: 'Syllabus' },
  { key: 'materials', label: 'Materials' },
  { key: 'analytics', label: 'Analytics' },
];

const MATERIAL_TYPES = [
  { key: 'pdf', label: 'PDF', icon: 'document-text-outline' },
  { key: 'ppt', label: 'PPT', icon: 'easel-outline' },
  { key: 'video', label: 'Video', icon: 'play-circle-outline' },
];

function StatCard({ value, label, tone = 'blue' }) {
  const tones = {
    blue: { bg: colors.blueSoft, color: colors.blueDark },
    green: { bg: colors.greenSoft, color: colors.green },
  };
  const palette = tones[tone] ?? tones.blue;
  return (
    <View style={[styles.statCard, { backgroundColor: palette.bg }]}>
      <Text style={[styles.statValue, { color: palette.color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: palette.color }]}>{label}</Text>
    </View>
  );
}

function errorText(error, fallback) {
  const data = error?.response?.data;
  const errors = data?.errors;
  if (errors && typeof errors === 'object') {
    const first = Array.isArray(errors) ? errors[0] : Object.values(errors).flat().find(Boolean);
    if (first) return String(first);
  }
  return data?.message || error?.message || fallback;
}

export default function SubjectDetail() {
  const params = useLocalSearchParams();
  const subjectIdParam = String(params.id ?? '');
  const { subjects } = useInstructor();
  const {
    topicsBySubject,
    materialsBySubject,
    loadingTopics,
    loadingMaterials,
    loadTopics,
    loadMaterials,
    toggleTopicLock,
    addTopic,
    updateTopic,
    removeTopic,
    addMaterial,
    removeMaterial,
    importSyllabus,
  } = useInstructorData();

  const subject = useMemo(
    () => subjects.find((item, index) => String(item.id ?? index) === subjectIdParam) ?? null,
    [subjects, subjectIdParam],
  );
  const subjectKey = subject ? String(subject.id ?? subjectIdParam) : subjectIdParam;

  const [tab, setTab] = useState(String(params.tab ?? 'overview'));
  const [refreshing, setRefreshing] = useState(false);
  const [toast, setToast] = useTimedFlag();
  const [actionError, setActionError] = useState('');

  const topics = topicsBySubject[subjectKey];
  const materials = materialsBySubject[subjectKey];

  useEffect(() => {
    if (!subjectKey) return;
    if ((tab === 'syllabus' || tab === 'materials') && !topics && !loadingTopics) loadTopics(subjectKey);
    if (tab === 'materials' && !materials && !loadingMaterials) loadMaterials(subjectKey);
  }, [tab, subjectKey, topics, materials, loadingTopics, loadingMaterials, loadTopics, loadMaterials]);

  const onRefresh = useCallback(async () => {
    if (!subjectKey) return;
    setRefreshing(true);
    await Promise.all([loadTopics(subjectKey), loadMaterials(subjectKey)]);
    setRefreshing(false);
  }, [subjectKey, loadTopics, loadMaterials]);

  /* ----------------------------- topic sheets ----------------------------- */
  const [topicSheet, setTopicSheet] = useState({ visible: false, mode: 'add', topic: null });
  const [topicDraft, setTopicDraft] = useState({ week: '', title: '', summary: '' });
  const [topicError, setTopicError] = useState('');
  const [savingTopic, setSavingTopic] = useState(false);
  const [importing, setImporting] = useState(false);

  const pickSyllabusPdf = async () => {
    setActionError('');
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
        type: 'application/pdf',
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      setImporting(true);
      const imported = await importSyllabus(subjectKey, {
        uri: asset.uri,
        name: asset.name ?? 'syllabus.pdf',
        mimeType: asset.mimeType ?? 'application/pdf',
      });
      if (imported?.saved && imported.topics.length > 0) {
        setToast(true);
      } else {
        setActionError('No weekly topics could be extracted from that PDF.');
      }
    } catch (error) {
      setActionError(errorText(error, 'Could not import the syllabus PDF.'));
    } finally {
      setImporting(false);
    }
  };

  const openAddTopic = () => {
    setTopicError('');
    setTopicDraft({ week: String((topics?.length ?? 0) + 1), title: '', summary: '' });
    setTopicSheet({ visible: true, mode: 'add', topic: null });
  };
  const openEditTopic = (topic) => {
    setTopicError('');
    setTopicDraft({ week: String(topic.week ?? ''), title: topic.title ?? '', summary: topic.summary ?? '' });
    setTopicSheet({ visible: true, mode: 'edit', topic });
  };
  const saveTopic = async () => {
    if (!topicDraft.title.trim()) {
      setTopicError('Give the topic a title.');
      return;
    }
    if (!Number(topicDraft.week)) {
      setTopicError('Enter a week number.');
      return;
    }
    const draft = {
      weekNumber: Number(topicDraft.week),
      title: topicDraft.title.trim(),
      summary: topicDraft.summary.trim(),
    };
    setSavingTopic(true);
    setTopicError('');
    try {
      if (topicSheet.mode === 'edit' && topicSheet.topic) {
        await updateTopic(subjectKey, topicSheet.topic.id, draft);
      } else {
        await addTopic(subjectKey, draft);
      }
      setTopicSheet({ visible: false, mode: 'add', topic: null });
      setToast(true);
    } catch (error) {
      setTopicError(errorText(error, 'Could not save the topic. Please try again.'));
    } finally {
      setSavingTopic(false);
    }
  };

  const [topicMenu, setTopicMenu] = useState(null); // topic object
  const [confirmDelete, setConfirmDelete] = useState(null); // { kind, id, label, topicId }
  const [deleting, setDeleting] = useState(false);

  /* --------------------------- material sheets --------------------------- */
  const [materialSheet, setMaterialSheet] = useState(false);
  const [materialDraft, setMaterialDraft] = useState({
    topicId: '',
    title: '',
    type: 'pdf',
    file: null,
  });
  const [materialError, setMaterialError] = useState('');
  const [savingMaterial, setSavingMaterial] = useState(false);
  const [topicPickerOpen, setTopicPickerOpen] = useState(false);

  const openAddMaterial = () => {
    setMaterialError('');
    setMaterialDraft({ topicId: '', title: '', type: 'pdf', file: null });
    setTopicPickerOpen(false);
    setMaterialSheet(true);
    if (!topics && !loadingTopics) loadTopics(subjectKey);
  };

  const pickFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      setMaterialDraft((d) => ({
        ...d,
        file: { uri: asset.uri, name: asset.name ?? 'material', mimeType: asset.mimeType },
        title: d.title || stripExtension(asset.name ?? ''),
      }));
    } catch {
      // Picker cancelled or unavailable.
    }
  };

  const saveMaterial = async () => {
    if (!materialDraft.topicId) {
      setMaterialError('Pick which topic this material belongs to.');
      return;
    }
    if (!materialDraft.title.trim()) {
      setMaterialError('Give the material a title.');
      return;
    }
    const topic = (topics ?? []).find((item) => String(item.id) === String(materialDraft.topicId));
    setSavingMaterial(true);
    setMaterialError('');
    try {
      await addMaterial(subjectKey, {
        topicId: materialDraft.topicId,
        topicTitle: topic?.title ?? '',
        title: materialDraft.title.trim(),
        type: materialDraft.type,
        file: materialDraft.file,
      });
      setMaterialSheet(false);
      setMaterialDraft({ topicId: '', title: '', type: 'pdf', file: null });
      setToast(true);
      // A material upload changes files under the topic; refresh the list.
      loadMaterials(subjectKey);
    } catch (error) {
      setMaterialError(errorText(error, 'Could not add the material. Please try again.'));
    } finally {
      setSavingMaterial(false);
    }
  };

  const handleToggleLock = async (topic) => {
    setActionError('');
    try {
      await toggleTopicLock(subjectKey, topic.id);
    } catch (error) {
      setActionError(errorText(error, 'Could not update the topic lock.'));
    }
  };

  const runDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    setActionError('');
    try {
      if (confirmDelete.kind === 'topic') {
        await removeTopic(subjectKey, confirmDelete.id);
      } else {
        await removeMaterial(subjectKey, { id: confirmDelete.id, topicId: confirmDelete.topicId });
      }
    } catch (error) {
      setActionError(errorText(error, 'Could not delete this item.'));
    } finally {
      setDeleting(false);
      setConfirmDelete(null);
    }
  };

  /* -------------------------- topic option sheet -------------------------- */
  const topicOptions = (
    <BottomSheet
      visible={Boolean(topicMenu)}
      onClose={() => setTopicMenu(null)}
      title={topicMenu?.title ?? 'Topic'}
      subtitle={topicMenu?.week ? `Week ${topicMenu.week}` : undefined}
    >
      <View style={styles.optionList}>
        <OptionRow
          label={topicMenu?.locked ? 'Unlock topic' : 'Lock topic'}
          icon={topicMenu?.locked ? 'lock-open-outline' : 'lock-closed-outline'}
          onPress={() => {
            const target = topicMenu;
            setTopicMenu(null);
            handleToggleLock(target);
          }}
        />
        <OptionRow
          label="Edit topic"
          icon="create-outline"
          onPress={() => {
            const target = topicMenu;
            setTopicMenu(null);
            openEditTopic(target);
          }}
        />
        <OptionRow
          label="Delete topic"
          icon="trash-outline"
          onPress={() => {
            const target = topicMenu;
            setTopicMenu(null);
            setConfirmDelete({ kind: 'topic', id: target.id, label: target.title });
          }}
        />
      </View>
    </BottomSheet>
  );

  /* --------------------------------- render -------------------------------- */

  if (!subject && !subjectIdParam) {
    return (
      <View style={styles.screen}>
        <InstructorScreenHeader
          eyebrow="COURSEWORK"
          title="Subject"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/instructor/mySubjects'))}
        />
        <View style={styles.emptyWrap}>
          <EmptyState
            icon="book-outline"
            title="Subject not found"
            description="Pick a subject from My Subjects to open its workspace."
            actionLabel="My Subjects"
            onAction={() => router.replace('/instructor/mySubjects')}
          />
        </View>
      </View>
    );
  }

  const selectedTopic = (topics ?? []).find((item) => String(item.id) === String(materialDraft.topicId));

  return (
    <View style={styles.screen}>
      <InstructorScreenHeader
        eyebrow="COURSEWORK"
        title={subject?.title || 'Subject'}
        subtitle={subject ? [subjectIdentity(subject), subjectTermLine(subject)].filter(Boolean).join(' · ') : 'Workspace'}
        onBack={() => (router.canGoBack() ? router.back() : router.replace('/instructor/mySubjects'))}
      />
      <SegmentedTabs
        tabs={WORKSPACE_TABS}
        activeKey={tab}
        onChange={(key) => {
          if (key === 'analytics') {
            router.push({
              pathname: '/instructor/analytics',
              params: { subjectId: subjectKey },
            });
            return;
          }
          setTab(key);
        }}
      />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.blue} />
        }
      >
        {toast ? (
          <SuccessToast title="Saved" message="Your changes are live for students." />
        ) : null}

        {actionError ? (
          <NoticeBanner
            tone="red"
            message={actionError}
            actionLabel="Dismiss"
            onAction={() => setActionError('')}
          />
        ) : null}

        {tab === 'overview' ? (
          <>
            <Card style={styles.infoCard}>
              <Text style={styles.infoTitle}>About this subject</Text>
              <Text style={styles.infoText}>
                {subject?.description ||
                  'Add topics and materials so your students know what to study and when.'}
              </Text>
            </Card>

            <View style={styles.statRow}>
              <StatCard value={subject ? String(subject.students) : '0'} label="Students" />
              <StatCard
                value={subject ? String(topics?.length ?? subject.topics) : '0'}
                label="Topics"
                tone="green"
              />
            </View>
            <View style={styles.statRow}>
              <StatCard
                value={subject ? String(materials?.length ?? subject.materials) : '0'}
                label="Materials"
              />
              <StatCard
                value={subject ? `${subject.units || 0}` : '0'}
                label="Units"
                tone="green"
              />
            </View>

            <View style={styles.quickRow}>
              <AppButton
                label="Syllabus"
                icon="list-outline"
                variant="secondary"
                onPress={() => setTab('syllabus')}
                style={styles.quickButton}
              />
              <AppButton
                label="Materials"
                icon="document-text-outline"
                variant="secondary"
                onPress={() => setTab('materials')}
                style={styles.quickButton}
              />
            </View>
          </>
        ) : null}

        {tab === 'syllabus' ? (
          <>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Syllabus topics</Text>
              <AppButton label="Add topic" icon="add" onPress={openAddTopic} compact />
            </View>
            <AppButton
              label={importing ? 'Importing…' : 'Import syllabus PDF'}
              icon="cloud-upload-outline"
              variant="secondary"
              fullWidth
              loading={importing}
              onPress={pickSyllabusPdf}
            />
            {!topics && loadingTopics ? (
              <LoadingCard lines={3} />
            ) : topics && topics.length > 0 ? (
              topics.map((topic) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  onPress={() => setTopicMenu(topic)}
                  onMenu={() => setTopicMenu(topic)}
                />
              ))
            ) : (
              <EmptyState
                icon="list-outline"
                title="No topics yet"
                description="Add your first topic so students can start tracking progress."
                actionLabel="Add topic"
                onAction={openAddTopic}
              />
            )}
          </>
        ) : null}

        {tab === 'materials' ? (
          <>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Learning materials</Text>
              <AppButton label="Add material" icon="add" onPress={openAddMaterial} compact />
            </View>
            {!materials && loadingMaterials ? (
              <LoadingCard lines={3} />
            ) : materials && materials.length > 0 ? (
              materials.map((material) => (
                <MaterialRow
                  key={material.id}
                  material={material}
                  onOpen={() => setTopicMenu(null)}
                  onMenu={() =>
                    setConfirmDelete({
                      kind: 'material',
                      id: material.id,
                      topicId: material.topicId,
                      label: material.title,
                    })
                  }
                />
              ))
            ) : (
              <EmptyState
                icon="document-text-outline"
                title="No materials yet"
                description="Upload notes, slides or videos for this subject."
                actionLabel="Add material"
                onAction={openAddMaterial}
              />
            )}
          </>
        ) : null}
      </ScrollView>

      {/* Add / edit topic sheet */}
      <BottomSheet
        visible={topicSheet.visible}
        onClose={() => !savingTopic && setTopicSheet({ visible: false, mode: 'add', topic: null })}
        title={topicSheet.mode === 'edit' ? 'Edit topic' : 'Add topic'}
        subtitle="Give students a clear title and a short summary."
      >
        <FormField
          label="Week number"
          value={topicDraft.week}
          onChangeText={(week) => setTopicDraft((d) => ({ ...d, week: week.replace(/[^0-9]/g, '') }))}
          placeholder="e.g. 4"
          keyboardType="number-pad"
        />
        <FormField
          label="Topic title"
          value={topicDraft.title}
          onChangeText={(title) => setTopicDraft((d) => ({ ...d, title }))}
          placeholder="e.g. Graphs & Traversals"
          error={topicError}
        />
        <FormField
          label="Summary (optional)"
          value={topicDraft.summary}
          onChangeText={(summary) => setTopicDraft((d) => ({ ...d, summary }))}
          placeholder="One or two lines about what students will learn"
          multiline
        />
        <AppButton
          label={topicSheet.mode === 'edit' ? 'Save topic' : 'Add topic'}
          fullWidth
          loading={savingTopic}
          onPress={saveTopic}
        />
        <AppButton
          label="Cancel"
          variant="secondary"
          fullWidth
          disabled={savingTopic}
          onPress={() => setTopicSheet({ visible: false, mode: 'add', topic: null })}
        />
      </BottomSheet>

      {topicOptions}

      {/* Add material sheet */}
      <BottomSheet
        visible={materialSheet}
        onClose={() => !savingMaterial && setMaterialSheet(false)}
        title="Add material"
        subtitle="Notes, slides or videos students can open."
      >
        <ScrollView
          style={styles.sheetScroll}
          contentContainerStyle={styles.sheetContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.fieldLabel}>Topic</Text>
          <OptionRow
            label={selectedTopic ? `Week ${selectedTopic.week} · ${selectedTopic.title}` : 'Choose a topic'}
            icon="list-outline"
            selected={Boolean(materialDraft.topicId)}
            onPress={() => setTopicPickerOpen((open) => !open)}
          />
          {topicPickerOpen ? (
            <View style={styles.optionList}>
              {(topics ?? []).length === 0 ? (
                <Text style={styles.helperText}>Add a syllabus topic first.</Text>
              ) : (
                (topics ?? []).map((topic) => (
                  <OptionRow
                    key={topic.id}
                    label={`Week ${topic.week} · ${topic.title}`}
                    icon="list-outline"
                    selected={String(topic.id) === String(materialDraft.topicId)}
                    onPress={() => {
                      setMaterialDraft((d) => ({ ...d, topicId: String(topic.id) }));
                      setTopicPickerOpen(false);
                    }}
                  />
                ))
              )}
            </View>
          ) : null}

          <FormField
            label="Title"
            value={materialDraft.title}
            onChangeText={(title) => setMaterialDraft((d) => ({ ...d, title }))}
            placeholder="e.g. Binary Trees — Lecture Notes"
            error={materialError}
          />

          <Text style={styles.fieldLabel}>Type</Text>
          <View style={styles.typeRow}>
            {MATERIAL_TYPES.map((type) => (
              <OptionRow
                key={type.key}
                label={type.label}
                icon={type.icon}
                selected={materialDraft.type === type.key}
                onPress={() => setMaterialDraft((d) => ({ ...d, type: type.key }))}
              />
            ))}
          </View>

          <Text style={styles.fieldLabel}>File</Text>
          <OptionRow
            label={materialDraft.file ? materialDraft.file.name : 'Choose a file to upload'}
            icon={materialDraft.file ? 'checkmark-circle-outline' : 'cloud-upload-outline'}
            selected={Boolean(materialDraft.file)}
            onPress={pickFile}
          />
          {materialDraft.file ? (
            <AppButton
              label="Remove file"
              variant="text"
              compact
              onPress={() => setMaterialDraft((d) => ({ ...d, file: null }))}
            />
          ) : null}

          <AppButton label="Add material" fullWidth loading={savingMaterial} onPress={saveMaterial} />
          <AppButton
            label="Cancel"
            variant="secondary"
            fullWidth
            disabled={savingMaterial}
            onPress={() => setMaterialSheet(false)}
          />
        </ScrollView>
      </BottomSheet>

      {/* Delete confirmation */}
      <ConfirmDialog
        visible={Boolean(confirmDelete)}
        title={
          confirmDelete?.kind === 'material' ? 'Delete this material?' : 'Delete this topic?'
        }
        description={
          confirmDelete
            ? `“${confirmDelete.label}” will be removed from this subject.`
            : undefined
        }
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={runDelete}
        onCancel={() => !deleting && setConfirmDelete(null)}
      />
    </View>
  );
}

function stripExtension(name) {
  return String(name ?? '').replace(/\.[^.]+$/, '');
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 28, gap: 14 },
  emptyWrap: { padding: 20 },

  infoCard: { gap: 8 },
  infoTitle: { color: colors.text, fontSize: 16, fontWeight: '700', lineHeight: 21 },
  infoText: { color: colors.muted, fontSize: 13, lineHeight: 18 },

  statRow: { flexDirection: 'row', gap: 10 },
  statCard: { flex: 1, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 14, gap: 2 },
  statValue: { fontSize: 22, fontWeight: '700', lineHeight: 28 },
  statLabel: { fontSize: 12, fontWeight: '500', lineHeight: 16 },

  quickRow: { flexDirection: 'row', gap: 10 },
  quickButton: { flex: 1 },

  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700', lineHeight: 23, flex: 1 },

  optionList: { gap: 8 },
  fieldLabel: { color: colors.text, fontSize: 12, fontWeight: '700', lineHeight: 16 },
  helperText: { color: colors.muted, fontSize: 12, lineHeight: 16 },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sheetScroll: { flexGrow: 0 },
  sheetContent: { gap: 12, paddingBottom: 4 },
});
