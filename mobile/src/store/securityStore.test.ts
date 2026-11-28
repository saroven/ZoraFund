import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const secureStorage = new Map<string, string>();

vi.mock('expo-secure-store', () => ({
  getItemAsync: (k: string) => Promise.resolve(secureStorage.get(k) ?? null),
  setItemAsync: (k: string, v: string) => {
    secureStorage.set(k, v);
    return Promise.resolve();
  },
  deleteItemAsync: (k: string) => {
    secureStorage.delete(k);
    return Promise.resolve();
  },
}));

vi.mock('expo-local-authentication', () => ({
  hasHardwareAsync: () => Promise.resolve(false),
  isEnrolledAsync: () => Promise.resolve(false),
  authenticateAsync: () => Promise.resolve({ success: false }),
}));

import { useSecurityStore, setForcedLogoutHandler } from './securityStore';

const PIN_ATTEMPTS_KEY = 'zorafund_pin_failed_attempts';
const PIN_LOCK_UNTIL_KEY = 'zorafund_pin_locked_until';
const CORRECT_PIN = '1234';
const WRONG_PIN = '0000';

let now = 1_700_000_000_000;

/**
 * Wipes in-memory state the way a cold launch would, then re-runs
 * initializeSecurity against the storage that survived — the exact path an
 * attacker force-quitting the app between guesses would take.
 */
async function simulateAppRestart(): Promise<void> {
  useSecurityStore.setState({
    isBiometricsEnabled: false,
    isBiometricsSupported: false,
    isAppLocked: false,
    isAuthenticating: false,
    hasPin: false,
    failedPinAttempts: 0,
    pinLockedUntil: null,
  });
  await useSecurityStore.getState().initializeSecurity();
}

describe('securityStore — PIN throttling & lockout', () => {
  beforeEach(async () => {
    now = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    secureStorage.clear();
    setForcedLogoutHandler(null);
    useSecurityStore.setState({
      isBiometricsEnabled: false,
      isBiometricsSupported: false,
      isAppLocked: false,
      isAuthenticating: false,
      hasPin: false,
      failedPinAttempts: 0,
      pinLockedUntil: null,
    });
    await useSecurityStore.getState().setUserPin(CORRECT_PIN);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    setForcedLogoutHandler(null);
  });

  it('accepts the correct PIN and unlocks', async () => {
    useSecurityStore.setState({ isAppLocked: true });
    const ok = await useSecurityStore.getState().verifyPin(CORRECT_PIN);
    expect(ok).toBe(true);
    expect(useSecurityStore.getState().isAppLocked).toBe(false);
  });

  it('persists the failed-attempt count across an app restart', async () => {
    await useSecurityStore.getState().verifyPin(WRONG_PIN);
    expect(useSecurityStore.getState().failedPinAttempts).toBe(1);
    expect(secureStorage.get(PIN_ATTEMPTS_KEY)).toBe('1');

    await simulateAppRestart();

    // Regression guard: this used to reset to 0 on every launch, so killing
    // the app between guesses removed all throttling from a 4-digit PIN.
    expect(useSecurityStore.getState().failedPinAttempts).toBe(1);
  });

  it('restores an active lockout across a restart and rejects even the correct PIN', async () => {
    await useSecurityStore.getState().verifyPin(WRONG_PIN);
    await simulateAppRestart();

    expect(useSecurityStore.getState().pinLockedUntil).toBeGreaterThan(now);
    await expect(useSecurityStore.getState().verifyPin(CORRECT_PIN)).resolves.toBe(false);
  });

  it('resumes the backoff escalation after a restart instead of starting over', async () => {
    await useSecurityStore.getState().verifyPin(WRONG_PIN);
    const firstLockout = useSecurityStore.getState().pinLockedUntil!;
    expect(firstLockout - now).toBe(30_000);

    await simulateAppRestart();
    now += 31_000; // first lockout elapses

    await useSecurityStore.getState().verifyPin(WRONG_PIN);
    expect(useSecurityStore.getState().failedPinAttempts).toBe(2);
    expect(useSecurityStore.getState().pinLockedUntil! - now).toBe(60_000);
  });

  it('keeps the attempt count but drops an elapsed deadline on restart', async () => {
    await useSecurityStore.getState().verifyPin(WRONG_PIN);
    now += 31_000;
    await simulateAppRestart();

    expect(useSecurityStore.getState().failedPinAttempts).toBe(1);
    expect(useSecurityStore.getState().pinLockedUntil).toBeNull();
  });

  it('ends the session via the forced-logout handler once attempts are exhausted', async () => {
    const forcedLogout = vi.fn();
    setForcedLogoutHandler(forcedLogout);
    useSecurityStore.setState({ isAppLocked: true, failedPinAttempts: 9 });

    const ok = await useSecurityStore.getState().verifyPin(WRONG_PIN);

    expect(ok).toBe(false);
    expect(forcedLogout).toHaveBeenCalledTimes(1);
    // The store must never unlock or drop the PIN itself — that is what made
    // brute-forcing the PIN grant full access with a still-valid token.
    expect(useSecurityStore.getState().isAppLocked).toBe(true);
    expect(useSecurityStore.getState().hasPin).toBe(true);
  });

  it('fails closed when no forced-logout handler is registered', async () => {
    setForcedLogoutHandler(null);
    useSecurityStore.setState({ isAppLocked: true, failedPinAttempts: 9 });

    await useSecurityStore.getState().verifyPin(WRONG_PIN);

    expect(useSecurityStore.getState().isAppLocked).toBe(true);
    expect(useSecurityStore.getState().hasPin).toBe(true);
    expect(useSecurityStore.getState().pinLockedUntil).toBe(now + 5 * 60 * 1000);
  });

  it('clears persisted throttle state once the correct PIN is entered', async () => {
    await useSecurityStore.getState().verifyPin(WRONG_PIN);
    now += 31_000;

    await expect(useSecurityStore.getState().verifyPin(CORRECT_PIN)).resolves.toBe(true);

    expect(secureStorage.has(PIN_ATTEMPTS_KEY)).toBe(false);
    expect(secureStorage.has(PIN_LOCK_UNTIL_KEY)).toBe(false);
    expect(useSecurityStore.getState().failedPinAttempts).toBe(0);
  });

  it('clears persisted throttle state on resetSecurity so the next account starts clean', async () => {
    await useSecurityStore.getState().verifyPin(WRONG_PIN);

    await useSecurityStore.getState().resetSecurity();

    expect(secureStorage.has(PIN_ATTEMPTS_KEY)).toBe(false);
    expect(secureStorage.has(PIN_LOCK_UNTIL_KEY)).toBe(false);
  });

  it('rejects every guess for a wrong PIN of the correct length', async () => {
    await expect(useSecurityStore.getState().verifyPin('4321')).resolves.toBe(false);
  });
});

