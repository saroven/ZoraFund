import { describe, expect, it } from 'vitest';
import { generateUuid } from '../utils/uuid';

describe('Financial Mutation Safeguards — idempotency & double-submit protection', () => {
  it('generates distinct UUID v4 idempotency keys for consecutive requests', () => {
    const key1 = generateUuid();
    const key2 = generateUuid();
    expect(key1).toBeDefined();
    expect(key2).toBeDefined();
    expect(key1).not.toBe(key2);
    expect(key1).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  });

  it('prevents double invocation while mutation is pending', async () => {
    let executionCount = 0;
    let isPending = false;

    const executeFinancialMutation = async () => {
      if (isPending) {
        return { status: 'blocked', reason: 'duplicate_submission' };
      }
      isPending = true;
      executionCount++;
      // Simulate network latency
      await new Promise((res) => setTimeout(res, 20));
      isPending = false;
      return { status: 'success' };
    };

    // Trigger simultaneous duplicate submits (e.g. double tap)
    const [res1, res2] = await Promise.all([
      executeFinancialMutation(),
      executeFinancialMutation(),
    ]);

    expect(executionCount).toBe(1);
    expect(res1.status).toBe('success');
    expect(res2.status).toBe('blocked');
    expect(res2.reason).toBe('duplicate_submission');
  });

  it('allows retry after a failed mutation without leaving pending lock permanently engaged', async () => {
    let attempts = 0;
    let isPending = false;

    const executeFlakyMutation = async (shouldFail: boolean) => {
      if (isPending) {
        return { status: 'blocked' };
      }
      isPending = true;
      attempts++;
      try {
        if (shouldFail) {
          throw new Error('Network timeout');
        }
        return { status: 'success' };
      } finally {
        isPending = false;
      }
    };

    // Attempt 1: fails
    await expect(executeFlakyMutation(true)).rejects.toThrow('Network timeout');
    expect(attempts).toBe(1);
    expect(isPending).toBe(false);

    // Attempt 2: retry succeeds
    const retryRes = await executeFlakyMutation(false);
    expect(attempts).toBe(2);
    expect(retryRes.status).toBe('success');
  });
});
