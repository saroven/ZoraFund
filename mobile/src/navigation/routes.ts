import type { Href } from 'expo-router';

export const Routes = {
  tabs: '/(tabs)',
  index: '/(tabs)/index',
  accounts: '/(tabs)/accounts',
  transactions: '/(tabs)/transactions',
  budgets: '/(tabs)/budgets',
  more: '/(tabs)/more',
  authLogin: '/(auth)/login',
  authRegister: '/(auth)/register',
  authForgotPassword: '/(auth)/forgot-password',
  authVerifyEmail: '/(auth)/verify-email',
  modalAddTransaction: '/modal/add-transaction',
  modalAccountForm: '/modal/account-form',
  modalAccountDetail: '/modal/account-detail',
  modalBudgetForm: '/modal/budget-form',
  modalDebtDetail: '/modal/debt-detail',
  modalDebtForm: '/modal/debt-form',
  modalGoalDetail: '/modal/goal-detail',
  modalGoalForm: '/modal/goal-form',
  modalHealthDiagnostics: '/modal/health-diagnostics',
  modalInsights: '/modal/insights',
  modalNotifications: '/modal/notifications',
  modalRecurringForm: '/modal/recurring-form',
  modalSecurityPin: '/modal/security-pin',
  modalSettlementHistory: '/modal/settlement-history',
  modalTransactionDetail: '/modal/transaction-detail',
  modalCameraCapture: '/modal/camera-capture',
} as const;

/** Optional UUID validation guard for route params (M6 audit). */
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function validateUuid(id?: string): boolean {
  if (!id) return false;
  return UUID_REGEX.test(id);
}

export type ModalRouteName = Extract<keyof typeof Routes, `modal${string}`>;

export function goAddTransaction(): Href<typeof Routes.modalAddTransaction> {
  return Routes.modalAddTransaction as Href<typeof Routes.modalAddTransaction>;
}
export function goAccountForm(id?: string): Href<typeof Routes.modalAccountForm> {
  return { pathname: Routes.modalAccountForm, params: { id } } as Href<typeof Routes.modalAccountForm>;
}
export function goDebtForm(id?: string): Href<typeof Routes.modalDebtForm> {
  return { pathname: Routes.modalDebtForm, params: { id } } as Href<typeof Routes.modalDebtForm>;
}
export function goGoalForm(id?: string): Href<typeof Routes.modalGoalForm> {
  return { pathname: Routes.modalGoalForm, params: { id } } as Href<typeof Routes.modalGoalForm>;
}
export function goTransactionDetail(id: string): Href<typeof Routes.modalTransactionDetail> {
  return { pathname: Routes.modalTransactionDetail, params: { id } } as Href<typeof Routes.modalTransactionDetail>;
}
export function goRecurringForm(id?: string): Href<typeof Routes.modalRecurringForm> {
  return { pathname: Routes.modalRecurringForm, params: { id } } as Href<typeof Routes.modalRecurringForm>;
}
export function goSettlementHistory(id?: string): Href<typeof Routes.modalSettlementHistory> {
  return { pathname: Routes.modalSettlementHistory, params: { id } } as Href<typeof Routes.modalSettlementHistory>;
}
