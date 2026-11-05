import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RootNavigator } from './src/navigation/RootNavigator';
import { AppNotificationModal } from './src/components/feedback/AppNotificationModal';

import { useThemeStore } from './src/stores/useThemeStore';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export default function App() {
  const themeMode = useThemeStore((state) => state.themeMode);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <StatusBar style={themeMode === 'dark' ? 'light' : 'dark'} />
        <RootNavigator />
        <AppNotificationModal />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

