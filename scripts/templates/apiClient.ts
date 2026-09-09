/**
 * ZoraFund Typed React Native API Client
 *
 * Provides a fully typed HTTP interface backed by OpenAPI schemas,
 * automatic Sanctum Bearer token attachment, client idempotency keys,
 * and offline sync helpers.
 */

import type { paths, components } from './schema';

export type Schemas = components['schemas'];
export type Account = Schemas['AccountResource'];
export type Transaction = Schemas['TransactionResource'];
export type Budget = Schemas['BudgetResource'];
export type Debt = Schemas['DebtResource'];
export type Goal = Schemas['GoalResource'];
export type Recurring = Schemas['RecurringResource'];
export type SyncDelta = Schemas['SyncDeltaResponse']['data'];
export type BatchSyncResult = Schemas['BatchSyncResponse']['data'];

export interface ApiClientConfig {
  baseUrl: string;
  getToken: () => Promise<string | null>;
  onUnauthorized?: () => void;
}

export class ZoraFundApiClient {
  private baseUrl: string;
  private getToken: () => Promise<string | null>;
  private onUnauthorized?: () => void;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getToken = config.getToken;
    this.onUnauthorized = config.onUnauthorized;
  }

  /**
   * Generic typed request helper
   */
  async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requireIdempotency = false
  ): Promise<T> {
    const token = await this.getToken();
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options.headers as Record<string, string>) || {}),
    };

    // Attach UUID Idempotency-Key for mutating requests
    if (requireIdempotency && !headers['Idempotency-Key']) {
      headers['Idempotency-Key'] = this.generateUuid();
    }

    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      this.onUnauthorized?.();
      throw new Error('Unauthorized');
    }

    const data = await response.json();

    if (!response.ok) {
      const message = data.message || `API Error: ${response.status}`;
      const error: any = new Error(message);
      error.status = response.status;
      error.errors = data.errors || null;
      throw error;
    }

    return data;
  }

  // ============================================================================
  // Convenience Methods
  // ============================================================================

  // App & Auth
  getAppConfig() {
    return this.request<Schemas['AppConfigResponse']>('/api/v1/app/config');
  }

  login(payload: Schemas['LoginRequest']) {
    return this.request<Schemas['AuthTokenResponse']>('/api/v1/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  getDashboard() {
    return this.request<Schemas['DashboardResponse']>('/api/v1/dashboard');
  }

  // Transactions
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
      true // Enable Idempotency-Key
    );
  }

  // Offline Delta Sync & Batch Mutation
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
      true // Enable Idempotency-Key
    );
  }

  private generateUuid(): string {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }
}
