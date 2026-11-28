import AsyncStorage from '@react-native-async-storage/async-storage';

const TOUR_KEY_PREFIX = 'zorafund_tour_seen_';

function tourKeyFor(userId?: string | null): string {
  return `${TOUR_KEY_PREFIX}${userId || 'guest'}`;
}

/**
 * Returns true if the given user has already completed or skipped the app tour.
 */
export async function hasSeenOnboardingTour(userId?: string | null): Promise<boolean> {
  try {
    const value = await AsyncStorage.getItem(tourKeyFor(userId));
    return value === '1';
  } catch {
    return false;
  }
}

/**
 * Marks the app tour as seen for the given user so it does not auto-open again.
 */
export async function markOnboardingTourSeen(userId?: string | null): Promise<void> {
  try {
    await AsyncStorage.setItem(tourKeyFor(userId), '1');
  } catch {
    // Non-fatal: storage failures should never block navigation.
  }
}
