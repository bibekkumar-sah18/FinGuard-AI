import React from 'react';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  PieChart,
  ShieldCheck,
  Sparkles,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Lightbulb
} from 'lucide-react';
import type { DashboardOverview } from '../types';

interface UserDashboardViewProps {
  data: DashboardOverview | null;
  onOpenAddModal: () => void;
  onNavigateToTab: (tab: string) => void;
}

export const UserDashboardView: React.FC<UserDashboardViewProps> = ({
  data,
  onOpenAddModal,
  onNavigateToTab,
}) => {
  if (!data) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-blue-500/30 border-t-blue-500 rounded-full animate-spin" />
      </div>
    );
  }

  const { summary, healthScore, recentTransactions } = data;

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-blue-900/30 via-indigo-900/20 to-purple-900/30 border border-white/10 rounded-2xl p-6 relative overflow-hidden">
        <div className="space-y-1 z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded-full text-blue-400 text-xs font-semibold mb-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Real-time Protection Enabled</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Financial Overview & Risk Monitoring</h2>
          <p className="text-sm text-gray-400">Track balance, budget limits, dynamic health score, and automated threat signals.</p>
        </div>

        <div className="flex items-center gap-3 z-10">
          <button
            onClick={onOpenAddModal}
            className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#111827]/80 border border-white/10 rounded-2xl p-5 shadow-xl relative overflow-hidden group hover:border-white/20 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Net Balance</span>
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white tracking-tight">${summary.totalBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-emerald-400 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Real-time aggregated portfolio balance</span>
          </div>
        </div>

        <div className="bg-[#111827]/80 border border-white/10 rounded-2xl p-5 shadow-xl relative overflow-hidden group hover:border-white/20 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Income</span>
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white tracking-tight">${summary.totalIncome.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-emerald-400 font-medium">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>Active income & cash inflows</span>
          </div>
        </div>

        <div className="bg-[#111827]/80 border border-white/10 rounded-2xl p-5 shadow-xl relative overflow-hidden group hover:border-white/20 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Expenses</span>
            <div className="p-2.5 bg-rose-500/10 border border-rose-500/20 rounded-xl text-rose-400">
              <TrendingDown className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white tracking-tight">${summary.totalExpenses.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <div className="mt-3 flex items-center gap-2 text-xs text-rose-400 font-medium">
            <ArrowDownRight className="w-3.5 h-3.5" />
            <span>Monthly outgoing payments</span>
          </div>
        </div>

        <div className="bg-[#111827]/80 border border-white/10 rounded-2xl p-5 shadow-xl relative overflow-hidden group hover:border-white/20 transition-all">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Budget Utilization</span>
            <div className="p-2.5 bg-purple-500/10 border border-purple-500/20 rounded-xl text-purple-400">
              <PieChart className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white tracking-tight">{summary.budgetUsagePercent}%</p>
          <div className="w-full bg-gray-800 h-2 rounded-full mt-3 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                summary.budgetUsagePercent > 100 ? 'bg-red-500' : summary.budgetUsagePercent > 80 ? 'bg-amber-500' : 'bg-purple-500'
              }`}
              style={{ width: `${Math.min(100, summary.budgetUsagePercent)}%` }}
            />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-400" />
                Financial Health Score
              </h3>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                healthScore.score >= 80 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                healthScore.score >= 60 ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' :
                'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}>
                {healthScore.rating}
              </span>
            </div>

            <div className="flex flex-col items-center justify-center my-4">
              <div className="relative w-36 h-36 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-gray-800"
                    strokeWidth="3.5"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path
                    className={healthScore.score >= 80 ? 'text-emerald-500' : healthScore.score >= 60 ? 'text-blue-500' : 'text-amber-500'}
                    strokeDasharray={`${healthScore.score}, 100`}
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    stroke="currentColor"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className="absolute flex flex-col items-center">
                  <span className="text-4xl font-black text-white">{healthScore.score}</span>
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 font-semibold">Out of 100</span>
                </div>
              </div>
            </div>

            <p className="text-xs text-gray-300 leading-relaxed text-center mb-4">{healthScore.summary}</p>
          </div>

          <button
            onClick={() => onNavigateToTab('analytics')}
            className="w-full py-2 bg-gray-900 hover:bg-gray-800 border border-white/10 text-xs text-blue-400 font-semibold rounded-xl transition-all text-center"
          >
            View Detailed Diagnostics
          </button>
        </div>

        <div className="lg:col-span-2 bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Lightbulb className="w-5 h-5 text-amber-400" />
                AI Generated Financial Advice
              </h3>
              <span className="text-xs text-gray-400 font-medium">Updated 5m ago</span>
            </div>

            <div className="space-y-3">
              {healthScore.suggestions.length === 0 ? (
                <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-emerald-300">Optimal Financial Discipline</p>
                    <p className="text-xs text-emerald-400/80">Your spending habits, budget allocation, and savings targets are in prime alignment. Keep up the high savings momentum!</p>
                  </div>
                </div>
              ) : (
                healthScore.suggestions.map((suggestion, idx) => (
                  <div key={idx} className="p-3.5 bg-gray-900/60 border border-white/5 rounded-xl flex items-start gap-3">
                    <Sparkles className="w-4 h-4 text-purple-400 shrink-0 mt-0.5" />
                    <p className="text-xs text-gray-300 leading-relaxed">{suggestion}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
            <span className="text-xs text-gray-400">Need customized financial guidance?</span>
            <button
              onClick={() => onNavigateToTab('ai-assistant')}
              className="text-xs text-purple-400 hover:text-purple-300 font-semibold flex items-center gap-1"
            >
              <span>Chat with AI Assistant</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-bold text-white">Recent Transactions & Fraud Signals</h3>
            <p className="text-xs text-gray-400">Real-time threat engine analysis for every incoming & outgoing record.</p>
          </div>
          <button
            onClick={() => onNavigateToTab('transactions')}
            className="text-xs text-blue-400 hover:text-blue-300 font-semibold"
          >
            View All ({recentTransactions.length})
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-900/50 text-gray-400 text-xs font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3 rounded-l-xl">Transaction</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Payment Method</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3 rounded-r-xl">Fraud Risk Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {recentTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-4 py-3.5 font-semibold text-white">
                    <div>
                      <p>{tx.title}</p>
                      <span className="text-[11px] text-gray-400 font-normal">{tx.merchant}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-xs text-gray-400">{tx.category}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-400">{tx.payment_method}</td>
                  <td className="px-4 py-3.5 text-xs text-gray-400">{tx.date}</td>
                  <td className={`px-4 py-3.5 font-extrabold ${tx.type === 'INCOME' ? 'text-emerald-400' : 'text-white'}`}>
                    {tx.type === 'INCOME' ? '+' : '-'}${tx.amount.toFixed(2)}
                  </td>
                  <td className="px-4 py-3.5">
                    {tx.classification === 'HIGH_RISK' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold rounded-full">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>High Risk ({tx.risk_score})</span>
                      </span>
                    ) : tx.classification === 'SUSPICIOUS' ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold rounded-full">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Suspicious ({tx.risk_score})</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold rounded-full">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>Safe</span>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
