import { describe, expect, it } from 'vitest';
import type { BudgetCategoryItem } from '../api/client';

/**
 * Pure evaluation function mirroring budget presentation logic.
 */
export function evaluateBudgetStatus(item: BudgetCategoryItem) {
  const spent = Number(item.spent_amount ?? 0);
  const limit = Number(item.budget_amount ?? 0);
  const hasBudget = limit > 0;
  const isExplicitZero = item.id != null && limit === 0;
  const isUnbudgeted = item.status === 'unbudgeted' || (!item.id && limit === 0);

  const isOver = hasBudget ? spent > limit : isExplicitZero ? spent > 0 : false;
  const pct = hasBudget ? Math.round((spent / limit) * 100) : null;
  const remaining = hasBudget ? Math.max(0, limit - spent) : null;
  const overAmount = isOver ? spent - limit : 0;

  return {
    hasBudget,
    isExplicitZero,
    isUnbudgeted,
    isOver,
    pct,
    remaining,
    overAmount,
    displayStatus: hasBudget
      ? isOver
        ? `Over by ${overAmount}`
        : `${remaining} remaining`
      : isExplicitZero
      ? spent > 0
        ? `Exceeded zero budget limit by ${spent}`
        : '$0 limit (on track)'
      : 'Unbudgeted',
  };
}

describe('Budget Logic & Presentation — mathematical integrity', () => {
  it('correctly calculates remaining and percentage for normal budgeted category', () => {
    const item: BudgetCategoryItem = {
      id: 'b-1',
      category_id: 'c-1',
      category_name: 'Bills & Utilities',
      budget_amount: 6000,
      spent_amount: 3673,
      status: 'good',
    };

    const evaluated = evaluateBudgetStatus(item);
    expect(evaluated.hasBudget).toBe(true);
    expect(evaluated.isOver).toBe(false);
    expect(evaluated.pct).toBe(61);
    expect(evaluated.remaining).toBe(2327);
    expect(evaluated.displayStatus).toBe('2327 remaining');
  });

  it('correctly detects over-budget state when spending exceeds limit', () => {
    const item: BudgetCategoryItem = {
      id: 'b-2',
      category_id: 'c-2',
      category_name: 'Entertainment',
      budget_amount: 3500,
      spent_amount: 4000,
      status: 'exceeded',
    };

    const evaluated = evaluateBudgetStatus(item);
    expect(evaluated.hasBudget).toBe(true);
    expect(evaluated.isOver).toBe(true);
    expect(evaluated.pct).toBe(114);
    expect(evaluated.remaining).toBe(0);
    expect(evaluated.overAmount).toBe(500);
    expect(evaluated.displayStatus).toBe('Over by 500');
  });

  it('never reports "0% consumed" or "$0.00 remaining" for unbudgeted spending', () => {
    // Screenshot 4 defect case: Education spent $3,317 of $0.00
    const item: BudgetCategoryItem = {
      id: null,
      category_id: 'c-3',
      category_name: 'Education',
      budget_amount: 0,
      spent_amount: 3317,
      status: 'unbudgeted',
    };

    const evaluated = evaluateBudgetStatus(item);
    expect(evaluated.hasBudget).toBe(false);
    expect(evaluated.isUnbudgeted).toBe(true);
    // Crucial: pct and remaining must NOT be 0 or calculated against a zero divisor
    expect(evaluated.pct).toBeNull();
    expect(evaluated.remaining).toBeNull();
    expect(evaluated.displayStatus).toBe('Unbudgeted');
  });

  it('handles explicit zero budget allowance ($0 budget)', () => {
    const item: BudgetCategoryItem = {
      id: 'b-explicit-zero',
      category_id: 'c-4',
      category_name: 'Impulse Buys',
      budget_amount: 0,
      spent_amount: 150,
    };

    const evaluated = evaluateBudgetStatus(item);
    expect(evaluated.hasBudget).toBe(false);
    expect(evaluated.isExplicitZero).toBe(true);
    expect(evaluated.isOver).toBe(true);
    expect(evaluated.displayStatus).toContain('Exceeded zero budget');
  });

  it('handles category with zero spending and no budget set', () => {
    const item: BudgetCategoryItem = {
      id: null,
      category_id: 'c-5',
      category_name: 'Gifts',
      budget_amount: 0,
      spent_amount: 0,
      status: 'unbudgeted',
    };

    const evaluated = evaluateBudgetStatus(item);
    expect(evaluated.isUnbudgeted).toBe(true);
    expect(evaluated.displayStatus).toBe('Unbudgeted');
  });
});
