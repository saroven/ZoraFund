import { useEffect, useState } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, TouchableOpacity, AppState, type AppStateStatus } from 'react-native';
import { Stack, useRouter, useSegments, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../src/store/authStore';
import { useNetworkStore } from '../src/store/networkStore';
import { useSecurityStore } from '../src/store/securityStore';
import { registerSessionResetter } from '../src/store/sessionReset';
import { useToastStore } from '../src/store/toastStore';
import { api, type ApiError } from '../src/api/client';
import { OfflineBanner } from '../src/components/common/OfflineBanner';
import { AppLockScreen } from '../src/components/common/AppLockScreen';
import { ForceUpdateModal } from '../src/components/common/ForceUpdateModal';
import { ToastContainer } from '../src/components/ui/ToastContainer';
import { typography } from '../src/theme/typography';
import { useTheme } from '../src/theme/useTheme';
import { useThemeStore } from '../src/store/themeStore';
import { useLanguageStore } from '../src/store/languageStore';
import { setupAlertPolyfill } from '../src/utils/alertPolyfill';
import { restoreQueryCache, setupQueryCachePersister, setQueryCacheOwner } from '../src/utils/queryPersister';
import { initDrizzle } from '../src/db/client';
import { bootstrapSync } from '../src/sync/bootstrap';
import { repairOrphanedUserIds } from '../src/sync/apply';
import { getMeta, isBootstrapComplete } from '../src/sync/meta';
import { startSyncEngine, onSyncComplete, runSync } from '../src/sync/engine';
import { BootstrapScreen } from '../src/components/common/BootstrapScreen';

setupAlertPolyfill();

export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();
  return (
    <View style={[styles.errorContainer, { backgroundColor: colors.background }]}>
      <Text style={[styles.errorTitle, { color: colors.danger }]}>Application Notice</Text>
      <Text style={[styles.errorMessage, { color: colors.textPrimary }]}>{error.message || 'An unexpected runtime error occurred.'}</Text>
      <TouchableOpacity
        style={[styles.retryButton, { backgroundColor: colors.brandPrimary }]}
        onPress={retry}
        accessibilityRole="button"
        accessibilityLabel="Reload application"
      >
        <Text style={[styles.retryButtonText, { color: colors.brandPrimaryText }]}>Reload Application</Text>
      </TouchableOpacity>
    </View>
  );
}

