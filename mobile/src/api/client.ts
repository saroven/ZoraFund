import { Platform } from 'react-native';
import { appendReceiptToFormData } from '../utils/receiptPicker';
import { generateUuid } from '../utils/uuid';
import type { components } from './schema';

/**
 * Auth integration without an import cycle.
 * client.ts must not import the auth store (authStore imports the api
 * client) — the store registers its accessors here at module load instead.
 */
type TokenProvider = () => string | null;
type UnauthorizedHandler = () => void;

export interface ApiError extends Error {
  status?: number;
  errors?: Record<string, string[]> | null;
  retryAfterMs?: number;
}

let tokenProvider: TokenProvider = () => null;
let unauthorizedHandler: UnauthorizedHandler = () => {};
let lastUnauthorizedAt = 0;
const UNAUTHORIZED_DEDUPE_MS = 10 * 1000;

function retryAfterMs(response: Response): number | undefined {
  const raw = response.headers?.get?.('Retry-After');
  if (!raw) return undefined;
  const seconds = Number(raw);
  if (Number.isFinite(seconds)) return Math.max(0, seconds * 1000);
  const dateMs = Date.parse(raw);
  if (Number.isFinite(dateMs)) return Math.max(0, dateMs - Date.now());
  return undefined;
}

export function setAuthTokenProvider(fn: TokenProvider): void {
  tokenProvider = fn;
}

export function setUnauthorizedHandler(fn: UnauthorizedHandler): void {
  unauthorizedHandler = fn;
}

export type Schemas = components['schemas'];
/**
 * Backend fields served by the API but missing from the generated OpenAPI
 * schema. Documented here (instead of `as any` at call sites) until the
 * schema regenerates.
 */
export type Account = Schemas['AccountResource'] & {
  institution_name?: string | null;
};
export type Transaction = Omit<Schemas['TransactionResource'], 'type' | 'account'> & {
  // The API serves display/superset values (e.g. `income`, FK ids) beyond
  // the generated schema. Documented here instead of `as any` at call sites.
  type?: string;
  currency?: string | null;
  account_id?: string | null;
  to_account_id?: string | null;
  category_id?: string | null;
  lending_id?: string | null;
  account?: { id?: string; name?: string; type?: string; currency?: string | null } | null;
  to_account?: { id?: string; name?: string; type?: string } | null;
};
export type Category = Schemas['CategoryResource'];
export type Budget = Schemas['BudgetResource'];
export type Debt = Schemas['DebtResource'] & {
  lender_name?: string | null;
  contact_id?: string | null;
  balance?: number | null;
  currency?: string | null;
  linked_account_id?: string | null;
  account_id?: string | null;
  account?: { id?: string; name?: string; currency?: string | null } | null;
};

export type Contact = {
  id: string;
  user_id: string;
  name: string;
  phone?: string | null;
  email?: string | null;
  relationship?: string | null;
  notes?: string | null;
  they_owe_you?: number;
  you_owe_them?: number;
  net_balance?: number;
};

