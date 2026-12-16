import { Stack } from 'expo-router';

export default function AppHomeLayout() {
  return (
    <Stack
      initialRouteName="superadmin/saDashboard"
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
<<<<<<< Updated upstream
=======
      <Stack.Screen name="programchair/ProgramChairDashboard" />
      <Stack.Screen name="programchair/PcStudents" />
      <Stack.Screen name="programchair/PcSubjects" />
      <Stack.Screen name="programchair/PcArchive" />
      <Stack.Screen name="instructor/dashboard" />
>>>>>>> Stashed changes
      <Stack.Screen name="superadmin/saDashboard" />
      <Stack.Screen name="superadmin/saManage" />
      <Stack.Screen name="superadmin/saStudents" />
      <Stack.Screen name="superadmin/saStudentImport" />
      <Stack.Screen name="superadmin/saStudentAdd" />
      <Stack.Screen name="superadmin/saStudentInactive" />
      <Stack.Screen name="superadmin/saDepartments" />
      <Stack.Screen name="superadmin/saDepartmentImport" />
      <Stack.Screen name="superadmin/saInstructors" />
      <Stack.Screen name="superadmin/saInstructorImport" />
      <Stack.Screen name="superadmin/saProgramChairs" />
      <Stack.Screen name="superadmin/saProgramChairImport" />
      <Stack.Screen name="superadmin/saSections" />
      <Stack.Screen name="superadmin/saSectionImport" />
    </Stack>
  );
}
