export interface User {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN';
  created_at?: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  title: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  payment_method: string;
  merchant: string;
  description?: string;
  location: string;
  date: string;
  created_at: string;
  risk_score?: number;
  classification?: 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK';
  fraud_reasons?: string[];
  alert_id?: string;
  alert_status?: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category: string;
  monthly_limit: number;
  spent: number;
}

export interface Goal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  deadline: string;
  category: string;
}

export interface FraudAlert {
  id: string;
  transaction_id: string;
  user_id: string;
  risk_score: number;
  classification: 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK';
  reasons: string[];
  status: 'PENDING' | 'ACKNOWLEDGED' | 'RESOLVED' | 'FALSE_POSITIVE';
  created_at: string;
  tx_title?: string;
  tx_amount?: number;
  merchant?: string;
  location?: string;
  date?: string;
  payment_method?: string;
  user_email?: string;
  user_name?: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: 'FRAUD' | 'BUDGET' | 'GOAL' | 'INSIGHT' | 'SYSTEM';
  is_read: number;
  created_at: string;
}

export interface DashboardOverview {
  summary: {
    totalBalance: number;
    totalIncome: number;
    totalExpenses: number;
    monthlySavings: number;
    budgetUsagePercent: number;
    totalBudgetLimit: number;
    totalBudgetSpent: number;
    fraudAlertsCount: number;
  };
  healthScore: {
    score: number;
    rating: string;
    summary: string;
    suggestions: string[];
  };
  recentTransactions: Transaction[];
  categoryBreakdown: { category: string; amount: number }[];
}

export interface AdminMetrics {
  stats: {
    totalUsers: number;
    totalTransactions: number;
    totalVolume: number;
    totalSuspiciousAlerts: number;
    highRiskAlerts: number;
  };
  users: User[];
  fraudAlerts: FraudAlert[];
}
