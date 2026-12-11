import { sql } from 'drizzle-orm';
import { index, integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// Shared "sync envelope" applied to every entity table. Kept as a function
// so table definitions stay flat / grep-friendly.
const envelope = () => ({
  server_updated_at: integer('server_updated_at'),
  client_updated_at: integer('client_updated_at')
    .notNull()
    .default(sql`(strftime('%s','now') * 1000)`),
  deleted_at: integer('deleted_at'),
  dirty: integer('dirty').notNull().default(0),
  pending_op: text('pending_op'),
});

export const accounts = sqliteTable(
  'accounts',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    name: text('name').notNull(),
    type: text('type'),
    provider: text('provider'),
    account_number: text('account_number'),
    balance: real('balance').notNull().default(0),
    initial_balance: real('initial_balance').notNull().default(0),
    currency: text('currency').notNull().default('BDT'),
    is_active: integer('is_active').notNull().default(1),
    include_in_net_worth: integer('include_in_net_worth').notNull().default(1),
    notes: text('notes'),
    ...envelope(),
  },
  (t) => ({
    accountsDirtyIdx: index('accounts_dirty_idx').on(t.dirty),
    accountsUpdatedIdx: index('accounts_updated_idx').on(t.client_updated_at),
  })
);

export const transactions = sqliteTable(
  'transactions',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    account_id: text('account_id').notNull(),
    to_account_id: text('to_account_id'),
    category_id: text('category_id'),
    debt_id: text('debt_id'),
    lending_id: text('lending_id'),
    type: text('type').notNull(),
    amount: real('amount').notNull(),
    transaction_date: text('transaction_date').notNull(),
    description: text('description'),
    notes: text('notes'),
    payee: text('payee'),
    reference: text('reference'),
    is_recurring: integer('is_recurring').notNull().default(0),
    tags: text('tags'),
    metadata: text('metadata'),
    receipt_local_uri: text('receipt_local_uri'),
    receipt_remote_url: text('receipt_remote_url'),
    receipt_status: text('receipt_status').notNull().default('none'),
    ...envelope(),
  },
  (t) => ({
    transactionsAccountIdx: index('transactions_account_idx').on(t.account_id),
    transactionsCategoryIdx: index('transactions_category_idx').on(t.category_id),
    transactionsDateIdx: index('transactions_date_idx').on(t.transaction_date),
    transactionsDirtyIdx: index('transactions_dirty_idx').on(t.dirty),
    transactionsUpdatedIdx: index('transactions_updated_idx').on(t.client_updated_at),
  })
);

export const categories = sqliteTable('categories', {
  id: text('id').primaryKey(),
  user_id: text('user_id'),
  name: text('name').notNull(),
  type: text('type'),
  color: text('color'),
  icon: text('icon'),
  is_system: integer('is_system').notNull().default(0),
  sort_order: integer('sort_order').notNull().default(0),
  ...envelope(),
});

export const budgets = sqliteTable(
  'budgets',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    category_id: text('category_id'),
    amount: real('amount').notNull(),
    month: text('month').notNull(),
    notes: text('notes'),
    ...envelope(),
  },
  (t) => ({
    budgetsMonthIdx: index('budgets_month_idx').on(t.month),
    budgetsCategoryIdx: index('budgets_category_idx').on(t.category_id),
  })
);

export const goals = sqliteTable('goals', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull(),
  name: text('name').notNull(),
  description: text('description'),
  target_amount: real('target_amount').notNull(),
  current_amount: real('current_amount').notNull().default(0),
  currency: text('currency').notNull().default('BDT'),
  target_date: text('target_date'),
  status: text('status').notNull().default('active'),
  priority: text('priority').notNull().default('medium'),
  notes: text('notes'),
  metadata: text('metadata'),
  ...envelope(),
});

export const debts = sqliteTable('debts', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull(),
  linked_account_id: text('linked_account_id'),
  name: text('name').notNull(),
  type: text('type'),
  lender_name: text('lender_name'),
  contact_id: text('contact_id'),
  total_amount: real('total_amount').notNull(),
  current_balance: real('current_balance').notNull(),
  interest_rate: real('interest_rate'),
  minimum_payment: real('minimum_payment'),
  next_payment_date: text('next_payment_date'),
  start_date: text('start_date'),
  tenure_months: integer('tenure_months'),
  last_paid_at: text('last_paid_at'),
  status: text('status').notNull().default('active'),
  color: text('color'),
  notes: text('notes'),
  ...envelope(),
});

