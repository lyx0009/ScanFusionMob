import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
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
import StudentFiltersSheet from '../../../components/StudentFiltersSheet';
import StudentActionsSheet from '../../../components/StudentActionsSheet';
import StudentDeactivateDialog from '../../../components/StudentDeactivateDialog';
import StudentEditForm from '../../../components/StudentEditForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

const initialFilters = {
  department: 'All departments',
  yearLevel: 'All year levels',
  section: 'All sections',
  status: 'All',
};

const initialStudents = [
  {
    name: 'Alyssa Mendoza',
    firstName: 'Alyssa',
    middleName: 'Marie',
    lastName: 'Mendoza',
    id: 'STU-2026-0142',
    email: 'a.mendoza@student.scanfusion.edu',
    department: 'CCS',
    yearLevel: 'Year 2',
    section: 'Section A',
    status: 'Active',
  },
  {
    name: 'Marco Villanueva',
    firstName: 'Marco',
    middleName: '',
    lastName: 'Villanueva',
    id: 'STU-2025-0184',
    email: 'm.villanueva@student.scanfusion.edu',
    department: 'COE',
    yearLevel: 'Year 3',
    section: 'Section B',
    status: 'Inactive',
  },
  {
    name: 'Ina Flores',
    firstName: 'Ina',
    middleName: '',
    lastName: 'Flores',
    id: 'STU-2025-0240',
    email: 'i.flores@student.scanfusion.edu',
    department: 'CBA',
    yearLevel: 'Year 2',
    section: 'Section A',
    status: 'Inactive',
  },
];

