import { QueryClient } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  useCreateTransaction,
  useDeleteTransaction,
  useTransactionTags,
  useUpdateTransaction,
} from './useTransactions';

const mocks = vi.hoisted(() => ({
  useMutation: vi.fn(),
  useQuery: vi.fn(),
  useQueryClient: vi.fn(),
  getTransactionTags: vi.fn(),
}));

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...await importOriginal<typeof import('@tanstack/react-query')>(),
  useMutation: mocks.useMutation,
  useQuery: mocks.useQuery,
  useQueryClient: mocks.useQueryClient,
}));
vi.mock('../client', () => ({ api: { getTransactionTags: mocks.getTransactionTags } }));
vi.mock('../../store/authStore', () => ({ useAuthStore: () => true }));
vi.mock('../../store/networkStore', () => ({ useNetworkStore: {} }));
vi.mock('../../store/offlineQueueStore', () => ({ useOfflineQueueStore: {} }));

let queryClient: QueryClient;

beforeEach(() => {
  vi.clearAllMocks();
  queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  mocks.useQueryClient.mockReturnValue(queryClient);
});

afterEach(() => {
  queryClient.clear();
});

describe('transaction mutation cache invalidation', () => {
  const cases = [
    { name: 'create', hook: useCreateTransaction, variables: {} },
    { name: 'update', hook: useUpdateTransaction, variables: { id: 'tx-1', payload: {} } },
    { name: 'delete', hook: useDeleteTransaction, variables: 'tx-1' },
  ];

  for (const { name, hook, variables } of cases) {
    it.each([null, new Error('Request failed')])(`${name} invalidates tags and every summary on settlement (%s)`, async (error) => {
      const affectedKeys = [
        ['transaction-tags'],
        ['transaction-summary'],
        ['transaction-summary', { tags: ['family'] }],
        ['transaction-summary', { tags: ['family', 'eid'], type: 'debit' }],
        ['transactions', { tags: ['family'] }],
        ['dashboard'],
        ['accounts'],
        ['budgets'],
        ...(name === 'update' ? [['transaction', 'tx-1']] : []),
      ];
      for (const key of [...affectedKeys, ['categories']]) {
        queryClient.setQueryData(key, { cached: true });
      }

      // Capture the lifecycle callback without mounting native UI. Use a real
      // QueryClient to verify prefix matching against filtered cache entries.
      hook();
      const options = mocks.useMutation.mock.calls[0][0];
      await options.onSettled(undefined, error, variables);

      for (const key of affectedKeys) {
        expect(queryClient.getQueryState(key)?.isInvalidated).toBe(true);
      }
      expect(queryClient.getQueryState(['categories'])?.isInvalidated).toBe(false);
    });
  }
});

describe('transaction tag response parsing', () => {
  it.each([
    { data: { tags: ['eid', 'family'] }, expected: ['eid', 'family'] },
    { data: ['eid'], expected: ['eid'] },
    { data: { tags: ['family', null, 42] }, expected: ['family'] },
    { data: { tags: null }, expected: [] },
    { data: undefined, expected: [] },
  ])('reads tags from $data', async ({ data, expected }) => {
    mocks.getTransactionTags.mockResolvedValue({ data });
    useTransactionTags();
    const options = mocks.useQuery.mock.calls[0][0];
    expect(options.queryKey).toEqual(['transaction-tags']);
    expect(await options.queryFn()).toEqual(expected);
  });
});
