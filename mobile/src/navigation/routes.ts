import type { Href } from 'expo-router';

export const Routes = {
  tabs: '/(tabs)',
  index: '/(tabs)',
  accounts: '/(tabs)/accounts',
  transactions: '/(tabs)/transactions',
  plan: '/(tabs)/plan',
  settings: '/(tabs)/settings',
  authLogin: '/(auth)/login',
  authRegister: '/(auth)/register',
  authForgotPassword: '/(auth)/forgot-password',
  authVerifyEmail: '/(auth)/verify-email',
  modalAddTransaction: '/modal/add-transaction',
  modalAccountForm: '/modal/account-form',
  modalAccountDetail: '/modal/account-detail',
  modalAccountTransfer: '/modal/account-transfer',
  modalReconcileAccount: '/modal/reconcile-account',
  modalReportsLauncher: '/modal/reports-launcher',
  modalBudgetDetail: '/modal/budget-detail',
  modalBudgetForm: '/modal/budget-form',
  modalDebtDetail: '/modal/debt-detail',
  modalDebtForm: '/modal/debt-form',
  modalGoalDetail: '/modal/goal-detail',
  modalGoalForm: '/modal/goal-form',
  modalHealthDiagnostics: '/modal/health-diagnostics',
  modalInsights: '/modal/insights',
  modalNotifications: '/modal/notifications',
  modalOnboarding: '/modal/onboarding',
  modalRecurringForm: '/modal/recurring-form',
  modalSecurityPin: '/modal/security-pin',
  modalSettlementHistory: '/modal/settlement-history',
  modalTransactionDetail: '/modal/transaction-detail',
  modalCameraCapture: '/modal/camera-capture',
  reportsFinancialPosition: '/reports/financial-position',
  reportsTaxValuation: '/reports/tax-valuation',
} as const satisfies Record<string, Href>;

/** Optional UUID validation guard for route params (M6 audit). */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function validateUuid(id?: string): boolean {
  if (!id) return false;
  return UUID_REGEX.test(id);
}

export type ModalRouteName = Extract<keyof typeof Routes, `modal${string}`>;

export function goAddTransaction() {
  return Routes.modalAddTransaction satisfies Href;
}
export function goAccountForm(id?: string) {
  if (id && !validateUuid(id)) throw new Error(`Invalid UUID for account-form: ${id}`);
  return { pathname: Routes.modalAccountForm, params: { id } } satisfies Href;
}
export function goDebtForm(id?: string) {
  if (id && !validateUuid(id)) throw new Error(`Invalid UUID for debt-form: ${id}`);
  return { pathname: Routes.modalDebtForm, params: { id } } satisfies Href;
}
export function goGoalForm(id?: string) {
  if (id && !validateUuid(id)) throw new Error(`Invalid UUID for goal-form: ${id}`);
  return { pathname: Routes.modalGoalForm, params: { id } } satisfies Href;
}
export function goTransactionDetail(id: string) {
  if (!validateUuid(id)) throw new Error(`Invalid UUID for transaction-detail: ${id}`);
  return { pathname: Routes.modalTransactionDetail, params: { id } } satisfies Href;
}
export function goRecurringForm(id?: string) {
  if (id && !validateUuid(id)) throw new Error(`Invalid UUID for recurring-form: ${id}`);
  return { pathname: Routes.modalRecurringForm, params: { id } } satisfies Href;
}
export function goSettlementHistory(id?: string) {
  if (id && !validateUuid(id)) throw new Error(`Invalid UUID for settlement-history: ${id}`);
  return { pathname: Routes.modalSettlementHistory, params: { id } } satisfies Href;
}

export function goPlanSegment(segment?: 'recurring' | 'budgets' | 'debts' | 'goals') {
  if (segment) {
    return { pathname: Routes.plan, params: { segment } } satisfies Href;
  }
  return Routes.plan satisfies Href;
}
