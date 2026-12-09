import { Stack } from 'expo-router';

export default function LandingLayout() {
  return (
    <Stack
      initialRouteName="login"
      screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
    >
      <Stack.Screen name="login" />
    </Stack>
  );
}
