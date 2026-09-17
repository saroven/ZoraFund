/**
 * Helper to compute targeted React Query keys to invalidate
 * following offline batch sync based on affected entity types.
 */
export function resolveInvalidationQueryKeys(syncedEntities: Iterable<string>): string[] {
  const queryKeysToInvalidate = new Set<string>();
  for (const entity of syncedEntities) {
    switch (entity) {
      case 'transaction':
        queryKeysToInvalidate.add('transactions');
        queryKeysToInvalidate.add('transaction-tags');
        queryKeysToInvalidate.add('transaction-summary');
        queryKeysToInvalidate.add('dashboard');
        queryKeysToInvalidate.add('accounts');
        break;
      case 'account':
        queryKeysToInvalidate.add('accounts');
        queryKeysToInvalidate.add('dashboard');
        break;
      case 'budget':
        queryKeysToInvalidate.add('budgets');
        queryKeysToInvalidate.add('dashboard');
        break;
      case 'goal':
        queryKeysToInvalidate.add('goals');
        queryKeysToInvalidate.add('dashboard');
        break;
      case 'debt':
        queryKeysToInvalidate.add('debts');
        queryKeysToInvalidate.add('dashboard');
        break;
      default:
        queryKeysToInvalidate.add('dashboard');
        break;
    }
  }
  return Array.from(queryKeysToInvalidate);
}

