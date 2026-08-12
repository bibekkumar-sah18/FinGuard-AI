import sqlite3 from 'sqlite3';
import { open, Database } from 'sqlite';
import bcrypt from 'bcryptjs';
import path from 'path';

let dbInstance: Database | null = null;

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  const dbPath = path.join(process.cwd(), 'finguard.db');
  dbInstance = await open({
    filename: dbPath,
    driver: sqlite3.Database,
  });

  await dbInstance.exec('PRAGMA foreign_keys = ON;');
  await initTables(dbInstance);
  return dbInstance;
}

async function initTables(db: Database) {
  // Users Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER', -- 'USER' or 'ADMIN'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Transactions Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      amount REAL NOT NULL,
      type TEXT NOT NULL, -- 'INCOME' or 'EXPENSE'
      category TEXT NOT NULL,
      payment_method TEXT NOT NULL,
      merchant TEXT NOT NULL,
      description TEXT,
      location TEXT NOT NULL DEFAULT 'Domestic',
      date TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Fraud Alerts Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS fraud_alerts (
      id TEXT PRIMARY KEY,
      transaction_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      risk_score INTEGER NOT NULL, -- 0 to 100
      classification TEXT NOT NULL, -- 'SAFE', 'SUSPICIOUS', 'HIGH_RISK'
      reasons TEXT NOT NULL, -- JSON string array
      status TEXT NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'ACKNOWLEDGED', 'RESOLVED', 'FALSE_POSITIVE'
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (transaction_id) REFERENCES transactions(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Budgets Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS budgets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      category TEXT NOT NULL,
      monthly_limit REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      UNIQUE(user_id, category)
    );
  `);

  // Financial Goals Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS goals (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      target_amount REAL NOT NULL,
      current_amount REAL NOT NULL DEFAULT 0,
      deadline TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Notifications Table
  await db.exec(`
    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL, -- 'FRAUD', 'BUDGET', 'GOAL', 'INSIGHT', 'SYSTEM'
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Seed default admin and user if not exists
  const adminCheck = await db.get('SELECT * FROM users WHERE email = ?', ['admin@finguard.ai']);
  if (!adminCheck) {
    const hashedAdminPassword = await bcrypt.hash('admin123', 10);
    await db.run(
      'INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)',
      ['usr_admin_default', 'admin@finguard.ai', hashedAdminPassword, 'System Administrator', 'ADMIN']
    );
  }

  const userCheck = await db.get('SELECT * FROM users WHERE email = ?', ['user@finguard.ai']);
  if (!userCheck) {
    const hashedUserPassword = await bcrypt.hash('user123', 10);
    const userId = 'usr_demo_default';
    await db.run(
      'INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)',
      [userId, 'user@finguard.ai', hashedUserPassword, 'Alex Morgan', 'USER']
    );

    // Seed initial budgets for demo user
    const sampleBudgets = [
      { id: 'bgt_1', category: 'Shopping', limit: 800 },
      { id: 'bgt_2', category: 'Food & Dining', limit: 600 },
      { id: 'bgt_3', category: 'Bills & Utilities', limit: 1200 },
      { id: 'bgt_4', category: 'Entertainment', limit: 300 },
      { id: 'bgt_5', category: 'Travel', limit: 500 },
    ];
    for (const b of sampleBudgets) {
      await db.run(
        'INSERT OR IGNORE INTO budgets (id, user_id, category, monthly_limit) VALUES (?, ?, ?, ?)',
        [b.id, userId, b.category, b.limit]
      );
    }

    // Seed initial goals
    const sampleGoals = [
      { id: 'gol_1', name: 'Emergency Fund', target: 10000, current: 6500, deadline: '2026-12-31', category: 'Savings' },
      { id: 'gol_2', name: 'New Electric Car', target: 35000, current: 12400, deadline: '2027-06-30', category: 'Vehicle' },
      { id: 'gol_3', name: 'Europe Summer Vacation', target: 4500, current: 3100, deadline: '2026-07-15', category: 'Travel' },
    ];
    for (const g of sampleGoals) {
      await db.run(
        'INSERT OR IGNORE INTO goals (id, user_id, name, target_amount, current_amount, deadline, category) VALUES (?, ?, ?, ?, ?, ?, ?)',
        [g.id, userId, g.name, g.target, g.current, g.deadline, g.category]
      );
    }

    // Seed initial sample transactions
    const today = new Date().toISOString().split('T')[0];
    const sampleTransactions = [
      { id: 'tx_1', title: 'TechCorp Salary Deposit', amount: 5400, type: 'INCOME', category: 'Salary', method: 'Direct Deposit', merchant: 'TechCorp Inc', desc: 'Monthly Salary', loc: 'Domestic', date: today },
      { id: 'tx_2', title: 'Whole Foods Market', amount: 142.50, type: 'EXPENSE', category: 'Food & Dining', method: 'Credit Card', merchant: 'Whole Foods', desc: 'Weekly groceries', loc: 'Domestic', date: today },
      { id: 'tx_3', title: 'Amazon Electronics', amount: 899.99, type: 'EXPENSE', category: 'Shopping', method: 'Credit Card', merchant: 'Amazon', desc: 'Monitor & Accessories', loc: 'Domestic', date: '2026-08-10' },
      { id: 'tx_4', title: 'Cloud Infrastructure Bill', amount: 120.00, type: 'EXPENSE', category: 'Bills & Utilities', method: 'Debit Card', merchant: 'AWS', desc: 'Server hosting', loc: 'Domestic', date: '2026-08-08' },
      { id: 'tx_5', title: 'Freelance Design Consulting', amount: 1250.00, type: 'INCOME', category: 'Freelance', method: 'Wire Transfer', merchant: 'Design Studio LLC', desc: 'UI Revamp Project', loc: 'Domestic', date: '2026-08-05' },
      { id: 'tx_6', title: 'Overseas Luxury Goods Transfer', amount: 4850.00, type: 'EXPENSE', category: 'Shopping', method: 'Crypto Transfer', merchant: 'Global Luxury Direct', desc: 'High value wire at 3:15 AM', loc: 'International (Eastern Europe)', date: '2026-08-11' },
      { id: 'tx_7', title: 'Uber Ride City Center', amount: 28.40, type: 'EXPENSE', category: 'Travel', method: 'Apple Pay', merchant: 'Uber Technologies', desc: 'Cab fare', loc: 'Domestic', date: '2026-08-09' },
    ];

    for (const t of sampleTransactions) {
      await db.run(
        `INSERT OR IGNORE INTO transactions (id, user_id, title, amount, type, category, payment_method, merchant, description, location, date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [t.id, userId, t.title, t.amount, t.type, t.category, t.method, t.merchant, t.desc, t.loc, t.date]
      );
    }

    // Fraud Alert for anomalous transaction tx_6
    await db.run(
      `INSERT OR IGNORE INTO fraud_alerts (id, transaction_id, user_id, risk_score, classification, reasons, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        'fa_1',
        'tx_6',
        userId,
        88,
        'HIGH_RISK',
        JSON.stringify([
          'Transaction amount ($4,850.00) exceeds 95% of typical spending range ($40 - $300)',
          'High-risk payment method (Crypto Transfer)',
          'International location anomaly (Eastern Europe)',
          'Off-peak execution time (3:15 AM local)'
        ]),
        'PENDING'
      ]
    );

    // Initial notifications
    await db.run(
      `INSERT OR IGNORE INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)`,
      ['nt_1', userId, 'High-Risk Fraud Alert Triggered', 'A high-risk transaction of $4,850.00 was detected from an unusual international IP location.', 'FRAUD']
    );
    await db.run(
      `INSERT OR IGNORE INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)`,
      ['nt_2', userId, 'Shopping Budget Alert', 'You have reached 112% of your monthly Shopping budget limit ($800.00).', 'BUDGET']
    );
  }
}
