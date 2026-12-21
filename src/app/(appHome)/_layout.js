import { Stack } from 'expo-router';

export default function AppHomeLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="instructor" />
      <Stack.Screen name="programchair/ProgramChairDashboard" />
      <Stack.Screen name="programchair/PcStudents" />
      <Stack.Screen name="programchair/PcStudentImport" />
      <Stack.Screen name="programchair/PcArchive" />
      <Stack.Screen name="programchair/PcSubjects" />
      <Stack.Screen name="programchair/PcSubjectImport" />
      <Stack.Screen name="superadmin/saDashboard" />
      <Stack.Screen name="superadmin/saManage" />
      <Stack.Screen name="superadmin/saDepartments" />
      <Stack.Screen name="superadmin/saDepartmentImport" />
      <Stack.Screen name="superadmin/saInstructors" />
      <Stack.Screen name="superadmin/saInstructorImport" />
      <Stack.Screen name="superadmin/saProgramChairs" />
      <Stack.Screen name="superadmin/saProgramChairImport" />
      <Stack.Screen name="superadmin/saSections" />
      <Stack.Screen name="superadmin/saSectionImport" />
      <Stack.Screen name="superadmin/saStudents" />
      <Stack.Screen name="superadmin/saStudentAdd" />
      <Stack.Screen name="superadmin/saStudentImport" />
      <Stack.Screen name="superadmin/saStudentInactive" />
    </Stack>
  );
}
