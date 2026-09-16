import { describe, expect, it } from 'vitest';

describe('Form Validation Logic', () => {
  describe('Account form validation', () => {
    it('requires non-empty name', () => {
      const validateAccount = (name: string, isEdit: boolean, initialBalance: string) => {
        const errors: { name?: string; initialBalance?: string } = {};
        if (!name.trim()) errors.name = 'Account name is required.';
        if (!isEdit) {
          const num = parseFloat(initialBalance);
          if (isNaN(num) || num < 0) errors.initialBalance = 'Please enter a valid initial balance (0 or more).';
        }
        return errors;
      };

      expect(validateAccount('', false, '100').name).toBe('Account name is required.');
      expect(validateAccount('   ', false, '100').name).toBe('Account name is required.');
      expect(validateAccount('Checking', false, '-5').initialBalance).toBeDefined();
      expect(validateAccount('Checking', false, '0').initialBalance).toBeUndefined();
      expect(validateAccount('Checking', true, '-5').initialBalance).toBeUndefined();
    });
  });

  describe('Budget form validation', () => {
    it('requires explicit category selection and positive amount', () => {
      const validateBudget = (categoryId: string, amount: string) => {
        const errors: { categoryId?: string; amount?: string } = {};
        if (!categoryId) errors.categoryId = 'Please select an expense category.';
        const num = parseFloat(amount);
        if (isNaN(num) || num <= 0) errors.amount = 'Please enter a valid monthly budget amount greater than zero.';
        return errors;
      };

      expect(validateBudget('', '500').categoryId).toBe('Please select an expense category.');
      expect(validateBudget('cat-1', '0').amount).toBeDefined();
      expect(validateBudget('cat-1', '-50').amount).toBeDefined();
      expect(validateBudget('cat-1', 'invalid').amount).toBeDefined();
      expect(Object.keys(validateBudget('cat-1', '500')).length).toBe(0);
    });
  });

  describe('Debt & Goal form validation', () => {
    it('validates debt balances and goal target amounts correctly', () => {
      const validateDebt = (name: string, balance: string) => {
        const errors: { name?: string; currentBalance?: string } = {};
        if (!name.trim()) errors.name = 'Name is required.';
        if (!balance || isNaN(Number(balance)) || Number(balance) < 0) {
          errors.currentBalance = 'Enter a valid current balance.';
        }
        return errors;
      };

      expect(validateDebt('', '1000').name).toBe('Name is required.');
      expect(validateDebt('Credit Card', '-100').currentBalance).toBeDefined();
      expect(validateDebt('Credit Card', '0').currentBalance).toBeUndefined();
      expect(validateDebt('Credit Card', '5000').currentBalance).toBeUndefined();
    });
  });

  describe('Transaction form validation', () => {
    it('requires explicit account selection without defaulting to first account', () => {
      const validateTransaction = (
        amount: string,
        selectedAccountId: string,
        type: 'expense' | 'income' | 'transfer',
        selectedToAccountId?: string
      ) => {
        const parsedAmount = parseFloat(amount);
        if (isNaN(parsedAmount) || parsedAmount <= 0) {
          return 'Please enter a valid amount greater than 0.';
        }
        if (!selectedAccountId) {
          return 'Please select an account.';
        }
        if (type === 'transfer') {
          if (!selectedToAccountId) {
            return 'Please select a destination (To) account for transfer.';
          }
          if (selectedToAccountId === selectedAccountId) {
            return 'Source and destination accounts must be different.';
          }
        }
        return null;
      };

      // Missing account
      expect(validateTransaction('100', '', 'expense')).toBe('Please select an account.');
      // Valid expense with explicit account
      expect(validateTransaction('100', 'acc-1', 'expense')).toBeNull();
      // Invalid transfer with missing destination
      expect(validateTransaction('100', 'acc-1', 'transfer')).toBe('Please select a destination (To) account for transfer.');
      // Invalid transfer with same account
      expect(validateTransaction('100', 'acc-1', 'transfer', 'acc-1')).toBe('Source and destination accounts must be different.');
      // Valid transfer
      expect(validateTransaction('100', 'acc-1', 'transfer', 'acc-2')).toBeNull();
    });
  });
});