function RootNavigation() {
  const router = useRouter();
  const segments = useSegments();
  const rootSegment = segments[0];
  // Field-level selectors, not whole-store destructuring: this component wraps
  // every screen in the app, so subscribing to the entire auth/security stores
  // re-rendered the whole navigator on changes it does not read — `token`, and
  // every isAppLocked/isAuthenticating/failedPinAttempts transition during an
  // unlock, which is already the heaviest moment in the app's lifecycle.
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isLoading = useAuthStore((state) => state.isLoading);
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const user = useAuthStore((state) => state.user);
  const isGuest = useAuthStore((state) => state.isGuest);
  const workspaceId = useAuthStore((state) => state.workspaceId);
  const hasPendingBind = useAuthStore((state) => state.hasPendingBind);
  const bindGuestData = useAuthStore((state) => state.bindGuestData);
  const markOrphanedData = useAuthStore((state) => state.markOrphanedData);
  const queryClient = useQueryClient();
  const initializeNetworkListener = useNetworkStore((state) => state.initializeNetworkListener);
  const initializeSecurity = useSecurityStore((state) => state.initializeSecurity);
  const markBackgrounded = useSecurityStore((state) => state.markBackgrounded);
  const lockIfGraceExpired = useSecurityStore((state) => state.lockIfGraceExpired);
  const [appReady, setAppReady] = useState(false);
  const [forceUpdateUrl, setForceUpdateUrl] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState(false);
  const [bootstrapDone, setBootstrapDone] = useState(false);

  useEffect(() => {
    let mounted = true;
    const unsubNet = initializeNetworkListener();
    initializeSecurity();
    // Drizzle must be open before any repo/hook touches it — including the
    // auth store's logout path, which wipes DB tables.
    initDrizzle()
      .then(() => {
        if (mounted) setDbReady(true);
      })
      .catch((e) => {
        console.warn('Drizzle init failed:', e);
        if (mounted) setDbReady(true); // let UI render an error state
      });
    initializeAuth().then(() => {
      if (mounted) setAppReady(true);
    });

    // Listen to background-to-foreground app state transitions.
    // NOTE: lock on 'background' only — 'inactive' also fires transiently
    // (incoming call, control center, and while the OS biometric dialog
    // itself is up). Locking on 'inactive' re-locks mid-auth and dismisses
    // the scanner, so the fingerprint prompt appears to never open.
    const appStateSub = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
      if (nextAppState === 'background') {
        markBackgrounded();
      } else if (nextAppState === 'active') {
        lockIfGraceExpired(60_000);
      }
    });

    // Bootstrap app config & check force updates. Uses a dedicated blocking
    // modal — never `Alert.alert`, which the polyfill would downgrade to a
    // dismissible toast (see `ForceUpdateModal`).
    api.getAppConfig()
      .then((res) => {
        const config = res.data;
        if (config?.versioning?.force_update) {
          setForceUpdateUrl(
            config?.versioning?.play_store_url ||
              config?.versioning?.app_store_url ||
              'https://zorafund.com'
          );
        }
      })
      .catch(() => {});

    return () => {
      mounted = false;
      unsubNet();
      appStateSub.remove();
    };
  }, [initializeNetworkListener, initializeSecurity, initializeAuth, markBackgrounded, lockIfGraceExpired]);

  const segKey = segments.join('/');

  // Session ownership: persisted aggregate cache is per-user. Restore runs
  // only after auth resolves so entries belonging to another user on this
  // device are never hydrated into memory.
  const userId = (user as unknown as { id?: string } | null)?.id ?? null;
  useEffect(() => {
    if (isLoading) return;
    setQueryCacheOwner(userId);
    if (userId) {
      void restoreQueryCache(queryClient).catch(() => {});
    }
  }, [isLoading, userId, queryClient]);

  // Bootstrap gate: after auth + DB init, run the full-lifetime pull unless
  // already complete for this user. Blocks entry into (tabs) until done.
  useEffect(() => {
    if (!appReady || isLoading || !dbReady) return;
    if (!isAuthenticated || !userId) {
      setBootstrapDone(true);
      return;
    }

    if (isGuest) {
      // Offline workspace: nothing to pull. If the DB meta points at a
      // different (previous) account, the token was lost — surface sign-in
      // recovery instead of silently hiding that data under the guest id.
      let cancelled = false;
      void (async () => {
        const metaUserId = await getMeta('user_id').catch(() => null);
        if (!cancelled && metaUserId && workspaceId && metaUserId !== workspaceId) {
          markOrphanedData();
        }
        if (!cancelled) setBootstrapDone(true);
      })();
      return () => {
        cancelled = true;
      };
    }

    if (hasPendingBind) {
      // The pending-bind effect owns the bootstrap pull for this session;
      // running our own bootstrap here would race it.
      setBootstrapDone(true);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await repairOrphanedUserIds(userId);
        if (await isBootstrapComplete()) {
          void queryClient.invalidateQueries();
          void runSync();
          if (!cancelled) setBootstrapDone(true);
          return;
        }
        await bootstrapSync(userId);
        void runSync();
        void queryClient.invalidateQueries();
        if (!cancelled) setBootstrapDone(true);
      } catch (e) {
        console.warn('Bootstrap failed:', e);
        if (!cancelled) setBootstrapDone(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appReady, isLoading, dbReady, isAuthenticated, userId, isGuest, workspaceId, markOrphanedData, hasPendingBind]);

  // After a guest links an account, bind runs automatically once verified
  // (sync routes require verified accounts). bindGuestData serializes
  // attempts and backs off on failure, so this effect cannot loop.
  const isVerifiedUser = Boolean(user?.email_verified_at || user?.is_email_verified);
  useEffect(() => {
    if (!isAuthenticated || isGuest || !hasPendingBind || !isVerifiedUser) return;
    void bindGuestData().then((result) => {
      void queryClient.invalidateQueries();
      if (result) {
        if (result.parked > 0) {
          useToastStore.getState().showToast({
            type: 'warning',
            title: 'Account linked',
            message: `${result.pushed} item(s) synced. ${result.parked} couldn't sync yet — see Settings → Sync.`,
          });
        } else if (result.pushed > 0) {
          useToastStore.getState().showToast({
            type: 'success',
            title: 'Account linked',
            message: 'Your offline data has been synced to your account.',
          });
        }
      }
    });
  }, [isAuthenticated, isGuest, hasPendingBind, isVerifiedUser, user?.id, bindGuestData, queryClient]);

  useEffect(() => {
    if (!appReady || isLoading || !dbReady) return;
    if (isAuthenticated && !bootstrapDone) return;

    const inAuthGroup = rootSegment === '(auth)';
    const isVerified = Boolean(user?.email_verified_at || user?.is_email_verified);

    if (isGuest) {
      // Offline mode: no login redirect, no verification gate.
      return;
    }

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && !isVerified) {
      if (segKey !== '(auth)/verify-email') {
        router.replace({
          pathname: '/(auth)/verify-email',
          params: { email: user?.email },
        });
      }
    } else if (isAuthenticated && isVerified && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isGuest, user?.email_verified_at, user?.is_email_verified, isLoading, appReady, dbReady, bootstrapDone, rootSegment, segKey, router]);

  const { colors, isDark } = useTheme();
  const showInitOverlay = !appReady || isLoading || !dbReady;
  const showBootstrapOverlay = !showInitOverlay && isAuthenticated && !bootstrapDone;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <OfflineBanner />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="modal" options={{ headerShown: false }} />
        <Stack.Screen name="reports" options={{ headerShown: false }} />
      </Stack>
      {showInitOverlay && (
        <View style={[StyleSheet.absoluteFill, styles.loadingContainer, { backgroundColor: colors.background }]}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      )}
      {showBootstrapOverlay && (
        <View style={StyleSheet.absoluteFill}>
          <BootstrapScreen />
        </View>
      )}
      <AppLockScreen />
      <ToastContainer />
      <ForceUpdateModal url={forceUpdateUrl} />
    </View>
  );
}

export default function RootLayout() {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (failureCount, error) => {
              const status = (error as ApiError | null)?.status;
              if (status && status >= 400 && status < 500 && status !== 408 && status !== 429) {
                return false;
              }
              return failureCount < 2;
            },
            staleTime: 1000 * 30,
          },
        },
      })
  );

  useEffect(() => {
    useThemeStore.getState().initializeTheme();
    useLanguageStore.getState().initializeLanguage();
    const unregisterResetter = registerSessionResetter(() => {
      queryClient.clear();
    });
    const unsubPersist = setupQueryCachePersister(queryClient);
    const unsubSync = startSyncEngine();
    const unsubNotify = onSyncComplete(() => {
      void queryClient.invalidateQueries();
    });
    return () => {
      unregisterResetter();
      unsubPersist();
      unsubSync();
      unsubNotify();
    };
  }, [queryClient]);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <RootNavigation />
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorTitle: {
    ...typography.heading.sm,
    fontSize: 15,
    marginBottom: 8,
  },
  errorMessage: {
    ...typography.body.md,
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 6,
  },
  retryButtonText: {
    ...typography.body.sm,
    fontSize: 13,
    fontWeight: '700',
  },
});
