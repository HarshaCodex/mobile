import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { API_URL } from '../src/api/client';
import { ensureDeviceId } from '../src/lib/device';
import { ensureNotificationSetup } from '../src/lib/notifications';
import { useTheme } from '../src/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30_000,
      refetchOnWindowFocus: false,
    },
  },
});

export default function RootLayout() {
  const t = useTheme();
  const [, setReady] = useState(false);
  const bootstrapped = useRef(false);

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;

    // Identity and notification permission are both idempotent and independent,
    // so neither blocks the first render.
    ensureDeviceId(API_URL).catch(() => {});
    ensureNotificationSetup().catch(() => {});
    setReady(true);
  }, []);

  // Tapping a reminder should land on the list it is about, not the index.
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      const listId = (response.notification.request.content.data as { listId?: string } | null)
        ?.listId;
      if (listId) router.push(`/list/${listId}`);
    });
    return () => sub.remove();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              headerStyle: { backgroundColor: t.surface },
              headerTintColor: t.text,
              headerTitleStyle: { fontWeight: '700' },
              contentStyle: { backgroundColor: t.bg },
            }}
          >
            <Stack.Screen name="index" options={{ title: 'My Lists' }} />
            <Stack.Screen name="list/[id]" options={{ title: '' }} />
            <Stack.Screen
              name="add-items"
              options={{ presentation: 'modal', title: 'Add items' }}
            />
          </Stack>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
