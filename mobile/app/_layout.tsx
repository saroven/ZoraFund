import React, { useEffect, useState, useRef } from 'react';
import { View, ActivityIndicator, Alert, Linking, StyleSheet } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useAuthStore } from '../src/store/authStore';
import { useNetworkStore } from '../src/store/networkStore';
import { api } from '../src/api/client';
import { OfflineBanner } from '../src/components/common/OfflineBanner';
import { colors } from '../src/theme/colors';
import { setupAlertPolyfill } from '../src/utils/alertPolyfill';

setupAlertPolyfill();

function RootNavigation() {
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated, isLoading, initializeAuth } = useAuthStore();
  const initializeNetworkListener = useNetworkStore((state) => state.initializeNetworkListener);
  const [appReady, setAppReady] = useState(false);

  useEffect(() => {
    const unsubNet = initializeNetworkListener();
    initializeAuth().then(() => setAppReady(true));

    // Bootstrap app config & check force updates
    api.getAppConfig()
      .then((res) => {
        const config = res.data;
        if (config?.versioning?.force_update) {
          Alert.alert(
            'Update Required',
            'A mandatory update is required to continue using ZoraFund.',
            [
              {
                text: 'Update Now',
                onPress: () => {
                  const url = config?.versioning?.play_store_url || config?.versioning?.app_store_url || 'https://zorafund.com';
                  Linking.openURL(url);
                },
              },
            ],
            { cancelable: false }
          );
        }
      })
      .catch(() => {});

    return () => {
      unsubNet();
    };
  }, []);

  useEffect(() => {
    if (!appReady || isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isLoading, appReady, segments]);

  if (!appReady || isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <OfflineBanner />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack>
    </View>
  );
}

export default function RootLayout() {
  // useRef ensures a stable QueryClient instance across re-renders
  // and avoids the module-scope singleton pitfall during testing/SSR
  const queryClientRef = useRef<QueryClient | null>(null);
  if (!queryClientRef.current) {
    queryClientRef.current = new QueryClient({
      defaultOptions: {
        queries: {
          retry: 2,
          staleTime: 1000 * 30, // 30 seconds
        },
      },
    });
  }

  return (
    <QueryClientProvider client={queryClientRef.current}>
      <RootNavigation />
    </QueryClientProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
