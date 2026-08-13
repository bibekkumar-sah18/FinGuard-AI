export interface TransactionInput {
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  category: string;
  paymentMethod: string;
  merchant: string;
  location?: string;
  time?: string; // HH:mm
}

export interface UserHistory {
  avgExpenseAmount: number;
  maxExpenseAmount: number;
  frequentCategories: string[];
  totalTransactionsCount: number;
}

export interface FraudAnalysisResult {
  riskScore: number; // 0 to 100
  classification: 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK';
  reasons: string[];
}

export function evaluateFraudRisk(
  tx: TransactionInput,
  history: UserHistory
): FraudAnalysisResult {
  let score = 5; // Base line safety score 
  const reasons: string[] = [];

  // Income transactions are usually safe unless extremely large and unusual
  if (tx.type === 'INCOME') {
    if (tx.amount > 50000) {
      score += 25;
      reasons.push(`Unusually high income credit amount ($${tx.amount.toLocaleString()})`);
    } else {
      reasons.push('Income transaction verified');
    }

    return {
      riskScore: Math.min(100, Math.max(0, score)),
      classification: score >= 70 ? 'HIGH_RISK' : score >= 35 ? 'SUSPICIOUS' : 'SAFE',
      reasons,
    };
  }

  // --- Expense Rule 1: Amount Deviation ---
  const avgAmount = history.avgExpenseAmount > 0 ? history.avgExpenseAmount : 150;
  const ratio = tx.amount / avgAmount;

  if (ratio > 10) {
    score += 45;
    reasons.push(`Extreme amount anomaly: $${tx.amount.toLocaleString()} is ${Math.round(ratio * 100)}% above your average expense ($${avgAmount.toFixed(2)})`);
  } else if (ratio > 4) {
    score += 25;
    reasons.push(`High amount variation: $${tx.amount.toLocaleString()} is significantly higher than your typical $${avgAmount.toFixed(2)} average`);
  } else if (tx.amount > 3000) {
    score += 15;
    reasons.push(`Single high-value purchase ($${tx.amount.toLocaleString()})`);
  }

  // --- Expense Rule 2: Payment Method Anomaly ---
  const highRiskMethods = ['Crypto Transfer', 'International Wire', 'Gift Card', 'P2P Anonymous'];
  if (highRiskMethods.some((m) => tx.paymentMethod.toLowerCase().includes(m.toLowerCase()))) {
    score += 20;
    reasons.push(`Payment method '${tx.paymentMethod}' carries an elevated security risk profile`);
  }

  // --- Expense Rule 3: Location / IP Anomaly ---
  if (tx.location && (tx.location.toLowerCase().includes('international') || tx.location.toLowerCase().includes('foreign') || tx.location.toLowerCase().includes('proxy') || tx.location.toLowerCase().includes('vpn'))) {
    score += 25;
    reasons.push(`Geographic / Location anomaly detected: Transaction originated from '${tx.location}'`);
  }

  // --- Expense Rule 4: Time Anomaly (Night / Off-peak) ---
  if (tx.time) {
    const hour = parseInt(tx.time.split(':')[0], 10);
    if (!isNaN(hour) && (hour >= 1 && hour <= 4)) {
      score += 15;
      reasons.push(`Off-peak execution window (${tx.time}): Transactions between 1 AM - 4 AM present higher statistical fraud risk`);
    }
  }

  // --- Expense Rule 5: New Merchant & Category Risk ---
  const riskCategories = ['Crypto / Investment', 'Gambling', 'Luxury Goods', 'Wire Service', 'Uncategorized Online'];
  if (riskCategories.some((c) => tx.category.toLowerCase().includes(c.toLowerCase()))) {
    score += 15;
    reasons.push(`Category '${tx.category}' matches heightened financial vulnerability flags`);
  }

  // Determine classification
  let classification: 'SAFE' | 'SUSPICIOUS' | 'HIGH_RISK' = 'SAFE';
  if (score >= 70) {
    classification = 'HIGH_RISK';
  } else if (score >= 35) {
    classification = 'SUSPICIOUS';
  }

  if (reasons.length === 0) {
    reasons.push('Transaction matches typical user spending behavior');
  }

  return {
    riskScore: Math.min(100, Math.max(0, score)),
    classification,
    reasons,
  };
}

export function calculateFinancialHealthScore(metrics: {
  monthlyIncome: number;
  monthlyExpenses: number;
  totalSavings: number;
  budgetsExceededCount: number;
  fraudAlertsCount: number;
}): { score: number; rating: string; summary: string; suggestions: string[] } {
  const { monthlyIncome, monthlyExpenses, totalSavings, budgetsExceededCount, fraudAlertsCount } = metrics;
  
  let score = 70; // Base score
  const suggestions: string[] = [];

  // 1. Savings Rate Check
  const netSavings = monthlyIncome - monthlyExpenses;
  const savingsRate = monthlyIncome > 0 ? (netSavings / monthlyIncome) * 100 : 0;

  if (savingsRate >= 30) {
    score += 15;
  } else if (savingsRate >= 15) {
    score += 8;
  } else if (savingsRate < 0) {
    score -= 20;
    suggestions.push('Expenses exceed total monthly income. Prioritize cutting non-essential subscriptions and dining out.');
  } else {
    score -= 5;
    suggestions.push('Savings rate is below the recommended 20% rule. Consider setting up automated transfers to goals.');
  }

  // 2. Budget Discipline
  if (budgetsExceededCount === 0) {
    score += 10;
  } else {
    score -= budgetsExceededCount * 5;
    suggestions.push(`You have exceeded ${budgetsExceededCount} budget limit(s) this month. Review high-spend categories.`);
  }

  // 3. Emergency Buffer Check
  if (monthlyExpenses > 0) {
    const monthsBuffer = totalSavings / monthlyExpenses;
    if (monthsBuffer >= 3) {
      score += 10;
    } else {
      suggestions.push(`Current savings cover ${monthsBuffer.toFixed(1)} months of expenses. Aim for at least 3-6 months in an emergency fund.`);
    }
  }

  // 4. Security Health
  if (fraudAlertsCount > 0) {
    score -= fraudAlertsCount * 4;
    suggestions.push(`Review and resolve ${fraudAlertsCount} pending fraud alerts to protect your account integrity.`);
  }

  const finalScore = Math.min(100, Math.max(0, Math.round(score)));

  let rating = 'Fair';
  if (finalScore >= 85) rating = 'Excellent';
  else if (finalScore >= 70) rating = 'Good';
  else if (finalScore >= 50) rating = 'Fair';
  else rating = 'Needs Attention';

  const summary = `Your Financial Health Score is ${finalScore}/100 (${rating}). Based on a net savings rate of ${savingsRate.toFixed(1)}% and active budget management.`;

  return {
    score: finalScore,
    rating,
    summary,
    suggestions,
  };
}
