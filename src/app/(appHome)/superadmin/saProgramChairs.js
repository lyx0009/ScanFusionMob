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
import ProgramChairDeleteDialog from '../../../components/ProgramChairDeleteDialog';
import ProgramChairForm from '../../../components/ProgramChairForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

const initialProgramChairs = [
  {
    id: 'PC-001',
    firstName: 'Maria',
    lastName: 'Santos',
    name: 'Maria Santos',
    email: 'm.santos@scanfusion.edu',
    departmentCode: 'CCS',
    departmentName: 'College of Computer Studies',
    instructors: 12,
    students: 386,
    lastUpdated: 'Aug 12, 2026',
  },
  {
    id: 'PC-002',
    firstName: 'Daniel',
    lastName: 'Reyes',
    name: 'Daniel Reyes',
    email: 'd.reyes@scanfusion.edu',
    departmentCode: 'COE',
    departmentName: 'College of Engineering',
    instructors: 9,
    students: 241,
    lastUpdated: 'Aug 19, 2026',
  },
  {
    id: 'PC-003',
    firstName: 'Elena',
    lastName: 'Cruz',
    name: 'Elena Cruz',
    email: 'e.cruz@scanfusion.edu',
    departmentCode: 'CBA',
    departmentName: 'College of Business',
    instructors: 7,
    students: 198,
    lastUpdated: 'Sep 2, 2026',
  },
];

function ProgramChairCard({ chair, onEdit }) {
  return (
    <View style={styles.chairCard}>
      <View style={styles.cardHeading}>
        <View style={styles.chairIcon}>
          <Ionicons
            name="shield-checkmark-outline"
            size={24}
            color={colors.blue}
          />
        </View>
        <View style={styles.chairCopy}>
          <Text style={styles.chairName}>{chair.name}</Text>
          <Text numberOfLines={1} style={styles.chairEmail}>
            {chair.email}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Edit ${chair.name}`}
          onPress={onEdit}
          style={styles.editButton}
        >
          <Ionicons name="chevron-forward" size={23} color={colors.blue} />
        </Pressable>
      </View>

      <Text style={styles.departmentText}>
        {chair.departmentCode} · {chair.departmentName}
      </Text>

      <View style={styles.cardDivider} />
      <View style={styles.cardFooter}>
        <Text style={styles.metricsText}>
          {chair.instructors} instructors
          {'  ·  '}
          {chair.students} students
        </Text>
        <Text style={styles.updatedText}>{chair.lastUpdated}</Text>
      </View>
    </View>
  );
}

export default function SuperAdminProgramChairs() {
  const [chairs, setChairs] = useState(initialProgramChairs);
  const [search, setSearch] = useState('');
  const [formChair, setFormChair] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [templateOpen, setTemplateOpen] = useState(false);

  const visibleChairs = useMemo(() => {
    const query = search.trim().toLowerCase();
    return chairs.filter((chair) =>
      `${chair.name} ${chair.email} ${chair.departmentCode} ${chair.departmentName}`
        .toLowerCase()
        .includes(query),
    );
  }, [chairs, search]);
  const totalChairCount = 8 + chairs.length - initialProgramChairs.length;

  const beginAdd = () => {
    setFormChair({
      id: `PC-NEW-${Date.now()}`,
      firstName: '',
      lastName: '',
      name: '',
      email: '',
      departmentCode: '',
      departmentName: '',
      isNew: true,
    });
  };

  const saveChair = (updatedChair) => {
    const { isNew, ...chair } = updatedChair;
    if (isNew) {
      setChairs((currentChairs) => [
        ...currentChairs,
        {
          ...chair,
          instructors: 0,
          students: 0,
          lastUpdated: 'Today',
        },
      ]);
    } else {
      setChairs((currentChairs) =>
        currentChairs.map((currentChair) =>
          currentChair.id === chair.id
            ? { ...currentChair, ...chair }
            : currentChair,
        ),
      );
    }
    setFormChair(null);
  };

  const confirmDelete = () => {
    if (!formChair) return;
    setChairs((currentChairs) =>
      currentChairs.filter((chair) => chair.id !== formChair.id),
    );
    setDeleteOpen(false);
    setFormChair(null);
  };

  const closeForm = () => {
    setFormChair(null);
    setDeleteOpen(false);
  };

  return (
    <StudentWorkflowShell onBack={formChair ? closeForm : undefined}>
      {formChair ? (
        <View style={styles.formContainer}>
          <ProgramChairForm
            chair={formChair}
            onDelete={() => setDeleteOpen(true)}
            onSave={saveChair}
          />
          {deleteOpen && (
            <ProgramChairDeleteDialog
              onCancel={() => setDeleteOpen(false)}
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
            <Text style={styles.title}>Program Chairs</Text>
            <Text style={styles.subtitle}>
              {totalChairCount} Program Chairs across 6 departments.
            </Text>

            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={20} color={colors.secondary} />
              <TextInput
                onChangeText={setSearch}
                placeholder="Search program chairs"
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
                onPress={() => router.push('/superadmin/saProgramChairImport')}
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

            <View style={styles.chairList}>
              {visibleChairs.length ? (
                visibleChairs.map((chair) => (
                  <ProgramChairCard
                    key={chair.id}
                    chair={chair}
                    onEdit={() => setFormChair(chair)}
                  />
                ))
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>No program chairs found</Text>
                  <Text style={styles.emptyDescription}>
                    Try another name, email, or department.
                  </Text>
                </View>
              )}
            </View>
          </ScrollView>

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
    paddingTop: 32,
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
  chairList: {
    marginTop: 14,
  },
  chairCard: {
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
  chairIcon: {
    width: 43,
    height: 43,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  chairCopy: {
    flex: 1,
    minWidth: 0,
  },
  chairName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  chairEmail: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 3,
  },
  editButton: {
    width: 35,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  departmentText: {
    color: colors.secondary,
    fontSize: 13,
    marginTop: 11,
  },
  cardDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 10,
    marginBottom: 9,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  metricsText: {
    flex: 1,
    color: colors.navy,
    fontSize: 12,
    fontWeight: '700',
  },
  updatedText: {
    color: colors.secondary,
    fontSize: 11,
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