export type Lending = {
  id: string;
  user_id: string;
  contact_id?: string | null;
  linked_account_id?: string | null;
  borrower_name: string;
  borrower_contact?: string | null;
  purpose?: string | null;
  principal_amount: number;
  outstanding_balance: number;
  recovered_amount?: number;
  recovery_percentage?: number;
  lent_on: string;
  due_date?: string | null;
  last_repaid_at?: string | null;
  last_disbursed_at?: string | null;
  status: 'active' | 'settled' | 'written_off' | string;
  include_in_net_worth?: boolean | number;
  is_overdue?: boolean;
  days_until_due?: number | null;
  color?: string | null;
  notes?: string | null;
  transactions?: Array<{
    id: string;
    type: string;
    action?: string;
    amount: number;
    transaction_date: string;
    account_name?: string | null;
    description?: string | null;
  }>;
};
export type Goal = Schemas['GoalResource'] & {
  description?: string | null;
  currency?: string | null;
  account?: { id?: string; name?: string; currency?: string | null } | null;
};
export type Recurring = Schemas['RecurringResource'] & {
  name?: string;
  type?: string;
  currency?: string | null;
  status?: string;
  is_overdue?: boolean;
  is_due_soon?: boolean;
  days_until_due?: number;
  description?: string | null;
  end_date?: string | null;
  reminder_days?: number;
  auto_record?: boolean;
  // Per-bill delivery override (subset of database/mail/fcm/push).
  // Present once the backend schema regenerates; kept here until then.
  channels?: string[] | null;
  to_account_id?: string | null;
  to_account?: { id?: string; name?: string } | null;
  account_id?: string | null;
  category_id?: string | null;
  billing_day?: number | null;
  total_cycles?: number | null;
  account?: { id?: string; name?: string; type?: string; currency?: string | null } | null;
  cycles_completed?: number;
};
export type DashboardData = Schemas['DashboardResponse']['data'] & {
  upcoming_recurring?: Recurring[];
  upcoming_debts?: Debt[];
  // Canonical category breakdown rows come straight from the backend
  // (TransactionService::getCategoryBreakdown). Single source of truth:
  // derived from the OpenAPI schema, never redefined by hand.
  category_breakdown?: CategoryBreakdownItem[];
  monthly_trend?: Array<{
    month: string;
    income: number;
    expense: number;
    net: number;
  }>;
};
/**
 * Single source of truth for a category breakdown row.
 * Matches the backend contract: { category_id, category_name, category_color, total }.
 */
export type CategoryBreakdownItem = NonNullable<
  NonNullable<Schemas['DashboardResponse']['data']>['category_breakdown']
>[number];
/**
 * Single source of truth for the monthly budget overview.
 * Matches GET /api/v1/budgets (BudgetOverviewResponse.data).
 */
export type BudgetOverview = NonNullable<Schemas['BudgetOverviewResponse']['data']>;
export type BudgetCategoryItem = NonNullable<BudgetOverview['categories']>[number];

export interface BudgetDetailPacing {
  days_in_month: number;
  current_day: number;
  days_remaining: number;
  safe_daily_spend: number;
  current_daily_spend: number;
  projected_spend: number;
  is_over_budget: boolean;
  over_amount: number;
}

export interface BudgetHistoryItem {
  month: string;
  month_label: string;
  budget_amount: number | null;
  spent_amount: number;
  percentage: number | null;
}

export interface BudgetDetailData {
  id: string | null;
  category_id: string;
  category: {
    id: string;
    name: string;
    color: string | null;
    type: string;
  };
  month: string;
  month_label: string;
  budget_amount: number;
  spent_amount: number;
  remaining: number;
  percentage: number;
  status: 'good' | 'warning' | 'exceeded' | 'unbudgeted';
  notes: string | null;
  pacing: BudgetDetailPacing;
  history: BudgetHistoryItem[];
  recent_transactions: Transaction[];
}

export type BudgetDetailResponse = Schemas['BaseApiResponse'] & {
  data?: BudgetDetailData;
};
/**
 * Single source of truth for the recurring index payload.
 * Matches GET /api/v1/recurring ({ recurring, upcoming, summary }).
 */
export interface RecurringIndexData {
  recurring: Recurring[];
  upcoming: Recurring[];
  summary: Record<string, number> | null;
}

export interface RecurringAuditSubscription {
  id: string;
  name: string;
  amount: number;
  frequency: string;
  monthly_amount: number;
  yearly_amount: number;
  next_due_date: string | null;
  last_paid_date: string | null;
  settlements_90d: number;
  paid_90d: number;
  account_name: string | null;
  category_name: string | null;
  stale: boolean;
  top_spend: boolean;
}

export interface RecurringAuditData {
  subscription_count: number;
  monthly_burn: number;
  annual_burn: number;
  paid_last_90d: number;
  stale_count: number;
  subscriptions: RecurringAuditSubscription[];
}
/**
 * Backend accepts either a 'YYYY-MM' month string (documented schema) or a
 * numeric month+year pair (normalized in StoreBudgetRequest). Both are valid.
 */
export type SetBudgetPayload =
  | Schemas['SetBudgetRequest']
  | {
      category_id: string;
      amount: number;
      month: number;
      year: number;
      notes?: string;
    };
export type SyncDelta = Schemas['SyncDeltaResponse']['data'];
export type AppConfig = Schemas['AppConfigResponse']['data'];