describe('securityStore — PIN hash format', () => {
  const PIN_KEY = 'zorafund_user_pin';

  beforeEach(() => {
    secureStorage.clear();
    setForcedLogoutHandler(null);
    useSecurityStore.setState({
      isBiometricsEnabled: false,
      isBiometricsSupported: false,
      isAppLocked: false,
      isAuthenticating: false,
      hasPin: false,
      failedPinAttempts: 0,
      pinLockedUntil: null,
    });
  });

  afterEach(() => {
    setForcedLogoutHandler(null);
  });

  it('stores the PIN as a salted v2 PBKDF2 hash, never the raw digits', async () => {
    await useSecurityStore.getState().setUserPin(CORRECT_PIN);

    const stored = secureStorage.get(PIN_KEY);
    expect(stored).toBeDefined();
    expect(stored).toMatch(/^v2\$[^$]+\$[0-9a-f]{64}$/);
    expect(stored).not.toContain(CORRECT_PIN);
  });

  it('clears a credential left over from an older hash format instead of leaving it unverifiable', async () => {
    // Simulates a PIN set before the hashing algorithm changed: same storage
    // key, a shape hashPin() no longer produces. Left in place, the user's
    // correct PIN would never match again and would silently burn through
    // their failed-attempt budget.
    secureStorage.set(PIN_KEY, 'v1$somesalt$0123456789abcdef');

    await useSecurityStore.getState().initializeSecurity();

    expect(useSecurityStore.getState().hasPin).toBe(false);
    expect(secureStorage.has(PIN_KEY)).toBe(false);
  });

  it('leaves a current-format credential untouched on init', async () => {
    await useSecurityStore.getState().setUserPin(CORRECT_PIN);
    const stored = secureStorage.get(PIN_KEY);

    await useSecurityStore.getState().initializeSecurity();

    expect(secureStorage.get(PIN_KEY)).toBe(stored);
    expect(useSecurityStore.getState().hasPin).toBe(true);
    await expect(useSecurityStore.getState().verifyPin(CORRECT_PIN)).resolves.toBe(true);
  });
});

describe('securityStore — background lock grace period', () => {
  beforeEach(() => {
    now = 1_700_000_000_000;
    vi.spyOn(Date, 'now').mockImplementation(() => now);
    secureStorage.clear();
    useSecurityStore.setState({
      isBiometricsEnabled: false,
      isBiometricsSupported: false,
      isAppLocked: false,
      hasPin: true,
      lastBackgroundAt: null,
    });
  });

  it('does not lock when returning within the 60s grace period', () => {
    useSecurityStore.getState().markBackgrounded();
    now += 15_000;
    useSecurityStore.getState().lockIfGraceExpired(60_000);

    expect(useSecurityStore.getState().isAppLocked).toBe(false);
    expect(useSecurityStore.getState().lastBackgroundAt).toBeNull();
  });

  it('locks when returning after the 60s grace period expires', () => {
    useSecurityStore.getState().markBackgrounded();
    now += 61_000;
    useSecurityStore.getState().lockIfGraceExpired(60_000);

    expect(useSecurityStore.getState().isAppLocked).toBe(true);
    expect(useSecurityStore.getState().lastBackgroundAt).toBeNull();
  });
});
