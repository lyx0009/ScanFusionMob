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
import InstructorActionDialog from '../../../components/InstructorActionDialog';
import InstructorActionsSheet from '../../../components/InstructorActionsSheet';
import InstructorForm from '../../../components/InstructorForm';
import StudentTemplateSheet from '../../../components/StudentTemplateSheet';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

const initialInstructors = [
  {
    id: 'INS-001',
    firstName: 'Joaquin',
    middleName: 'R.',
    lastName: 'Dela Cruz',
    name: 'Joaquin Dela Cruz',
    email: 'j.delacruz@scanfusion.edu',
    phone: '+63 917 555 0168',
    departments: ['CCS', 'COE'],
    subjects: 4,
    status: 'Active',
  },
  {
    id: 'INS-002',
    firstName: 'Nina',
    middleName: '',
    lastName: 'Garcia',
    name: 'Nina Garcia',
    email: 'n.garcia@scanfusion.edu',
    phone: '+63 917 555 0181',
    departments: ['CBA'],
    subjects: 3,
    status: 'Active',
  },
  {
    id: 'INS-003',
    firstName: 'Rafael',
    middleName: '',
    lastName: 'Bautista',
    name: 'Rafael Bautista',
    email: 'r.bautista@scanfusion.edu',
    phone: '+63 917 555 0124',
    departments: ['CCS'],
    subjects: 2,
    status: 'Inactive',
  },
];

function InstructorCard({ instructor, onOpenActions }) {
  const isActive = instructor.status === 'Active';

  return (
    <View style={styles.instructorCard}>
      <View style={styles.cardHeader}>
        <View style={styles.avatar}>
          <Ionicons name="person-outline" size={20} color={colors.blue} />
        </View>
        <View style={styles.instructorCopy}>
          <Text style={styles.instructorName}>{instructor.name}</Text>
          <Text numberOfLines={1} style={styles.instructorEmail}>
            {instructor.email}
          </Text>
        </View>
        <View style={[styles.statusPill, isActive ? styles.activePill : styles.inactivePill]}>
          <Text style={[styles.statusText, isActive ? styles.activeText : styles.inactiveText]}>
            {instructor.status}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`More actions for ${instructor.name}`}
          onPress={() => onOpenActions(instructor)}
          style={styles.moreButton}
        >
          <Ionicons name="ellipsis-vertical" size={19} color={colors.secondary} />
        </Pressable>
      </View>

      <View style={styles.detailRow}>
        <Ionicons name="call-outline" size={15} color={colors.secondary} />
        <Text style={styles.detailText}>{instructor.phone || 'Phone not provided'}</Text>
      </View>
      <View style={styles.assignmentRow}>
        <View style={styles.assignmentTextGroup}>
          <Ionicons name="business-outline" size={15} color={colors.secondary} />
          <Text style={styles.detailText}>
            {instructor.departments.join(', ')} · {instructor.subjects} subjects
          </Text>
        </View>
      </View>
    </View>
  );
}

