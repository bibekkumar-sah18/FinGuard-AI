import React, { useState } from 'react';
import { Plus, AlertCircle, CheckCircle2 } from 'lucide-react';
import type { Budget } from '../types';

interface BudgetsViewProps {
  budgets: Budget[];
  onSaveBudget: (category: string, limit: number) => Promise<void>;
}

export const BudgetsView: React.FC<BudgetsViewProps> = ({ budgets, onSaveBudget }) => {
  const [showModal, setShowModal] = useState(false);
  const [category, setCategory] = useState('Shopping');
  const [limit, setLimit] = useState('');
  const [loading, setLoading] = useState(false);

  const categories = [
    'Shopping',
    'Food & Dining',
    'Bills & Utilities',
    'Entertainment',
    'Travel',
    'Health & Wellness',
    'Education',
    'Other'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!limit || parseFloat(limit) <= 0) return;

    setLoading(true);
    try {
      await onSaveBudget(category, parseFloat(limit));
      setShowModal(false);
      setLimit('');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-8 space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Budget Discipline & Allocations</h2>
          <p className="text-sm text-gray-400">Establish category spending caps and receive automated limit warnings.</p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-semibold text-sm rounded-xl shadow-lg shadow-blue-500/20 flex items-center gap-2 transition-all self-start"
        >
          <Plus className="w-4 h-4" />
          <span>Set Budget Limit</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {budgets.map((b) => {
          const usage = b.monthly_limit > 0 ? (b.spent / b.monthly_limit) * 100 : 0;
          const isExceeded = b.spent > b.monthly_limit;
          const isWarning = usage >= 80 && !isExceeded;

          return (
            <div
              key={b.id}
              className={`bg-[#111827]/90 border rounded-2xl p-6 shadow-xl relative overflow-hidden transition-all ${
                isExceeded
                  ? 'border-red-500/40 bg-gradient-to-b from-red-950/20 to-transparent'
                  : isWarning
                  ? 'border-amber-500/40'
                  : 'border-white/10'
              }`}
            >
              <div className="flex items-center justify-between mb-4">
                <span className="text-base font-bold text-white">{b.category}</span>
                {isExceeded ? (
                  <span className="px-2.5 py-1 bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-bold rounded-full flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Exceeded
                  </span>
                ) : isWarning ? (
                  <span className="px-2.5 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-bold rounded-full flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> Warning (80%)
                  </span>
                ) : (
                  <span className="px-2.5 py-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold rounded-full flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> On Track
                  </span>
                )}
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-xs">
                  <span className="text-gray-400">Spent: ${b.spent.toFixed(2)}</span>
                  <span className="text-gray-300 font-semibold">Limit: ${b.monthly_limit.toFixed(2)}</span>
                </div>

                <div className="w-full bg-gray-800 h-3 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isExceeded ? 'bg-red-500' : isWarning ? 'bg-amber-500' : 'bg-blue-500'
                    }`}
                    style={{ width: `${Math.min(100, usage)}%` }}
                  />
                </div>
              </div>

              <div className="text-xs text-gray-400 flex items-center justify-between">
                <span>{usage.toFixed(1)}% Used</span>
                <span>
                  {isExceeded
                    ? `$${(b.spent - b.monthly_limit).toFixed(2)} Over Limit`
                    : `$${(b.monthly_limit - b.spent).toFixed(2)} Remaining`}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#111827] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <h3 className="text-xl font-bold text-white">Set Category Budget Limit</h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-gray-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-400 mb-1">Monthly Spending Limit ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  placeholder="e.g. 500.00"
                  className="w-full bg-gray-900 border border-white/10 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 bg-gray-800 text-gray-300 font-semibold text-xs rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-blue-500/20"
                >
                  {loading ? 'Saving...' : 'Set Budget'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
