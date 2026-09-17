import { Platform } from 'react-native';
import type { SQLiteDatabase } from 'expo-sqlite';

let dbInstance: SQLiteDatabase | null = null;

export function getDatabase(): SQLiteDatabase | null {
  if (dbInstance) return dbInstance;
  if (Platform.OS === 'web') {
    return null; // On web, fallbacks use localStorage/memory
  }
  try {
    // Dynamic require prevents top-level native module loading on Web
    const SQLite = require('expo-sqlite');
    dbInstance = SQLite.openDatabaseSync('zorafund_local.db');
    return dbInstance;
  } catch (error) {
    console.warn('[Database] Failed to open SQLite database:', error);
    return null;
  }
}

export function initDatabase(): void {
  if (Platform.OS === 'web') return;

  const db = getDatabase();
  if (!db) return;

  try {
    // 1. Persistent Outbox Mutations Queue Table
    db.execSync(`
      CREATE TABLE IF NOT EXISTS outbox_mutations (
        id TEXT PRIMARY KEY,
        client_tx_id TEXT UNIQUE NOT NULL,
        endpoint TEXT NOT NULL,
        method TEXT NOT NULL,
        payload TEXT NOT NULL,
        idempotency_key TEXT UNIQUE NOT NULL,
        status TEXT CHECK(status IN ('pending', 'processing', 'synced', 'failed')) DEFAULT 'pending',
        error_message TEXT,
        retry_count INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 2. Local Accounts Table
    db.execSync(`
      CREATE TABLE IF NOT EXISTS local_accounts (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        balance REAL DEFAULT 0,
        currency TEXT DEFAULT 'BDT',
        updated_at TEXT
      );
    `);

    // 3. Local Transactions Table
    db.execSync(`
      CREATE TABLE IF NOT EXISTS local_transactions (
        id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        category_id TEXT,
        type TEXT NOT NULL,
        amount REAL NOT NULL,
        description TEXT,
        transaction_date TEXT NOT NULL,
        updated_at TEXT
      );
    `);
  } catch (err) {
    console.error('[Database] Failed to initialize SQLite tables:', err);
  }
}