function InstructorSuccess({ onReturn }) {
  return (
    <StudentWorkflowShell>
      <ScrollView
        contentContainerStyle={styles.successContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>SUCCESS FEEDBACK</Text>
        <Text style={styles.successTitle}>Changes saved</Text>

        <View style={styles.successCard}>
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={25} color="#167552" />
          </View>
          <Text style={styles.successCardTitle}>Update complete</Text>
          <Text style={styles.successDescription}>
            Your changes were saved successfully.
          </Text>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={onReturn}
          style={styles.returnButton}
        >
          <Text style={styles.returnButtonText}>Return to Manage</Text>
        </Pressable>
      </ScrollView>
    </StudentWorkflowShell>
  );
}

export default function SuperAdminInstructors() {
  const [instructors, setInstructors] = useState(initialInstructors);
  const [search, setSearch] = useState('');
  const [screen, setScreen] = useState('list');
  const [formMode, setFormMode] = useState('edit');
  const [formInstructor, setFormInstructor] = useState(null);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionSheetOpen, setActionSheetOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState(null);
  const [templateOpen, setTemplateOpen] = useState(false);

  const filteredInstructors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return instructors;

    return instructors.filter((instructor) =>
      [
        instructor.name,
        instructor.email,
        instructor.phone,
        instructor.departments.join(' '),
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [instructors, search]);

  const beginAdd = () => {
    setFormMode('add');
    setFormInstructor({
      id: `INS-NEW-${Date.now()}`,
      firstName: '',
      middleName: '',
      lastName: '',
      name: '',
      email: '',
      phone: '',
      departments: [],
      subjects: 0,
      status: 'Active',
    });
    setScreen('form');
  };

  const beginEdit = (instructor) => {
    setActionTarget(instructor);
    setFormInstructor(instructor);
    setFormMode('edit');
    setActionSheetOpen(false);
    setScreen('form');
  };

  const saveInstructor = (updatedInstructor) => {
    setInstructors((currentInstructors) => {
      const alreadyExists = currentInstructors.some(
        (instructor) => instructor.id === updatedInstructor.id,
      );
      return alreadyExists
        ? currentInstructors.map((instructor) =>
            instructor.id === updatedInstructor.id ? updatedInstructor : instructor,
          )
        : [...currentInstructors, updatedInstructor];
    });
    setActionTarget(updatedInstructor);
    setScreen('success');
  };

  const openActionDialog = (instructor, action) => {
    setActionTarget(instructor);
    setActionSheetOpen(false);
    setDialogAction(action);
  };

  const updateStatus = (instructor, status) => {
    setInstructors((currentInstructors) =>
      currentInstructors.map((currentInstructor) =>
        currentInstructor.id === instructor.id
          ? { ...currentInstructor, status }
          : currentInstructor,
      ),
    );
    setActionTarget({ ...instructor, status });
    setActionSheetOpen(false);
    setScreen('success');
  };

  const confirmAction = () => {
    if (!actionTarget || !dialogAction) return;

    if (dialogAction === 'deactivate') {
      updateStatus(actionTarget, 'Inactive');
    } else if (dialogAction === 'delete') {
      setInstructors((currentInstructors) =>
        currentInstructors.filter((instructor) => instructor.id !== actionTarget.id),
      );
      setScreen('success');
    }

    setDialogAction(null);
  };

  const onBackFromForm = () => {
    if (dialogAction) {
      setDialogAction(null);
      return;
    }
    setScreen('list');
  };

  if (screen === 'success') {
    return <InstructorSuccess onReturn={() => router.back()} />;
  }

  if (screen === 'form' && formInstructor) {
    return (
      <StudentWorkflowShell onBack={onBackFromForm}>
        <InstructorForm
          instructor={formInstructor}
          mode={formMode}
          onDeactivate={() => openActionDialog(formInstructor, 'deactivate')}
          onDelete={() => openActionDialog(formInstructor, 'delete')}
          onReactivate={() => updateStatus(formInstructor, 'Active')}
          onSave={saveInstructor}
        />
        {dialogAction && (
          <InstructorActionDialog
            action={dialogAction}
            onCancel={() => setDialogAction(null)}
            onConfirm={confirmAction}
          />
        )}
      </StudentWorkflowShell>
    );
  }

  return (
    <StudentWorkflowShell>
      <View style={styles.listBody}>
        <ScrollView
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.eyebrow}>INSTRUCTOR DIRECTORY</Text>
          <Text style={styles.title}>Instructors</Text>
          <Text style={styles.subtitle}>42 active instructors across 6 departments.</Text>

          <View style={styles.toolbar}>
            <View style={styles.searchBox}>
              <Ionicons name="search-outline" size={18} color={colors.secondary} />
              <TextInput
                onChangeText={setSearch}
                placeholder="Search instructors"
                placeholderTextColor={colors.secondary}
                style={styles.searchInput}
                value={search}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={beginAdd}
              style={styles.addButton}
            >
              <Ionicons name="add" size={18} color={colors.white} />
              <Text style={styles.addButtonText}>Add</Text>
            </Pressable>
          </View>

          <View style={styles.importTools}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/superadmin/saInstructorImport')}
              style={styles.toolButton}
            >
              <Ionicons name="cloud-upload-outline" size={17} color={colors.blue} />
              <Text style={styles.toolButtonText}>Import CSV</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => setTemplateOpen(true)}
              style={styles.toolButton}
            >
              <Ionicons name="download-outline" size={17} color={colors.blue} />
              <Text style={styles.toolButtonText}>Template</Text>
            </Pressable>
          </View>

          <View style={styles.resultsHeader}>
            <Text style={styles.resultsTitle}>All instructors</Text>
            <Text style={styles.resultsCount}>{filteredInstructors.length} shown</Text>
          </View>

          {filteredInstructors.length ? (
            filteredInstructors.map((instructor) => (
              <InstructorCard
                key={instructor.id}
                instructor={instructor}
                onOpenActions={(target) => {
                  setActionTarget(target);
                  setActionSheetOpen(true);
                }}
              />
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>No instructors found</Text>
              <Text style={styles.emptyDescription}>
                Try another name, email, phone number, or department.
              </Text>
            </View>
          )}
        </ScrollView>

        {actionSheetOpen && actionTarget && (
          <InstructorActionsSheet
            instructor={actionTarget}
            onClose={() => setActionSheetOpen(false)}
            onDeactivate={() => openActionDialog(actionTarget, 'deactivate')}
            onDelete={() => openActionDialog(actionTarget, 'delete')}
            onEdit={() => beginEdit(actionTarget)}
            onReactivate={() => updateStatus(actionTarget, 'Active')}
          />
        )}
        {dialogAction && (
          <InstructorActionDialog
            action={dialogAction}
            onCancel={() => setDialogAction(null)}
            onConfirm={confirmAction}
          />
        )}
        {templateOpen && (
          <StudentTemplateSheet
            fileName="scanfusion_instructor_template.csv"
            onClose={() => setTemplateOpen(false)}
            saveUnavailable
          />
        )}
      </View>
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  listBody: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 19,
    paddingTop: 22,
    paddingBottom: 26,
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
    marginTop: 8,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 3,
  },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    marginTop: 17,
  },
  searchBox: {
    height: 46,
    flex: 1,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  addButton: {
    height: 46,
    paddingHorizontal: 12,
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
  importTools: {
    flexDirection: 'row',
    gap: 9,
    marginTop: 10,
  },
  toolButton: {
    minHeight: 42,
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.white,
  },
  toolButtonText: {
    color: colors.blue,
    fontSize: 13,
    fontWeight: '700',
  },
  resultsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 21,
    marginBottom: 10,
  },
  resultsTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  resultsCount: {
    color: colors.secondary,
    fontSize: 12,
  },
  instructorCard: {
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.white,
    marginBottom: 10,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 13,
    backgroundColor: colors.lightBlue,
    marginRight: 9,
  },
  instructorCopy: {
    flex: 1,
    minWidth: 0,
  },
  instructorName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: '800',
  },
  instructorEmail: {
    color: colors.secondary,
    fontSize: 11,
    marginTop: 3,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 9,
    marginLeft: 5,
  },
  activePill: {
    backgroundColor: colors.activeBackground,
  },
  inactivePill: {
    backgroundColor: colors.inactiveBackground,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
  },
  activeText: {
    color: colors.activeText,
  },
  inactiveText: {
    color: colors.secondary,
  },
  moreButton: {
    width: 31,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 2,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 12,
  },
  assignmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  assignmentTextGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  detailText: {
    color: colors.secondary,
    fontSize: 12,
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
  successContent: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 47,
    paddingBottom: 30,
  },
  successTitle: {
    color: colors.text,
    fontSize: 31,
    lineHeight: 39,
    fontWeight: '800',
    marginTop: 10,
  },
  successCard: {
    paddingHorizontal: 17,
    paddingVertical: 18,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
    marginTop: 21,
  },
  successIcon: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 15,
    backgroundColor: colors.activeBackground,
    marginBottom: 12,
  },
  successCardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  successDescription: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 5,
  },
  returnButton: {
    minHeight: 49,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.blue,
    marginTop: 23,
  },
  returnButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
});