function StudentCard({ student, onMore }) {
  const isActive = student.status === 'Active';

  return (
    <View style={styles.studentCard}>
      <View style={styles.studentTopRow}>
        <View style={styles.studentIcon}>
          <MaterialCommunityIcons name="school-outline" size={23} color={colors.blue} />
        </View>
        <View style={styles.studentIdentity}>
          <Text style={styles.studentName}>{student.name}</Text>
          <Text style={styles.studentId}>{student.id}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${student.name}`}
          onPress={onMore}
          style={styles.moreButton}
        >
          <Ionicons name="ellipsis-horizontal" size={20} color={colors.secondary} />
        </Pressable>
      </View>
      <View style={[styles.statusBadge, isActive ? styles.activeBadge : styles.inactiveBadge]}>
        <Text style={[styles.statusText, isActive ? styles.activeText : styles.inactiveText]}>
          {student.status}
        </Text>
      </View>
      <View style={styles.studentDivider} />
      <Text style={styles.studentEmail}>{student.email}</Text>
      <Text style={styles.studentPlacement}>
        {student.department} · {student.yearLevel} / {student.section}
      </Text>
    </View>
  );
}

export default function SuperAdminStudents() {
  const [students, setStudents] = useState(initialStudents);
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState(initialFilters);
  const [appliedFilters, setAppliedFilters] = useState(initialFilters);
  const [filtersVisible, setFiltersVisible] = useState(false);
  const [templateVisible, setTemplateVisible] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [editingStudent, setEditingStudent] = useState(null);
  const [deactivatingStudent, setDeactivatingStudent] = useState(null);

  const visibleStudents = useMemo(() => {
    const query = search.trim().toLowerCase();

    return students.filter((student) => {
      const matchesSearch =
        !query ||
        [student.name, student.id, student.email].some((value) =>
          value.toLowerCase().includes(query),
        );
      const matchesDepartment =
        appliedFilters.department === 'All departments' ||
        student.department === appliedFilters.department;
      const matchesYear =
        appliedFilters.yearLevel === 'All year levels' ||
        student.yearLevel === appliedFilters.yearLevel;
      const matchesSection =
        appliedFilters.section === 'All sections' ||
        student.section === appliedFilters.section;
      const matchesStatus =
        appliedFilters.status === 'All' || student.status === appliedFilters.status;

      return (
        matchesSearch &&
        matchesDepartment &&
        matchesYear &&
        matchesSection &&
        matchesStatus
      );
    });
  }, [appliedFilters, search, students]);

  return (
    <StudentWorkflowShell
      onBack={editingStudent ? () => setEditingStudent(null) : undefined}
    >
      {editingStudent ? (
        <StudentEditForm
          onSave={(updatedStudent) => {
            setStudents((currentStudents) =>
              currentStudents.map((student) =>
                student.id === editingStudent.id ? updatedStudent : student,
              ),
            );
            setEditingStudent(null);
          }}
          student={editingStudent}
        />
      ) : (
        <View style={styles.body}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Text style={styles.eyebrow}>MANAGE DIRECTORY</Text>
            <Text style={styles.title}>Students</Text>
            <Text style={styles.subtitle}>1,284 active students across 6 departments.</Text>

            <View style={styles.searchRow}>
              <View style={styles.searchField}>
                <Ionicons name="search-outline" size={20} color={colors.secondary} />
                <TextInput
                  accessibilityLabel="Search students"
                  autoCapitalize="none"
                  onChangeText={setSearch}
                  placeholder="Search students"
                  placeholderTextColor={colors.secondary}
                  style={styles.searchInput}
                  value={search}
                />
              </View>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setFilters(appliedFilters);
                  setFiltersVisible(true);
                }}
                style={styles.filterButton}
              >
                <Text style={styles.filterButtonText}>Filters</Text>
                <Ionicons name="options-outline" size={17} color={colors.blue} />
              </Pressable>
            </View>

            <View style={styles.actionRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saStudentAdd')}
                style={styles.addButton}
              >
                <Text style={styles.addButtonText}>+ Add</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/superadmin/saStudentImport')}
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

            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/superadmin/saStudentInactive')}
              style={styles.inactiveButton}
            >
              <Text style={styles.inactiveButtonText}>Select inactive students</Text>
            </Pressable>

            <View style={styles.studentList}>
              {visibleStudents.map((student) => (
                <StudentCard
                  key={student.id}
                  onMore={() => setSelectedStudent(student)}
                  student={student}
                />
              ))}
              {visibleStudents.length === 0 && (
                <Text style={styles.emptyState}>No students match these filters.</Text>
              )}
            </View>
          </ScrollView>

          {filtersVisible && (
            <StudentFiltersSheet
              filters={filters}
              onApply={() => {
                setAppliedFilters(filters);
                setFiltersVisible(false);
              }}
              onCancel={() => {
                setFilters(appliedFilters);
                setFiltersVisible(false);
              }}
              onChange={(key, value) => {
                setFilters((current) => ({ ...current, [key]: value }));
              }}
              onReset={() => setFilters(initialFilters)}
            />
          )}
          {templateVisible && (
            <StudentTemplateSheet onClose={() => setTemplateVisible(false)} />
          )}
          {selectedStudent && (
            <StudentActionsSheet
              onClose={() => setSelectedStudent(null)}
              onDeactivate={() => {
                setDeactivatingStudent(selectedStudent);
                setSelectedStudent(null);
              }}
              onEdit={() => {
                setEditingStudent(selectedStudent);
                setSelectedStudent(null);
              }}
              student={selectedStudent}
            />
          )}
          {deactivatingStudent && (
            <StudentDeactivateDialog
              onCancel={() => setDeactivatingStudent(null)}
              onConfirm={() => {
                setStudents((currentStudents) =>
                  currentStudents.map((student) =>
                    student.id === deactivatingStudent.id
                      ? { ...student, status: 'Inactive' }
                      : student,
                  ),
                );
                setDeactivatingStudent(null);
              }}
            />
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
  content: {
    paddingHorizontal: 19,
    paddingTop: 20,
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
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 5,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 13,
    marginTop: 3,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  searchField: {
    height: 44,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    padding: 0,
    color: colors.text,
    fontSize: 13,
  },
  filterButton: {
    height: 44,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
  },
  filterButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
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
  inactiveButton: {
    height: 42,
    alignSelf: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginTop: 12,
  },
  inactiveButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  studentList: {
    gap: 12,
    marginTop: 13,
  },
  studentCard: {
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.white,
  },
  studentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  studentIcon: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  studentIdentity: {
    flex: 1,
  },
  studentName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  studentId: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 2,
  },
  moreButton: {
    width: 32,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 14,
    marginTop: 10,
  },
  activeBadge: {
    backgroundColor: colors.activeBackground,
  },
  inactiveBadge: {
    backgroundColor: colors.inactiveBackground,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '700',
  },
  activeText: {
    color: colors.activeText,
  },
  inactiveText: {
    color: colors.secondary,
  },
  studentDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: 8,
    marginBottom: 8,
  },
  studentEmail: {
    color: colors.secondary,
    fontSize: 12,
  },
  studentPlacement: {
    color: colors.secondary,
    fontSize: 12,
    marginTop: 8,
  },
  emptyState: {
    color: colors.secondary,
    fontSize: 13,
    paddingVertical: 20,
    textAlign: 'center',
  },
});