export interface SettlementTransaction {
  id: string;
  type: 'credit' | 'debit' | 'transfer';
  amount: number | string;
  description: string | null;
  transaction_date: string;
  reference: string | null;
  account?: { id: string; name: string; type: string } | null;
  to_account?: { id: string; name: string; type: string } | null;
  category?: { id: string; name: string; color: string | null } | null;
}

export interface SettlementSchedule {
  id: string;
  name: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number | string;
  frequency: string;
  cycles_completed: number;
  total_cycles: number | null;
  last_paid_date: string | null;
  next_due_date: string | null;
  status: string;
  // Served by the API on schedule payloads; absent from the generated schema.
  account_id?: string | null;
  to_account_id?: string | null;
  account?: { id?: string; name?: string } | null;
  to_account?: { id?: string; name?: string } | null;
}

export interface SettlementHistoryData {
  schedule: SettlementSchedule;
  transactions: SettlementTransaction[];
}

export type SettlementHistoryResponse = Schemas['BaseApiResponse'] & { data?: SettlementHistoryData };

export interface HealthDiagnosticItem {
  key: string;
  label: string;
  value: string;
  score: number;
  recommendation: string;
}

export interface HealthDiagnosticsResponse {
  has_data: boolean;
  composite?: number;
  grade?: string;
  delta?: { points: number; direction: 'up' | 'down' | 'same' };
  history?: Array<{ date: string; composite: number }>;
  diagnostics: HealthDiagnosticItem[];
}

export interface InAppNotification {
  id: string;
  type: string;
  data: Record<string, string | number | boolean | null>;
  read_at: string | null;
  created_at: string;
}

export interface NotificationsResponse {
  success: boolean;
  data: {
    notifications: InAppNotification[];
    unread_count: number;
    pagination: {
      current_page: number;
      per_page: number;
      total: number;
      has_more: boolean;
    };
  };
}

export interface NotificationRule {
  id?: string;
  user_id?: string;
  type: string;
  enabled: boolean;
  days_before?: number[];
  channels?: string[];
  digest?: string;
}

export interface NotificationRulesResponse {
  success?: boolean;
  data?: {
    rules: NotificationRule[];
  };
}

export interface RegisterDevicePayload {
  device_id: string;
  device_name?: string;
  platform: 'android' | 'ios';
  fcm_token?: string;
  app_version?: string;
}

export interface FinancialInsight {
  id: string;
  title: string;
  description: string;
  message?: string;
  type: 'savings' | 'spending' | 'debt' | 'budget' | 'goal' | 'investment' | 'general';
  severity: 'critical' | 'warning' | 'info';
  is_read: boolean;
  data?: Record<string, string | number | boolean | null>;
  created_at: string;
  updated_at?: string;
}

export interface InsightsResponse {
  success: boolean;
  data: {
    insights: FinancialInsight[];
    summary: {
      total: number;
      unread: number;
      critical: number;
      warning: number;
      info: number;
    };
  };
}

/**
 * Resolves local backend URL based on execution environment:
 * - Android Emulator: 10.0.2.2 points to host machine
 * - iOS Simulator / Web: localhost
 * - Production: EXPO_PUBLIC_API_URL
 */
import { getApiBaseUrl } from '../config/env';

/** Query-string params accepted by list endpoints. */
export type QueryParams = Record<string, string | number | boolean | string[]>;

function toQueryString(params: QueryParams): string {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (Array.isArray(value)) {
      value.forEach((v) => sp.append(`${key}[]`, String(v)));
    } else {
      sp.append(key, String(value));
    }
  }
  return sp.toString();
}

