import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StudentWorkflowShell, {
  studentTheme as colors,
} from '../../../components/StudentWorkflowShell';

const inactiveStudents = [
  {
    name: 'Marco Villanueva',
    id: 'STU-2025-0184',
    department: 'COE',
    yearLevel: 'Year 3',
    section: 'Section B',
  },
  {
    name: 'Ina Flores',
    id: 'STU-2025-0240',
    department: 'CBA',
    yearLevel: 'Year 2',
    section: 'Section A',
  },
];

function InactiveStudentCard({ student, selected, onToggle }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityLabel={`${student.name}, ${student.id}, ${student.department}, ${student.yearLevel}, ${student.section}`}
      accessibilityState={{ checked: selected }}
      onPress={onToggle}
      style={styles.studentCard}
    >
      <View style={[styles.checkbox, !selected && styles.checkboxUnselected]}>
        {selected && <Ionicons name="checkmark" size={22} color={colors.blue} />}
      </View>
      <View style={styles.studentDetails}>
        <Text style={styles.studentName}>{student.name}</Text>
        <Text style={styles.studentId}>{student.id}</Text>
        <Text style={styles.studentPlacement}>
          {student.department} · {student.yearLevel} / {student.section} · Inactive
        </Text>
      </View>
    </Pressable>
  );
}

export default function SuperAdminInactiveStudents() {
  const [selectedIds, setSelectedIds] = useState(() =>
    inactiveStudents.map((student) => student.id),
  );

  const toggleStudent = (studentId) => {
    setSelectedIds((currentIds) =>
      currentIds.includes(studentId)
        ? currentIds.filter((id) => id !== studentId)
        : [...currentIds, studentId],
    );
  };
  const count = selectedIds.length;

  return (
    <StudentWorkflowShell>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.eyebrow}>STUDENT MANAGEMENT</Text>
        <Text style={styles.title}>Select inactive students</Text>
        <Text style={styles.subtitle}>
          Only inactive records can be permanently deleted.
        </Text>

        <View style={styles.studentList}>
          {inactiveStudents.map((student) => (
            <InactiveStudentCard
              key={student.id}
              onToggle={() => toggleStudent(student.id)}
              selected={selectedIds.includes(student.id)}
              student={student}
            />
          ))}
        </View>

        <Text style={styles.selectedCount}>
          {count} selected
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: count === 0 }}
          disabled={count === 0}
          style={[styles.reviewButton, count === 0 && styles.reviewButtonDisabled]}
        >
          <Text style={styles.reviewButtonText}>
            Review deletion of {count} {count === 1 ? 'student' : 'students'}
          </Text>
        </Pressable>
      </ScrollView>
    </StudentWorkflowShell>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    paddingHorizontal: 19,
    paddingTop: 31,
    paddingBottom: 24,
    backgroundColor: colors.background,
  },
  eyebrow: {
    color: colors.blue,
    fontSize: 11,
    fontWeight: '800',
  },
  title: {
    color: colors.text,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
    marginTop: 17,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 14,
    lineHeight: 21,
    marginTop: 9,
  },
  studentList: {
    gap: 13,
    marginTop: 17,
  },
  studentCard: {
    minHeight: 88,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.white,
  },
  checkbox: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: colors.lightBlue,
  },
  checkboxUnselected: {
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  studentDetails: {
    flex: 1,
  },
  studentName: {
    color: colors.text,
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
  },
  studentId: {
    color: colors.secondary,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 2,
  },
  studentPlacement: {
    color: colors.secondary,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  selectedCount: {
    color: colors.secondary,
    fontSize: 14,
    fontWeight: '700',
    marginTop: 16,
  },
  reviewButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#B91F35',
    marginTop: 16,
  },
  reviewButtonDisabled: {
    opacity: 0.55,
  },
  reviewButtonText: {
    color: colors.white,
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
});