export const contacts = sqliteTable(
  'contacts',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    name: text('name').notNull(),
    phone: text('phone'),
    email: text('email'),
    relationship: text('relationship'),
    notes: text('notes'),
    ...envelope(),
  },
  (t) => ({
    contactsNameIdx: index('contacts_name_idx').on(t.name),
    contactsDirtyIdx: index('contacts_dirty_idx').on(t.dirty),
  })
);

export const lendings = sqliteTable(
  'lendings',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    contact_id: text('contact_id'),
    linked_account_id: text('linked_account_id'),
    borrower_name: text('borrower_name').notNull(),
    borrower_contact: text('borrower_contact'),
    purpose: text('purpose'),
    principal_amount: real('principal_amount').notNull(),
    outstanding_balance: real('outstanding_balance').notNull(),
    lent_on: text('lent_on').notNull(),
    due_date: text('due_date'),
    last_repaid_at: text('last_repaid_at'),
    last_disbursed_at: text('last_disbursed_at'),
    status: text('status').notNull().default('active'),
    include_in_net_worth: integer('include_in_net_worth').notNull().default(0),
    color: text('color'),
    notes: text('notes'),
    ...envelope(),
  },
  (t) => ({
    lendingsStatusIdx: index('lendings_status_idx').on(t.status),
    lendingsContactIdx: index('lendings_contact_idx').on(t.contact_id),
    lendingsDirtyIdx: index('lendings_dirty_idx').on(t.dirty),
  })
);

export const recurring = sqliteTable(
  'recurring',
  {
    id: text('id').primaryKey(),
    user_id: text('user_id').notNull(),
    account_id: text('account_id'),
    to_account_id: text('to_account_id'),
    category_id: text('category_id'),
    name: text('name').notNull(),
    description: text('description'),
    type: text('type').notNull(),
    amount: real('amount').notNull(),
    frequency: text('frequency').notNull(),
    billing_day: integer('billing_day'),
    next_due_date: text('next_due_date').notNull(),
    last_paid_date: text('last_paid_date'),
    end_date: text('end_date'),
    total_cycles: integer('total_cycles'),
    cycles_completed: integer('cycles_completed').notNull().default(0),
    status: text('status').notNull().default('active'),
    auto_record: integer('auto_record').notNull().default(0),
    reminder_days: integer('reminder_days').notNull().default(3),
    channels: text('channels'),
    metadata: text('metadata'),
    ...envelope(),
  },
  (t) => ({
    recurringDueIdx: index('recurring_due_idx').on(t.next_due_date),
    recurringStatusIdx: index('recurring_status_idx').on(t.status),
  })
);

export const notifications = sqliteTable('notifications', {
  id: text('id').primaryKey(),
  type: text('type').notNull(),
  notifiable_type: text('notifiable_type'),
  notifiable_id: text('notifiable_id'),
  data: text('data'),
  read_at: integer('read_at'),
  ...envelope(),
});

export const insights = sqliteTable('insights', {
  id: text('id').primaryKey(),
  user_id: text('user_id').notNull(),
  type: text('type').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  severity: text('severity').notNull(),
  data: text('data'),
  is_read: integer('is_read').notNull().default(0),
  is_actionable: integer('is_actionable').notNull().default(0),
  action_url: text('action_url'),
  expires_at: integer('expires_at'),
  ...envelope(),
});

export const outboxMutations = sqliteTable(
  'outbox_mutations',
  {
    id: text('id').primaryKey(),
    entity: text('entity').notNull(),
    action: text('action').notNull(),
    entity_id: text('entity_id').notNull(),
    client_id: text('client_id').notNull().unique(),
    payload: text('payload').notNull(),
    client_updated_at: integer('client_updated_at').notNull(),
    receipt_uri: text('receipt_uri'),
    attempts: integer('attempts').notNull().default(0),
    next_retry_at: integer('next_retry_at').notNull().default(0),
    last_error: text('last_error'),
    created_at: integer('created_at').notNull(),
  },
  (t) => ({
    outboxReadyIdx: index('outbox_ready_idx').on(t.next_retry_at, t.created_at),
    outboxEntityIdx: index('outbox_entity_idx').on(t.entity, t.entity_id),
  })
);

export const syncMeta = sqliteTable('sync_meta', {
  key: text('key').primaryKey(),
  value: text('value'),
});

// Table exports used by the sync engine to iterate entity kinds without
// hard-coding a switch in multiple places.
export const entityTables = {
  account: accounts,
  transaction: transactions,
  category: categories,
  budget: budgets,
  goal: goals,
  debt: debts,
  contact: contacts,
  lending: lendings,
  recurring,
  notification: notifications,
  insight: insights,
} as const;

export type EntityKind = keyof typeof entityTables;
