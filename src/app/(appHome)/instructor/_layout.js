import { Stack } from 'expo-router';
import { InstructorProvider } from '../../../components/InstructorContext';

export default function InstructorLayout() {
  return (
    <InstructorProvider>
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
        <Stack.Screen name="instructorDashboard" />
        <Stack.Screen name="mySubjects" />
        <Stack.Screen name="subjectDetail" />
        <Stack.Screen name="consultations" />
        <Stack.Screen name="analytics" />
        <Stack.Screen name="more" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="profile" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="archivedSyllabi" />
      </Stack>
    </InstructorProvider>
  );
}
