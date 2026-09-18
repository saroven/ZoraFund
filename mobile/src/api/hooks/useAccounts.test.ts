import { describe, expect, it, vi } from 'vitest';
import { useAccount } from './useAccounts';

const mocks = vi.hoisted(() => ({
  useQuery: vi.fn(),
  getAccount: vi.fn(),
  getAccounts: vi.fn(),
}));

vi.mock('@tanstack/react-query', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@tanstack/react-query')>()),
  useQuery: mocks.useQuery,
}));
vi.mock('../client', () => ({
  api: { getAccount: mocks.getAccount, getAccounts: mocks.getAccounts },
}));
vi.mock('../../store/authStore', () => ({ useAuthStore: () => true }));

/** Pulls the queryFn straight out of the config `useAccount` builds. */
function capturedQueryFn(): () => Promise<unknown> {
  useAccount('acc-1');
  return mocks.useQuery.mock.calls[0][0].queryFn;
}

describe('useAccount — single-account fetch fallback', () => {
  it('returns the account from the direct endpoint on success', async () => {
    mocks.getAccount.mockResolvedValue({ data: { id: 'acc-1', name: 'Checking' } });

    const result = await capturedQueryFn()();

    expect(result).toEqual({ id: 'acc-1', name: 'Checking' });
    expect(mocks.getAccounts).not.toHaveBeenCalled();
  });

  it('falls back to searching the full list on a genuine 404', async () => {
    mocks.getAccount.mockRejectedValue(Object.assign(new Error('Not found'), { status: 404 }));
    mocks.getAccounts.mockResolvedValue({
      data: { accounts: [{ id: 'acc-1', name: 'Checking' }] },
    });

    const result = await capturedQueryFn()();

    expect(result).toEqual({ id: 'acc-1', name: 'Checking' });
  });

  it('resolves null when the 404 fallback list does not contain the account either', async () => {
    mocks.getAccount.mockRejectedValue(Object.assign(new Error('Not found'), { status: 404 }));
    mocks.getAccounts.mockResolvedValue({ data: { accounts: [] } });

    const result = await capturedQueryFn()();

    expect(result).toBeNull();
  });

  it.each([401, 500, undefined])(
    'rethrows instead of masking a non-404 failure (status %s)',
    async (status) => {
      const original = Object.assign(new Error('boom'), { status });
      mocks.getAccount.mockRejectedValue(original);

      // A masked 401/500 used to silently trigger a second network call
      // (the full-list fallback) and could resolve as a false "not found"
      // or even a false success — the caller must see the real failure.
      await expect(capturedQueryFn()()).rejects.toBe(original);
      expect(mocks.getAccounts).not.toHaveBeenCalled();
    }
  );
});