export class ZoraFundApiClient {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl || getApiBaseUrl()).replace(/\/+$/, '');
  }

  setBaseUrl(url: string) {
    this.baseUrl = url.replace(/\/+$/, '');
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  /**
   * Core typed request method with Sanctum Bearer token and UUID Idempotency-Key injection
   */
  async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requireIdempotency = false
  ): Promise<T> {
    const token = tokenProvider();

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Platform': Platform.OS,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    if (options.body instanceof FormData) {
      delete headers['Content-Type'];
    }

    if (requireIdempotency && !headers['Idempotency-Key']) {
      headers['Idempotency-Key'] = this.generateUuid();
    }

    let response: Response;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    const externalSignal = options.signal;
    const forwardAbort = () => controller.abort();
    try {
      if (externalSignal?.aborted) {
        controller.abort();
      } else {
        externalSignal?.addEventListener?.('abort', forwardAbort);
      }

      response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers,
        signal: controller.signal,
      });
    } catch (networkError: unknown) {
      const name = (networkError as { name?: string })?.name;
      const message = (networkError as { message?: string })?.message;
      if (name === 'AbortError') {
        throw new Error('Network request timed out. Please check your internet connection.');
      }
      throw new Error(`Network request failed: ${message || 'Check your internet connection.'}`);
    } finally {
      clearTimeout(timeoutId);
      externalSignal?.removeEventListener?.('abort', forwardAbort);
    }

    if (response.status === 401) {
      const isPublicAuthEndpoint =
        endpoint.startsWith('/api/v1/auth/login') ||
        endpoint.startsWith('/api/v1/auth/register') ||
        endpoint.startsWith('/api/v1/auth/google') ||
        endpoint.startsWith('/api/v1/auth/forgot-password') ||
        endpoint.startsWith('/api/v1/auth/reset-password');

      const now = Date.now();
      if (token && !isPublicAuthEndpoint && now - lastUnauthorizedAt > UNAUTHORIZED_DEDUPE_MS) {
        lastUnauthorizedAt = now;
        try {
          void fetch(`${this.baseUrl}/api/v1/auth/logout`, {
            method: 'POST',
            headers: {
              Accept: 'application/json',
              Authorization: `Bearer ${token}`,
            },
          }).catch(() => undefined);
        } catch {
          // Best-effort revocation; the token is already being rejected.
        }
        unauthorizedHandler();
      }
      throw new Error('Your session has expired. Please log in again.');
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message = data?.message || `Request failed with status ${response.status}`;
      const err = new Error(message) as ApiError;
      err.status = response.status;
      err.errors = data?.errors || null;
      if (response.status === 429) {
        const waitMs = retryAfterMs(response);
        if (waitMs !== undefined) err.retryAfterMs = waitMs;
      }
      throw err;
    }

    return data as T;
  }

  // ============================================================================
  // App & Authentication Endpoints
  // ============================================================================

  getAppConfig() {
    return this.request<Schemas['AppConfigResponse']>('/api/v1/app/config');
  }

  login(payload: Schemas['LoginRequest']) {
    return this.request<Schemas['AuthTokenResponse']>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  googleLogin(payload: {
    id_token: string;
    device_name?: string;
    currency?: string;
    timezone?: string;
    locale?: string;
  }) {
    return this.request<Schemas['AuthTokenResponse']>('/api/v1/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  register(payload: Schemas['RegisterRequest']) {
    return this.request<Schemas['AuthTokenResponse']>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  verifyEmail(code: string) {
    return this.request<Schemas['UserProfileResponse']>('/api/v1/auth/email/verify', {
      method: 'POST',
      body: JSON.stringify({ code }),
    });
  }

  resendVerificationEmail() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/email/resend', {
      method: 'POST',
    });
  }

  forgotPassword(payload: Schemas['ForgotPasswordRequest']) {
    return this.request<Schemas['ForgotPasswordResponse']>('/api/v1/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  resetPassword(payload: Schemas['ResetPasswordRequest']) {
    return this.request<Schemas['AuthTokenResponse']>('/api/v1/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getProfile() {
    return this.request<Schemas['UserProfileResponse']>('/api/v1/auth/me');
  }

  updateProfile(payload: Schemas['UpdateProfileRequest']) {
    return this.request<Schemas['UserProfileResponse']>('/api/v1/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  // Auth: deletes the user account (requires password or DELETE confirmation for passwordless users)
  deleteAccount(credential: string | { password?: string; confirmation?: string }) {
    const body = typeof credential === 'string' ? { password: credential } : credential;
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/me', {
      method: 'DELETE',
      body: JSON.stringify(body),
    });
  }

  logout() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/logout', {
      method: 'POST',
    });
  }

  refreshToken(deviceName?: string) {
    return this.request<{ data?: { token?: string; user?: Schemas['UserResource'] } }>('/api/v1/auth/refresh', {
      method: 'POST',
      body: JSON.stringify(deviceName ? { device_name: deviceName } : {}),
    });
  }

  logoutAll() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/logout-all', {
      method: 'POST',
    });
  }

  registerDevice(payload: Schemas['RegisterDeviceRequest']) {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/devices', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  // ============================================================================
  // Dashboard & Analytics
  // ============================================================================

  getDashboard() {
    return this.request<Schemas['DashboardResponse']>('/api/v1/dashboard');
  }

  getHealthScore() {
    return this.request<Schemas['HealthScoreResponse']>('/api/v1/health-score');
  }

  getHealthDiagnostics() {
    return this.request<HealthDiagnosticsResponse>('/api/v1/health-score/diagnostics');
  }

  // ============================================================================
  // Accounts
  // ============================================================================

  getAccounts() {
    return this.request<Schemas['AccountListResponse']>('/api/v1/accounts');
  }

  getAccount(accountId: string) {
    return this.request<Schemas['AccountSingleResponse']>(`/api/v1/accounts/${accountId}`);
  }

  createAccount(payload: Schemas['StoreAccountRequest']) {
    return this.request<Schemas['AccountSingleResponse']>(
      '/api/v1/accounts',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    );
  }

  updateAccount(accountId: string, payload: Schemas['UpdateAccountRequest']) {
    return this.request<Schemas['AccountSingleResponse']>(`/api/v1/accounts/${accountId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  // Financial entity: deletes an account (not the auth user)
  deleteAccountEntity(accountId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/accounts/${accountId}`, {
      method: 'DELETE',
    });
  }

  restoreAccount(accountId: string) {
    return this.request<Schemas['AccountSingleResponse']>(`/api/v1/accounts/${accountId}/restore`, {
      method: 'POST',
    });
  }

  reconcileAccount(accountId: string, payload: { actual_balance: number; reason?: string; reconciliation_date?: string }) {
    return this.request<Schemas['BaseApiResponse']>(
      `/api/v1/accounts/${accountId}/reconcile`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true
    );
  }

  getTrashedAccounts() {
    return this.request<Schemas['AccountListResponse']>('/api/v1/accounts/trashed');
  }

  // ============================================================================
  // Transactions & Categories
  // ============================================================================

  getTransactions(params?: QueryParams) {
    const query = params ? `?${toQueryString(params)}` : '';
    return this.request<Schemas['TransactionPaginatedResponse']>(`/api/v1/transactions${query}`);
  }

  getTransaction(transactionId: string) {
    return this.request<{ data?: Transaction }>(`/api/v1/transactions/${transactionId}`);
  }

  getTransactionSummary(params?: QueryParams) {
    const query = params ? `?${toQueryString(params)}` : '';
    return this.request<Schemas['TransactionSummaryResponse']>(`/api/v1/transactions/summary${query}`);
  }

  getTransactionTags() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/transactions/tags');
  }

  createTransaction(payload: Schemas['StoreTransactionRequest'] | FormData, idempotencyKey?: string) {
    const isFormData = payload instanceof FormData;
    return this.request<Schemas['TransactionSingleResponse']>(
      '/api/v1/transactions',
      {
        method: 'POST',
        body: isFormData ? payload : JSON.stringify(payload),
        headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      },
      true // Idempotency-Key enabled
    );
  }

  updateTransaction(transactionId: string, payload: Schemas['UpdateTransactionRequest'] | FormData) {
    const isFormData = payload instanceof FormData;
    return this.request<Schemas['TransactionSingleResponse']>(`/api/v1/transactions/${transactionId}`, {
      method: isFormData ? 'POST' : 'PUT',
      headers: isFormData ? { 'X-HTTP-Method-Override': 'PUT' } : undefined,
      body: isFormData ? payload : JSON.stringify(payload),
    });
  }

  deleteTransaction(transactionId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/transactions/${transactionId}`, {
      method: 'DELETE',
    });
  }

  async uploadReceipt(transactionId: string, fileUri: string, filename = 'receipt.jpg', mimeType = 'image/jpeg') {
    const formData = new FormData();
    await appendReceiptToFormData(formData, { uri: fileUri, filename, mimeType }, 'receipt');

    return this.request<Schemas['TransactionSingleResponse']>(
      `/api/v1/transactions/${transactionId}/receipt`,
      {
        method: 'POST',
        body: formData,
      }
    );
  }

  async uploadAvatar(fileUri: string, filename = 'avatar.jpg', mimeType = 'image/jpeg') {
    const formData = new FormData();
    await appendReceiptToFormData(formData, { uri: fileUri, filename, mimeType }, 'avatar');

    return this.request<Schemas['UserProfileResponse']>(
      '/api/v1/auth/avatar',
      {
        method: 'POST',
        body: formData,
      }
    );
  }

  removeAvatar() {
    return this.request<Schemas['UserProfileResponse']>(
      '/api/v1/auth/avatar',
      {
        method: 'DELETE',
      }
    );
  }

  deleteReceipt(transactionId: string) {
    return this.request<Schemas['TransactionSingleResponse']>(
      `/api/v1/transactions/${transactionId}/receipt`,
      {
        method: 'DELETE',
      }
    );
  }

  getCategories() {
    return this.request<Schemas['CategoryListResponse']>('/api/v1/categories');
  }

  createCategory(payload: { name: string; type: string; color?: string; icon?: string }) {
    return this.request<Schemas['CategorySingleResponse']>('/api/v1/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  deleteCategory(categoryId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/categories/${categoryId}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Budgets
  // ============================================================================

  getBudgets(month?: number, year?: number) {
    const params = new URLSearchParams();
    if (month) params.append('month', month.toString());
    if (year) params.append('year', year.toString());
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<Schemas['BudgetOverviewResponse']>(`/api/v1/budgets${query}`);
  }

  setBudget(payload: SetBudgetPayload) {
    return this.request<Schemas['BudgetSingleResponse']>('/api/v1/budgets', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  deleteBudget(budgetId: string | number) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/budgets/${budgetId}`, {
      method: 'DELETE',
    });
  }

  getBudgetDetail(idOrCategoryId: string, month?: string) {
    const query = month ? `?month=${encodeURIComponent(month)}` : '';
    return this.request<BudgetDetailResponse>(`/api/v1/budgets/${idOrCategoryId}${query}`);
  }

  // ============================================================================
  // Goals
  // ============================================================================

  getGoals() {
    return this.request<Schemas['GoalListResponse']>('/api/v1/goals');
  }

  getGoal(goalId: string) {
    return this.request<Schemas['GoalSingleResponse']>(`/api/v1/goals/${goalId}`);
  }

  createGoal(payload: Schemas['StoreGoalRequest']) {
    return this.request<Schemas['GoalSingleResponse']>(
      '/api/v1/goals',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  updateGoal(goalId: string, payload: Schemas['UpdateGoalRequest']) {
    return this.request<Schemas['GoalSingleResponse']>(`/api/v1/goals/${goalId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deleteGoal(goalId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/goals/${goalId}`, {
      method: 'DELETE',
    });
  }

  depositGoal(goalId: string, payload: { amount: number; account_id: string }) {
    return this.request<Schemas['GoalSingleResponse']>(
      `/api/v1/goals/${goalId}/deposit`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  withdrawGoal(goalId: string, payload: { amount: number; account_id?: string }) {
    return this.request<Schemas['GoalSingleResponse']>(
      `/api/v1/goals/${goalId}/withdraw`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  // ============================================================================
  // Debts
  // ============================================================================

  getDebts() {
    return this.request<Schemas['DebtListResponse']>('/api/v1/debts');
  }

  getDebt(debtId: string) {
    return this.request<Schemas['DebtSingleResponse']>(`/api/v1/debts/${debtId}`);
  }

  createDebt(payload: Schemas['StoreDebtRequest']) {
    return this.request<Schemas['DebtSingleResponse']>(
      '/api/v1/debts',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  updateDebt(debtId: string, payload: Schemas['UpdateDebtRequest']) {
    return this.request<Schemas['DebtSingleResponse']>(`/api/v1/debts/${debtId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deleteDebt(debtId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/debts/${debtId}`, {
      method: 'DELETE',
    });
  }

  recordDebtPayment(debtId: string, payload: { amount: number; account_id: string }) {
    return this.request<Schemas['DebtSingleResponse']>(
      `/api/v1/debts/${debtId}/payments`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  getDebtSimulation(extra = 0) {
    const query = extra > 0 ? `?extra=${encodeURIComponent(extra)}` : '';
    return this.request<{
      success: boolean;
      data: {
        snowball: Schemas['DebtSimulationResponse']['data'];
        avalanche: Schemas['DebtSimulationResponse']['data'];
      };
    }>(`/api/v1/debts/simulation${query}`);
  }

  // ============================================================================
  // Lendings (Loans Given)
  // ============================================================================

  getLendings() {
    return this.request<{ success: boolean; data: { lendings: Lending[]; summary: Record<string, number> } }>('/api/v1/lendings');
  }

  getLending(lendingId: string) {
    return this.request<{ success: boolean; data: Lending }>(`/api/v1/lendings/${lendingId}`);
  }

  createLending(payload: Record<string, unknown>) {
    return this.request<{ success: boolean; data: Lending }>(
      '/api/v1/lendings',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  updateLending(lendingId: string, payload: Record<string, unknown>) {
    return this.request<{ success: boolean; data: Lending }>(`/api/v1/lendings/${lendingId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  topUpLending(lendingId: string, payload: { amount: number; account_id?: string | null; date?: string; notes?: string }) {
    return this.request<{ success: boolean; data: Lending }>(
      `/api/v1/lendings/${lendingId}/top-up`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  recordRepayment(lendingId: string, payload: { amount: number; account_id?: string | null; date?: string }) {
    return this.request<{ success: boolean; data: { lending: Lending; amount_received: number } }>(
      `/api/v1/lendings/${lendingId}/repayments`,
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  writeOffLending(lendingId: string, payload: { reason?: string }) {
    return this.request<{ success: boolean; data: Lending }>(
      `/api/v1/lendings/${lendingId}/write-off`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
  }

  deleteLending(lendingId: string) {
    return this.request<{ success: boolean }>(`/api/v1/lendings/${lendingId}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Contacts (People & Lenders)
  // ============================================================================

  getContacts() {
    return this.request<{ success: boolean; data: { contacts: Contact[]; summary: Record<string, number> } }>('/api/v1/contacts');
  }

  createContact(payload: Record<string, unknown>) {
    return this.request<{ success: boolean; data: Contact }>(
      '/api/v1/contacts',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  updateContact(contactId: string, payload: Record<string, unknown>) {
    return this.request<{ success: boolean; data: Contact }>(`/api/v1/contacts/${contactId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deleteContact(contactId: string) {
    return this.request<{ success: boolean }>(`/api/v1/contacts/${contactId}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Recurring Transactions
  // ============================================================================

  getRecurring() {
    return this.request<Schemas['BaseApiResponse'] & { data?: RecurringIndexData }>(
      '/api/v1/recurring'
    );
  }

  getRecurringAudit() {
    return this.request<Schemas['BaseApiResponse'] & { data?: RecurringAuditData }>(
      '/api/v1/recurring/audit'
    );
  }

  pauseStaleRecurring() {
    return this.request<Schemas['BaseApiResponse'] & { data?: { paused_count: number } }>(
      '/api/v1/recurring/audit/pause-stale',
      { method: 'POST' },
      true
    );
  }

  getRecurringItem(recurringId: string) {
    return this.request<Schemas['RecurringSingleResponse']>(`/api/v1/recurring/${recurringId}`);
  }

  createRecurring(payload: Schemas['StoreRecurringRequest']) {
    return this.request<Schemas['RecurringSingleResponse']>(
      '/api/v1/recurring',
      { method: 'POST', body: JSON.stringify(payload) },
      true
    );
  }

  updateRecurring(recurringId: string, payload: Schemas['UpdateRecurringRequest']) {
    return this.request<Schemas['RecurringSingleResponse']>(`/api/v1/recurring/${recurringId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  deleteRecurring(recurringId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/recurring/${recurringId}`, {
      method: 'DELETE',
    });
  }

  getRecurringHistory(recurringId: string) {
    return this.request<SettlementHistoryResponse>(`/api/v1/recurring/${recurringId}/history`);
  }

  settleRecurring(
    recurringId: string,
    payload?: { settle_date?: string; account_id?: string; to_account_id?: string; record_transaction?: boolean }
  ) {
    return this.request<Schemas['RecurringSingleResponse']>(`/api/v1/recurring/${recurringId}/settle`, {
      method: 'POST',
      body: JSON.stringify(payload || {}),
    }, true);
  }

  toggleRecurring(recurringId: string) {
    return this.request<Schemas['RecurringSingleResponse']>(`/api/v1/recurring/${recurringId}/toggle`, {
      method: 'PATCH',
    });
  }

  // ============================================================================
  // Notifications & Insights
  // ============================================================================

  getNotifications(page = 1) {
    return this.request<NotificationsResponse>(`/api/v1/notifications?page=${page}`);
  }

  markNotificationRead(id: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/notifications/${id}/read`, {
      method: 'PATCH',
    });
  }

  markAllNotificationsRead() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/notifications/read-all', {
      method: 'POST',
    });
  }

  deleteNotification(id: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/notifications/${id}`, {
      method: 'DELETE',
    });
  }

  getNotificationRules() {
    return this.request<NotificationRulesResponse>('/api/v1/notifications/rules');
  }

  updateNotificationRules(rules: NotificationRule[]) {
    return this.request<NotificationRulesResponse>('/api/v1/notifications/rules', {
      method: 'PUT',
      body: JSON.stringify({ rules }),
    });
  }

  sendTestPushNotification() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/notifications/test-push', {
      method: 'POST',
    });
  }

  getInsights() {
    return this.request<InsightsResponse>('/api/v1/insights');
  }

  markInsightRead(id: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/insights/${id}/read`, {
      method: 'PATCH',
    });
  }

  markAllInsightsRead() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/insights/mark-all-read', {
      method: 'POST',
    });
  }

  deleteInsight(id: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/insights/${id}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Profile & Security
  // ============================================================================

  changePassword(payload: { current_password?: string; password: string; password_confirmation: string }) {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/password', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  // ============================================================================
  // Offline Delta Sync & Batch Mutation
  // ============================================================================

  syncDelta(since?: string) {
    const query = since ? `?since=${encodeURIComponent(since)}` : '';
    return this.request<Schemas['SyncDeltaResponse']>(`/api/v1/sync${query}`);
  }

  syncBatch(payload: Schemas['BatchSyncRequest']) {
    return this.request<Schemas['BatchSyncResponse']>(
      '/api/v1/sync/batch',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true // Idempotency-Key enabled
    );
  }

  // ============================================================================
  // Reports
  // ============================================================================

  getFinancialPosition<T = Record<string, unknown>>() {
    return this.request<{ data: T }>('/api/v1/reports/financial-position');
  }

  getTaxValuation<T = Record<string, unknown>>(taxYear?: string) {
    const query = taxYear ? `?tax_year=${encodeURIComponent(taxYear)}` : '';
    return this.request<{ data: T }>(`/api/v1/reports/tax-valuation${query}`);
  }

  /**
   * Fetch authenticated CSV export stream as text.
   */
  async exportTransactionsCsv(params?: { tax_year?: string; date_from?: string; date_to?: string }): Promise<string> {
    const sp = new URLSearchParams();
    if (params?.tax_year) sp.append('tax_year', params.tax_year);
    if (params?.date_from) sp.append('date_from', params.date_from);
    if (params?.date_to) sp.append('date_to', params.date_to);

    const query = sp.toString() ? `?${sp.toString()}` : '';
    const token = tokenProvider();

    const response = await fetch(`${this.baseUrl}/api/v1/reports/export-transactions${query}`, {
      method: 'GET',
      headers: {
        Accept: 'text/csv, */*',
        'X-Platform': Platform.OS,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    if (!response.ok) {
      throw new Error(`Export failed with status ${response.status}`);
    }

    return await response.text();
  }

  get<T>(endpoint: string, options?: RequestInit) {
    return this.request<T>(endpoint.startsWith('/api') ? endpoint : `/api/v1${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`, options);
  }

  post<T>(endpoint: string, body?: unknown, requireIdempotency = false) {
    return this.request<T>(
      endpoint.startsWith('/api') ? endpoint : `/api/v1${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`,
      {
        method: 'POST',
        body: body !== undefined ? JSON.stringify(body) : undefined,
      },
      requireIdempotency
    );
  }

  private generateUuid(): string {
    return generateUuid();
  }
}

export const api = new ZoraFundApiClient();
