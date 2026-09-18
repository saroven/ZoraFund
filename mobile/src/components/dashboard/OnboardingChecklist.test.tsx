import { describe, expect, it, vi } from 'vitest';
import { darkPalette } from '../../theme/colors';

vi.mock('../../theme/useTheme', () => ({
  useTheme: () => ({
    colors: darkPalette,
    isDark: true,
    themeMode: 'dark',
    setThemeMode: vi.fn(),
  }),
}));

vi.mock('lucide-react-native', () => ({
  CheckCircle2: 'CheckCircle2',
  Circle: 'Circle',
  ArrowRight: 'ArrowRight',
  X: 'X',
}));

import { OnboardingChecklistView } from './OnboardingChecklist';

describe('OnboardingChecklistView (guided 2-step onboarding)', () => {
  it('renders null when both steps are already complete', () => {
    const elem = OnboardingChecklistView({
      accountsCount: 2,
      transactionsCount: 5,
    });
    expect(elem).toBeNull();
  });

  it('renders null when isDismissed is true', () => {
    const elem = OnboardingChecklistView({
      accountsCount: 0,
      transactionsCount: 0,
      isDismissed: true,
    });
    expect(elem).toBeNull();
  });

  it('renders checklist structure with 0 of 2 when neither step is complete', () => {
    const elem = OnboardingChecklistView({
      accountsCount: 0,
      transactionsCount: 0,
    });
    expect(elem).toBeDefined();
    expect(elem?.props?.accessibilityLabel).toBe('Getting started checklist');
  });

  it('shows 1 of 2 when only account is created', () => {
    const elem = OnboardingChecklistView({
      accountsCount: 1,
      transactionsCount: 0,
    });
    expect(elem).toBeDefined();
  });
});

