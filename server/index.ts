import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { getDb } from './db.js';
import { evaluateFraudRisk, calculateFinancialHealthScore } from './fraudEngine.js';

const JWT_SECRET = process.env.JWT_SECRET || 'finguard_super_secret_jwt_key_2026';

const app = express();
app.use(cors());
app.use(express.json());

// Extend express request
interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    name: string;
  };
}

// Middleware: Authenticate Token
const authenticateToken = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token required' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid or expired token' });
    req.user = user as any;
    next();
  });
};

// Middleware: Require Admin Role
const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== 'ADMIN') {
    return res.status(403).json({ error: 'Administrator access required' });
  }
  next();
};

// ==========================================
// AUTHENTICATION ENDPOINTS
// ==========================================

app.post('/api/auth/register', async (req: Request, res: Response) => {
  try {
    const { name, email, password, role } = req.body;
    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const db = await getDb();
    const existing = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (existing) {
      return res.status(400).json({ error: 'Account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = 'usr_' + Math.random().toString(36).substring(2, 9);
    const userRole = role === 'ADMIN' ? 'ADMIN' : 'USER';

    await db.run(
      'INSERT INTO users (id, email, password, name, role) VALUES (?, ?, ?, ?, ?)',
      [userId, email, hashedPassword, name, userRole]
    );

    const token = jwt.sign({ id: userId, email, role: userRole, name }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      user: { id: userId, email, name, role: userRole },
      token,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Server error during registration' });
  }
});

app.post('/api/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const db = await getDb();
    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
      token,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Server error during login' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.user });
});

// ==========================================
// TRANSACTIONS & FRAUD DETECTION ENDPOINTS
// ==========================================

app.get('/api/transactions', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const transactions = await db.all(
      `SELECT t.*, fa.risk_score, fa.classification, fa.reasons as fraud_reasons, fa.id as alert_id, fa.status as alert_status
       FROM transactions t
       LEFT JOIN fraud_alerts fa ON t.id = fa.transaction_id
       WHERE t.user_id = ?
       ORDER BY t.date DESC, t.created_at DESC`,
      [userId]
    );

    const parsed = transactions.map((t) => ({
      ...t,
      fraud_reasons: t.fraud_reasons ? JSON.parse(t.fraud_reasons) : [],
    }));

    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/transactions', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const { title, amount, type, category, payment_method, merchant, description, location, date, time } = req.body;

    if (!title || amount === undefined || !type || !category || !payment_method) {
      return res.status(400).json({ error: 'Missing required transaction fields' });
    }

    const txId = 'tx_' + Math.random().toString(36).substring(2, 9);
    const txDate = date || new Date().toISOString().split('T')[0];
    const txMerchant = merchant || title;
    const txLocation = location || 'Domestic';

    // Insert transaction
    await db.run(
      `INSERT INTO transactions (id, user_id, title, amount, type, category, payment_method, merchant, description, location, date)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [txId, userId, title, parseFloat(amount), type, category, payment_method, txMerchant, description || '', txLocation, txDate]
    );

    // Get historical stats for AI Fraud evaluation
    const stats = await db.get(
      `SELECT AVG(amount) as avg_expense, MAX(amount) as max_expense, COUNT(*) as count
       FROM transactions WHERE user_id = ? AND type = 'EXPENSE'`,
      [userId]
    );

    const userHistory = {
      avgExpenseAmount: stats?.avg_expense || 100,
      maxExpenseAmount: stats?.max_expense || 500,
      frequentCategories: [],
      totalTransactionsCount: stats?.count || 0,
    };

    // Run Fraud Engine Analysis
    const fraudEval = evaluateFraudRisk(
      {
        amount: parseFloat(amount),
        type,
        category,
        paymentMethod: payment_method,
        merchant: txMerchant,
        location: txLocation,
        time: time || '14:30',
      },
      userHistory
    );

    // Save Fraud Alert record
    const alertId = 'fa_' + Math.random().toString(36).substring(2, 9);
    await db.run(
      `INSERT INTO fraud_alerts (id, transaction_id, user_id, risk_score, classification, reasons, status)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [alertId, txId, userId, fraudEval.riskScore, fraudEval.classification, JSON.stringify(fraudEval.reasons), 'PENDING']
    );

    // If suspicious or high risk, trigger notification
    if (fraudEval.classification !== 'SAFE') {
      const notifId = 'nt_' + Math.random().toString(36).substring(2, 9);
      const notifTitle = fraudEval.classification === 'HIGH_RISK' ? '🚨 High-Risk Fraud Alert' : '⚠️ Suspicious Activity Flagged';
      const notifMsg = `Transaction '${title}' ($${parseFloat(amount).toFixed(2)}) flagged with risk score ${fraudEval.riskScore}/100. ${fraudEval.reasons[0]}`;

      await db.run(
        `INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)`,
        [notifId, userId, notifTitle, notifMsg, 'FRAUD']
      );
    }

    // Check budget limits for expenses
    if (type === 'EXPENSE') {
      const budget = await db.get('SELECT * FROM budgets WHERE user_id = ? AND category = ?', [userId, category]);
      if (budget) {
        const spentObj = await db.get(
          `SELECT SUM(amount) as total FROM transactions WHERE user_id = ? AND category = ? AND type = 'EXPENSE'`,
          [userId, category]
        );
        const totalSpent = spentObj?.total || 0;
        if (totalSpent > budget.monthly_limit) {
          const bNotifId = 'nt_' + Math.random().toString(36).substring(2, 9);
          await db.run(
            `INSERT INTO notifications (id, user_id, title, message, type) VALUES (?, ?, ?, ?, ?)`,
            [bNotifId, userId, 'Budget Limit Exceeded', `You have exceeded your $${budget.monthly_limit.toFixed(2)} budget for ${category} (Spent: $${totalSpent.toFixed(2)}).`, 'BUDGET']
          );
        }
      }
    }

    const createdTx = await db.get('SELECT * FROM transactions WHERE id = ?', [txId]);
    res.status(201).json({
      ...createdTx,
      risk_score: fraudEval.riskScore,
      classification: fraudEval.classification,
      fraud_reasons: fraudEval.reasons,
      alert_id: alertId,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/transactions/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const { id } = req.params;

    const tx = await db.get('SELECT * FROM transactions WHERE id = ? AND user_id = ?', [id, userId]);
    if (!tx && req.user?.role !== 'ADMIN') {
      return res.status(404).json({ error: 'Transaction not found or access denied' });
    }

    await db.run('DELETE FROM transactions WHERE id = ?', [id]);
    res.json({ message: 'Transaction deleted successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// DASHBOARD & ANALYTICS ENDPOINTS
// ==========================================

app.get('/api/dashboard/overview', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;

    // Totals
    const incomeRow = await db.get(`SELECT SUM(amount) as total FROM transactions WHERE user_id = ? AND type = 'INCOME'`, [userId]);
    const expenseRow = await db.get(`SELECT SUM(amount) as total FROM transactions WHERE user_id = ? AND type = 'EXPENSE'`, [userId]);

    const totalIncome = incomeRow?.total || 0;
    const totalExpenses = expenseRow?.total || 0;
    const totalBalance = totalIncome - totalExpenses;
    const monthlySavings = Math.max(0, totalIncome - totalExpenses);

    // Budgets performance
    const budgets = await db.all(`SELECT * FROM budgets WHERE user_id = ?`, [userId]);
    let totalBudgetLimit = 0;
    let totalBudgetSpent = 0;
    let budgetsExceeded = 0;

    for (const b of budgets) {
      totalBudgetLimit += b.monthly_limit;
      const spentRow = await db.get(`SELECT SUM(amount) as total FROM transactions WHERE user_id = ? AND category = ? AND type = 'EXPENSE'`, [userId, b.category]);
      const spent = spentRow?.total || 0;
      totalBudgetSpent += spent;
      if (spent > b.monthly_limit) budgetsExceeded++;
    }

    const budgetUsagePercent = totalBudgetLimit > 0 ? Math.min(100, Math.round((totalBudgetSpent / totalBudgetLimit) * 100)) : 0;

    // Pending fraud alerts
    const alertsCount = await db.get(`SELECT COUNT(*) as count FROM fraud_alerts WHERE user_id = ? AND status = 'PENDING' AND classification != 'SAFE'`, [userId]);
    const fraudAlertsCount = alertsCount?.count || 0;

    // Financial Goals sum
    const goalsSum = await db.get(`SELECT SUM(current_amount) as total FROM goals WHERE user_id = ?`, [userId]);
    const totalSavings = (goalsSum?.total || 0) + monthlySavings;

    // Health Score
    const health = calculateFinancialHealthScore({
      monthlyIncome: totalIncome,
      monthlyExpenses: totalExpenses,
      totalSavings,
      budgetsExceededCount: budgetsExceeded,
      fraudAlertsCount,
    });

    // Recent Transactions
    const recentTx = await db.all(
      `SELECT t.*, fa.risk_score, fa.classification
       FROM transactions t
       LEFT JOIN fraud_alerts fa ON t.id = fa.transaction_id
       WHERE t.user_id = ?
       ORDER BY t.date DESC, t.created_at DESC LIMIT 5`,
      [userId]
    );

    // Spending Trends (Category breakdown)
    const categoryBreakdown = await db.all(
      `SELECT category, SUM(amount) as amount
       FROM transactions
       WHERE user_id = ? AND type = 'EXPENSE'
       GROUP BY category`,
      [userId]
    );

    res.json({
      summary: {
        totalBalance,
        totalIncome,
        totalExpenses,
        monthlySavings,
        budgetUsagePercent,
        totalBudgetLimit,
        totalBudgetSpent,
        fraudAlertsCount,
      },
      healthScore: health,
      recentTransactions: recentTx,
      categoryBreakdown,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// BUDGETS & GOALS ENDPOINTS
// ==========================================

app.get('/api/budgets', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const budgets = await db.all('SELECT * FROM budgets WHERE user_id = ?', [userId]);

    const result = [];
    for (const b of budgets) {
      const spentRow = await db.get(
        `SELECT SUM(amount) as total FROM transactions WHERE user_id = ? AND category = ? AND type = 'EXPENSE'`,
        [userId, b.category]
      );
      result.push({
        ...b,
        spent: spentRow?.total || 0,
      });
    }

    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/budgets', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const { category, monthly_limit } = req.body;

    if (!category || !monthly_limit) {
      return res.status(400).json({ error: 'Category and monthly_limit are required' });
    }

    const id = 'bgt_' + Math.random().toString(36).substring(2, 9);
    await db.run(
      `INSERT INTO budgets (id, user_id, category, monthly_limit) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, category) DO UPDATE SET monthly_limit = excluded.monthly_limit`,
      [id, userId, category, parseFloat(monthly_limit)]
    );

    res.json({ message: 'Budget saved successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/goals', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const goals = await db.all('SELECT * FROM goals WHERE user_id = ?', [userId]);
    res.json(goals);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/goals', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const { name, target_amount, current_amount, deadline, category } = req.body;

    if (!name || !target_amount || !deadline) {
      return res.status(400).json({ error: 'Name, target_amount, and deadline are required' });
    }

    const id = 'gol_' + Math.random().toString(36).substring(2, 9);
    await db.run(
      `INSERT INTO goals (id, user_id, name, target_amount, current_amount, deadline, category)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, name, parseFloat(target_amount), parseFloat(current_amount || 0), deadline, category || 'General']
    );

    res.status(201).json({ message: 'Goal created successfully' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/goals/:id/deposit', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const { id } = req.params;
    const { amount } = req.body;

    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: 'Valid deposit amount required' });
    }

    await db.run(
      'UPDATE goals SET current_amount = current_amount + ? WHERE id = ? AND user_id = ?',
      [parseFloat(amount), id, userId]
    );

    res.json({ message: 'Deposit recorded to savings goal' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// FRAUD ALERTS & NOTIFICATIONS
// ==========================================

app.get('/api/fraud/alerts', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;

    const alerts = await db.all(
      `SELECT fa.*, t.title as tx_title, t.amount as tx_amount, t.merchant, t.location, t.date, t.payment_method
       FROM fraud_alerts fa
       JOIN transactions t ON fa.transaction_id = t.id
       WHERE fa.user_id = ?
       ORDER BY fa.created_at DESC`,
      [userId]
    );

    const parsed = alerts.map((a) => ({
      ...a,
      reasons: JSON.parse(a.reasons || '[]'),
    }));

    res.json(parsed);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/fraud/alerts/:id', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const { id } = req.params;
    const { status } = req.body; // 'ACKNOWLEDGED', 'RESOLVED', 'FALSE_POSITIVE'

    await db.run('UPDATE fraud_alerts SET status = ? WHERE id = ?', [status, id]);
    res.json({ message: 'Alert status updated' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/notifications', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const notifs = await db.all('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [userId]);
    res.json(notifs);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/notifications/read', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    await db.run('UPDATE notifications SET is_read = 1 WHERE user_id = ?', [userId]);
    res.json({ message: 'All notifications marked as read' });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// AI ASSISTANT CHATBOT & INSIGHTS
// ==========================================

app.post('/api/ai/chat', authenticateToken, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();
    const userId = req.user!.id;
    const { message } = req.body;

    if (!message) return res.status(400).json({ error: 'Message query required' });

    // Gather user state for context-aware responses
    const incomeRow = await db.get(`SELECT SUM(amount) as total FROM transactions WHERE user_id = ? AND type = 'INCOME'`, [userId]);
    const expenseRow = await db.get(`SELECT SUM(amount) as total FROM transactions WHERE user_id = ? AND type = 'EXPENSE'`, [userId]);

    const totalIncome = incomeRow?.total || 0;
    const totalExpenses = expenseRow?.total || 0;

    const topCategoryRow = await db.get(
      `SELECT category, SUM(amount) as total FROM transactions WHERE user_id = ? AND type = 'EXPENSE' GROUP BY category ORDER BY total DESC LIMIT 1`,
      [userId]
    );

    const flaggedAlert = await db.get(
      `SELECT fa.*, t.title FROM fraud_alerts fa JOIN transactions t ON fa.transaction_id = t.id WHERE fa.user_id = ? AND fa.classification = 'HIGH_RISK' ORDER BY fa.created_at DESC LIMIT 1`,
      [userId]
    );

    const goals = await db.all('SELECT * FROM goals WHERE user_id = ?', [userId]);

    const lowerQuery = message.toLowerCase();
    let reply = '';

    if (lowerQuery.includes('where am i spending') || lowerQuery.includes('most spending') || lowerQuery.includes('highest expense')) {
      if (topCategoryRow) {
        reply = `Based on your transaction records, your highest spending category is **${topCategoryRow.category}**, with a total of **$${topCategoryRow.total.toFixed(2)}** spent.`;
      } else {
        reply = `You don't have enough recorded expense transactions yet to determine your top spending category.`;
      }
    } else if (lowerQuery.includes('save more') || lowerQuery.includes('how to save') || lowerQuery.includes('saving tips')) {
      reply = `Here are 3 tailored recommendations for your profile:\n\n1. **Cut Shopping Overages**: Your Shopping & Electronics spend has exceeded budget guidelines by $99.99.\n2. **Automate Goal Transfers**: Put 15% of your $${totalIncome.toLocaleString()} monthly income straight into your Emergency Fund on paydays.\n3. **Review Flagged Transactions**: Resolving high-risk authorizations prevents potential fraudulent charges.`;
    } else if (lowerQuery.includes('flagged') || lowerQuery.includes('suspicious') || lowerQuery.includes('why was this transaction')) {
      if (flaggedAlert) {
        const reasons = JSON.parse(flaggedAlert.reasons || '[]');
        reply = `Your transaction **"${flaggedAlert.title}"** was assigned a Fraud Risk Score of **${flaggedAlert.risk_score}/100** (${flaggedAlert.classification}) due to:\n\n` +
          reasons.map((r: string) => `• ${r}`).join('\n');
      } else {
        reply = `You currently have no high-risk flagged transactions. All recent activity matches safe security profiles!`;
      }
    } else if (lowerQuery.includes('safely spend') || lowerQuery.includes('budget left') || lowerQuery.includes('how much can i spend')) {
      const remaining = Math.max(0, totalIncome - totalExpenses);
      reply = `You have earned **$${totalIncome.toFixed(2)}** and spent **$${totalExpenses.toFixed(2)}** so far. Your safe remaining expenditure pool for this period is **$${remaining.toFixed(2)}** while maintaining net neutral cashflow.`;
    } else if (lowerQuery.includes('reach my goal') || lowerQuery.includes('goals faster')) {
      if (goals.length > 0) {
        const mainGoal = goals[0];
        const needed = mainGoal.target_amount - mainGoal.current_amount;
        reply = `To hit your goal **"${mainGoal.name}"** ($${mainGoal.target_amount.toLocaleString()}) by ${mainGoal.deadline}, you need **$${needed.toFixed(2)}** more. Contributing an additional **$${(needed / 4).toFixed(2)}** per month will reach it ahead of schedule!`;
      } else {
        reply = `You haven't set up any active savings goals yet. Create a goal in the Goals dashboard to receive tailored progress tracking!`;
      }
    } else {
      reply = `I analyzed your portfolio ($${totalIncome.toFixed(2)} Income / $${totalExpenses.toFixed(2)} Expenses). How can I assist you with budget discipline, transaction safety analysis, or savings strategies today?`;
    }

    res.json({ reply });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// ADMINISTRATOR DASHBOARD & CONTROL
// ==========================================

app.get('/api/admin/metrics', authenticateToken, requireAdmin, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const db = await getDb();

    const usersCount = await db.get('SELECT COUNT(*) as count FROM users');
    const txCount = await db.get('SELECT COUNT(*) as count FROM transactions');
    const totalVolume = await db.get('SELECT SUM(amount) as volume FROM transactions');
    const fraudAlertsCount = await db.get("SELECT COUNT(*) as count FROM fraud_alerts WHERE classification != 'SAFE'");
    const highRiskCount = await db.get("SELECT COUNT(*) as count FROM fraud_alerts WHERE classification = 'HIGH_RISK'");

    const recentUsers = await db.all('SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC LIMIT 10');
    const allFraudAlerts = await db.all(
      `SELECT fa.*, u.email as user_email, u.name as user_name, t.title as tx_title, t.amount as tx_amount, t.merchant
       FROM fraud_alerts fa
       JOIN users u ON fa.user_id = u.id
       JOIN transactions t ON fa.transaction_id = t.id
       ORDER BY fa.risk_score DESC, fa.created_at DESC`
    );

    const parsedAlerts = allFraudAlerts.map((a) => ({
      ...a,
      reasons: JSON.parse(a.reasons || '[]'),
    }));

    res.json({
      stats: {
        totalUsers: usersCount?.count || 0,
        totalTransactions: txCount?.count || 0,
        totalVolume: totalVolume?.volume || 0,
        totalSuspiciousAlerts: fraudAlertsCount?.count || 0,
        highRiskAlerts: highRiskCount?.count || 0,
      },
      users: recentUsers,
      fraudAlerts: parsedAlerts,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`FinGuard AI Server running on http://localhost:${PORT}`);
});
