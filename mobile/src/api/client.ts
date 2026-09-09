import { Platform } from 'react-native';
import { useAuthStore } from '../store/authStore';
import type { paths, components } from './schema';

export type Schemas = components['schemas'];
export type Account = Schemas['AccountResource'];
export type Transaction = Schemas['TransactionResource'];
export type Category = Schemas['CategoryResource'];
export type Budget = Schemas['BudgetResource'];
export type Debt = Schemas['DebtResource'];
export type Goal = Schemas['GoalResource'];
export type Recurring = Schemas['RecurringResource'];
export type DashboardData = Schemas['DashboardResponse']['data'];
export type SyncDelta = Schemas['SyncDeltaResponse']['data'];
export type AppConfig = Schemas['AppConfigResponse']['data'];

/**
 * Resolves local backend URL based on execution environment:
 * - Android Emulator: 10.0.2.2 points to host machine
 * - iOS Simulator / Web: localhost
 * - Production: EXPO_PUBLIC_API_URL
 */
function getDefaultBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL;
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8000';
  }
  return 'http://localhost:8000';
}

export class ZoraFundApiClient {
  private baseUrl: string;

  constructor(baseUrl?: string) {
    this.baseUrl = (baseUrl || getDefaultBaseUrl()).replace(/\/+$/, '');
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
    const token = useAuthStore.getState().token;

    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      'X-Platform': Platform.OS,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    if (requireIdempotency && !headers['Idempotency-Key']) {
      headers['Idempotency-Key'] = this.generateUuid();
    }

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${endpoint}`, {
        ...options,
        headers,
      });
    } catch (networkError: any) {
      throw new Error(`Network request failed: ${networkError?.message || 'Check your internet connection.'}`);
    }

    if (response.status === 401) {
      // Auto-logout upon token revocation or expiration
      useAuthStore.getState().logout();
      throw new Error('Your session has expired. Please log in again.');
    }

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      const message = data?.message || `Request failed with status ${response.status}`;
      const err: any = new Error(message);
      err.status = response.status;
      err.errors = data?.errors || null;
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

  register(payload: Schemas['RegisterRequest']) {
    return this.request<Schemas['AuthTokenResponse']>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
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

  deleteAccount(password: string) {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/me', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
  }

  logout() {
    return this.request<Schemas['BaseApiResponse']>('/api/v1/auth/logout', {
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

  // ============================================================================
  // Accounts
  // ============================================================================

  getAccounts() {
    return this.request<Schemas['AccountListResponse']>('/api/v1/accounts');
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

  deleteAccountEntity(accountId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/accounts/${accountId}`, {
      method: 'DELETE',
    });
  }

  // ============================================================================
  // Transactions & Categories
  // ============================================================================

  getTransactions(params?: Record<string, string | number>) {
    const query = params ? `?${new URLSearchParams(params as any).toString()}` : '';
    return this.request<Schemas['TransactionPaginatedResponse']>(`/api/v1/transactions${query}`);
  }

  createTransaction(payload: Schemas['StoreTransactionRequest']) {
    return this.request<Schemas['TransactionSingleResponse']>(
      '/api/v1/transactions',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      true // Idempotency-Key enabled
    );
  }

  deleteTransaction(transactionId: string) {
    return this.request<Schemas['BaseApiResponse']>(`/api/v1/transactions/${transactionId}`, {
      method: 'DELETE',
    });
  }

  getCategories() {
    return this.request<Schemas['CategoryListResponse']>('/api/v1/categories');
  }

  // ============================================================================
  // Budgets
  // ============================================================================

  getBudgets(month?: number, year?: number) {
    const params = new URLSearchParams();
    if (month) params.append('month', month.toString());
    if (year) params.append('year', year.toString());
    const query = params.toString() ? `?${params.toString()}` : '';
    return this.request<Schemas['BudgetListResponse']>(`/api/v1/budgets${query}`);
  }

  setBudget(payload: Schemas['SetBudgetRequest']) {
    return this.request<Schemas['BudgetSingleResponse']>('/api/v1/budgets', {
      method: 'POST',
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

  private generateUuid(): string {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}

export const api = new ZoraFundApiClient();
