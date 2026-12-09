import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const queryClient = new QueryClient();

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <Stack
          initialRouteName="(landing)"
          screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(landing)" options={{ title: 'Landing' }} />
          <Stack.Screen name="(appHome)" options={{ title: 'MainApp' }} />
          <Stack.Screen name="superadmin" />
        </Stack>
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}
