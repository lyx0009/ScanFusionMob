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
import DepartmentActionsSheet from '../../../components/DepartmentActionsSheet';
import DepartmentDeleteRulesDialog from '../../../components/DepartmentDeleteRulesDialog';
import DepartmentForm from '../../../components/DepartmentForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

const initialDepartments = [
  {
    code: 'CCS',
    name: 'College of Computer Studies',
    programChairs: 2,
    instructors: 12,
    students: 386,
    subjects: 24,
  },
  {
    code: 'COE',
    name: 'College of Engineering',
    programChairs: 2,
    instructors: 9,
    students: 241,
    subjects: 19,
  },
  {
    code: 'CBA',
    name: 'College of Business',
    programChairs: 1,
    instructors: 7,
    students: 198,
    subjects: 15,
  },
];

function DepartmentCard({ department, onMore }) {
  return (
    <View style={styles.departmentCard}>
      <View style={styles.departmentTopRow}>
        <View style={styles.departmentIcon}>
          <Ionicons name="business-outline" size={22} color={colors.blue} />
        </View>
        <View style={styles.departmentCopy}>
          <Text style={styles.departmentName}>{department.name}</Text>
          <Text style={styles.departmentCode}>{department.code}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${department.name}`}
          onPress={onMore}
          style={styles.moreButton}
        >
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.secondary} />
        </Pressable>
      </View>
      <View style={styles.divider} />
      <Text style={styles.metricText}>
        {department.programChairs} Program {department.programChairs === 1 ? 'Chair' : 'Chairs'}
        {'  ·  '}
        {department.instructors} instructors
      </Text>
      <Text style={styles.metricText}>
        {department.students} students
        {'  ·  '}
        {department.subjects} subjects
      </Text>
    </View>
  );
}

export default function SuperAdminDepartments() {
  const [departments, setDepartments] = useState(initialDepartments);
  const [search, setSearch] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [departmentForm, setDepartmentForm] = useState(null);
  const [deletionDepartment, setDeletionDepartment] = useState(null);
  const [templateVisible, setTemplateVisible] = useState(false);

  const visibleDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return departments.filter((department) =>
      `${department.name} ${department.code}`.toLowerCase().includes(query),
    );
  }, [departments, search]);

  const saveDepartment = (updatedDepartment) => {
    if (departmentForm.isNew) {
      setDepartments((currentDepartments) => [
        ...currentDepartments,
        {
          ...updatedDepartment,
          programChairs: 0,
          instructors: 0,
          students: 0,
          subjects: 0,
        },
      ]);
    } else {
      setDepartments((currentDepartments) =>
        currentDepartments.map((department) =>
          department.code === departmentForm.code
            ? { ...department, ...updatedDepartment }
            : department,
        ),
      );
    }
    setDepartmentForm(null);
  };

  return (
    <StudentWorkflowShell
      onBack={departmentForm ? () => setDepartmentForm(null) : undefined}
    >
      {departmentForm ? (
        <View style={styles.formContainer}>
          <DepartmentForm
            department={departmentForm}
            onDelete={() => setDeletionDepartment(departmentForm)}
            onSave={saveDepartment}
          />
          {deletionDepartment && (
            <DepartmentDeleteRulesDialog
              department={deletionDepartment}
              onClose={() => setDeletionDepartment(null)}
            />
          )}
        </View>
      ) : (
        <View style={styles.body}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
            <Text style={styles.title}>Departments</Text>
            <Text style={styles.subtitle}>6 departments in your workspace.</Text>

            <View style={styles.searchField}>
              <Ionicons name="search-outline" size={21} color={colors.secondary} />
              <TextInput
                accessibilityLabel="Search departments"
                autoCapitalize="none"
                onChangeText={setSearch}
                placeholder="Search departments"
                placeholderTextColor={colors.secondary}
                style={styles.searchInput}
                value={search}
              />
            </View>

            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  setDepartmentForm({ code: '', name: '', isNew: true })
                }
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>+ Add</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saDepartmentImport')}
                style={styles.importButton}
              >
                <Text style={styles.importButtonText}>Import CSV</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => setTemplateVisible(true)}
                style={styles.templateButton}
              >
                <Text style={styles.templateButtonText}>Template</Text>
              </Pressable>
            </View>

            <View style={styles.departmentList}>
              {visibleDepartments.map((department) => (
                <DepartmentCard
                  key={department.code}
                  department={department}
                  onMore={() => setSelectedDepartment(department)}
                />
              ))}
              {visibleDepartments.length === 0 && (
                <Text style={styles.emptyState}>No departments match your search.</Text>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={() => setDeletionDepartment(departments[0])}
              style={styles.reviewButton}
            >
              <Text style={styles.reviewButtonText}>
                Review department deletion rules
              </Text>
            </Pressable>
          </ScrollView>

          {selectedDepartment && (
            <DepartmentActionsSheet
              department={selectedDepartment}
              onClose={() => setSelectedDepartment(null)}
              onDelete={() => {
                setDeletionDepartment(selectedDepartment);
                setSelectedDepartment(null);
              }}
              onEdit={() => {
                setDepartmentForm({ ...selectedDepartment, isNew: false });
                setSelectedDepartment(null);
              }}
            />
          )}
          {deletionDepartment && (
            <DepartmentDeleteRulesDialog
              department={deletionDepartment}
              onClose={() => setDeletionDepartment(null)}
            />
          )}
          {templateVisible && (
            <StudentTemplateSheet onClose={() => setTemplateVisible(false)} />
          )}
        </View>
      )}
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    backgroundColor: colors.background,
  },
  formContainer: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 19,
    paddingTop: 27,
    paddingBottom: 22,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 39,
    fontWeight: '800',
    marginTop: 11,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  searchField: {
    height: 45,
    paddingHorizontal: 13,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
    marginTop: 16,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    color: colors.text,
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 13,
  },
  addButton: {
    height: 44,
    minWidth: 58,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
  },
  addButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  importButton: {
    height: 44,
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
    height: 44,
    paddingHorizontal: 3,
    justifyContent: 'center',
  },
  templateButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  departmentList: {
    gap: 12,
    marginTop: 13,
  },
  departmentCard: {
    paddingHorizontal: 13,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  departmentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  departmentIcon: {
    width: 42,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  departmentCopy: {
    flex: 1,
  },
  departmentName: {
    color: colors.text,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '800',
  },
  departmentCode: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  moreButton: {
    width: 34,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 10,
    marginBottom: 8,
  },
  metricText: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 19,
    marginTop: 3,
  },
  reviewButton: {
    minHeight: 44,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 13,
  },
  reviewButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  emptyState: {
    color: colors.secondary,
    fontSize: 13,
    paddingVertical: 20,
    textAlign: 'center',
  },
});
