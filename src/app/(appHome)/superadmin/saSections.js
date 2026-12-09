import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import SectionActionsSheet from '../../../components/SectionActionsSheet';
import SectionDeleteDialog from '../../../components/SectionDeleteDialog';
import SectionForm from '../../../components/SectionForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

const initialSections = [
  {
    id: 'SEC-001',
    departmentCode: 'CCS',
    departmentName: 'College of Computer Studies',
    yearLevel: 2,
    sectionLetters: ['A', 'B', 'C'],
    updatedAt: 'Dec 2, 2026',
  },
  {
    id: 'SEC-002',
    departmentCode: 'COE',
    departmentName: 'College of Engineering',
    yearLevel: 3,
    sectionLetters: ['A', 'B'],
    updatedAt: 'Nov 25, 2026',
  },
  {
    id: 'SEC-003',
    departmentCode: 'CBA',
    departmentName: 'College of Business',
    yearLevel: 1,
    sectionLetters: ['A', 'B', 'C'],
    updatedAt: 'Nov 19, 2026',
  },
];

function SectionCard({ section, onOpenActions }) {
  return (
    <View style={styles.sectionCard}>
      <View style={styles.cardHeading}>
        <View style={styles.sectionIcon}>
          <Ionicons name="grid-outline" size={23} color={colors.blue} />
        </View>
        <View style={styles.sectionCopy}>
          <Text style={styles.sectionTitle}>
            {section.departmentCode} · Year {section.yearLevel}
          </Text>
          <Text style={styles.sectionCount}>
            {section.sectionLetters.length}{' '}
            {section.sectionLetters.length === 1 ? 'section' : 'sections'}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${section.departmentCode} Year ${section.yearLevel}`}
          onPress={() => onOpenActions(section)}
          style={styles.moreButton}
        >
          <Ionicons
            name="ellipsis-horizontal"
            size={21}
            color={colors.secondary}
          />
        </Pressable>
      </View>

      <View style={styles.letterList}>
        {section.sectionLetters.map((letter) => (
          <View key={letter} style={styles.letterChip}>
            <Text style={styles.letterText}>{letter}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.updatedText}>Updated {section.updatedAt}</Text>
    </View>
  );
}

export default function SuperAdminSections() {
  const [sections, setSections] = useState(initialSections);
  const [search, setSearch] = useState('');
  const [formSection, setFormSection] = useState(null);
  const [actionSection, setActionSection] = useState(null);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [templateOpen, setTemplateOpen] = useState(false);

  const visibleSections = useMemo(() => {
    const query = search.trim().toLowerCase();
    return sections.filter((section) =>
      [
        section.departmentCode,
        section.departmentName,
        `year ${section.yearLevel}`,
        section.sectionLetters.join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [sections, search]);
  const totalConfigurations = 24 + sections.length - initialSections.length;

  const beginAdd = () => {
    setFormSection({
      id: `SEC-NEW-${Date.now()}`,
      departmentCode: '',
      departmentName: '',
      yearLevel: '',
      sectionLetters: [],
      isNew: true,
    });
  };

  const saveSection = (updatedSection) => {
    const { isNew, ...section } = updatedSection;
    if (isNew) {
      setSections((currentSections) => [
        ...currentSections,
        { ...section, updatedAt: 'Today' },
      ]);
    } else {
      setSections((currentSections) =>
        currentSections.map((currentSection) =>
          currentSection.id === section.id
            ? { ...currentSection, ...section, updatedAt: 'Today' }
            : currentSection,
        ),
      );
    }
    setFormSection(null);
  };

  const beginEdit = (section) => {
    setFormSection(section);
    setActionSection(null);
    setActionSheetOpen(false);
  };

  const openDeleteDialog = (section) => {
    setDeleteTarget(section);
    setActionSheetOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    setSections((currentSections) =>
      currentSections.filter((section) => section.id !== deleteTarget.id),
    );
    if (formSection && formSection.id === deleteTarget.id) {
      setFormSection(null);
    }
    setDeleteTarget(null);
  };

  const closeForm = () => {
    setFormSection(null);
    setDeleteTarget(null);
  };

  return (
    <StudentWorkflowShell onBack={formSection ? closeForm : undefined}>
      {formSection ? (
        <View style={styles.formContainer}>
          <SectionForm
            existingSections={sections}
            onDelete={() => openDeleteDialog(formSection)}
            onSave={saveSection}
            section={formSection}
          />
          {deleteTarget && (
            <SectionDeleteDialog
              onCancel={() => setDeleteTarget(null)}
              onConfirm={confirmDelete}
            />
          )}
        </View>
      ) : (
        <View style={styles.listBody}>
          <ScrollView
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
            <Text style={styles.title}>Sections</Text>
            <Text style={styles.subtitle}>
              {totalConfigurations} department and year-level configurations.
            </Text>

            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={20} color={colors.secondary} />
              <TextInput
                onChangeText={setSearch}
                placeholder="Search sections"
                placeholderTextColor={colors.secondary}
                style={styles.searchInput}
                value={search}
              />
            </View>

            <View style={styles.toolbar}>
              <Pressable
                accessibilityRole="button"
                onPress={beginAdd}
                style={styles.addButton}
              >
                <Ionicons name="add" size={18} color={colors.white} />
                <Text style={styles.addButtonText}>Add</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saSectionImport')}
                style={styles.importButton}
              >
                <Text style={styles.importButtonText}>Import CSV</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setTemplateOpen(true)}
                style={styles.templateButton}
              >
                <Text style={styles.templateButtonText}>Template</Text>
              </Pressable>
            </View>

            <View style={styles.sectionList}>
              {visibleSections.length ? (
                visibleSections.map((section) => (
                  <SectionCard
                    key={section.id}
                    onOpenActions={(target) => {
                      setActionSection(target);
                      setActionSheetOpen(true);
                    }}
                    section={section}
                  />
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>No sections found</Text>
                  <Text style={styles.emptyDescription}>
                    Try another department, year level, or section letter.
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

          {actionSheetOpen && actionSection && (
            <SectionActionsSheet
              onClose={() => setActionSheetOpen(false)}
              onDelete={() => openDeleteDialog(actionSection)}
              onEdit={() => beginEdit(actionSection)}
              section={actionSection}
            />
          )}
          {deleteTarget && (
            <SectionDeleteDialog
              onCancel={() => setDeleteTarget(null)}
              onConfirm={confirmDelete}
            />
          )}
          {templateOpen && (
            <StudentTemplateSheet
              onClose={() => setTemplateOpen(false)}
              saveUnavailable
            />
          )}
        </View>
      )}
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  listBody: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 19,
    paddingTop: 31,
    paddingBottom: 26,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 12,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 39,
    fontWeight: '800',
    marginTop: 10,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 15,
    lineHeight: 21,
    marginTop: 5,
  },
  searchBox: {
    height: 46,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 13,
    backgroundColor: colors.white,
    marginTop: 17,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 14,
  },
  addButton: {
    minHeight: 45,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  importButton: {
    minHeight: 45,
    paddingHorizontal: 13,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
  },
  importButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  templateButton: {
    minHeight: 45,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  sectionList: {
    marginTop: 14,
  },
  sectionCard: {
    paddingHorizontal: 14,
    paddingVertical: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 20,
    backgroundColor: colors.white,
    marginBottom: 13,
  },
  cardHeading: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionIcon: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  sectionCopy: {
    flex: 1,
    minWidth: 0,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  sectionCount: {
    color: colors.secondary,
    fontSize: 13,
    marginTop: 3,
  },
  moreButton: {
    width: 39,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  letterList: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  letterChip: {
    minWidth: 30,
    height: 30,
    paddingHorizontal: 9,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.lightBlue,
  },
  letterText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '800',
  },
  updatedText: {
    color: colors.secondary,
    fontSize: 13,
    marginTop: 12,
  },
  emptyState: {
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.white,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  emptyDescription: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 6,
    textAlign: 'center',
  },
  formContainer: {
    flex: 1,
  },
});
