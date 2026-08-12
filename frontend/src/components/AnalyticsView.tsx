import React, { useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart as RePieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { BarChart3, ShieldAlert, PieChart as PieIcon, Calendar } from 'lucide-react';
import type { Transaction } from '../types';

interface AnalyticsViewProps {
  transactions: Transaction[];
}

const COLORS = ['#3b82f6', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#6366f1', '#14b8a6'];

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ transactions }) => {
  const [timeRange, setTimeRange] = useState('ALL');

  const categoryMap: { [key: string]: number } = {};
  transactions
    .filter((t) => t.type === 'EXPENSE')
    .forEach((t) => {
      categoryMap[t.category] = (categoryMap[t.category] || 0) + t.amount;
    });

  const pieData = Object.keys(categoryMap).map((cat) => ({
    name: cat,
    value: categoryMap[cat],
  }));

  const dateMap: { [date: string]: { date: string; Income: number; Expense: number } } = {};

  transactions.forEach((t) => {
    if (!dateMap[t.date]) {
      dateMap[t.date] = { date: t.date, Income: 0, Expense: 0 };
    }
    if (t.type === 'INCOME') {
      dateMap[t.date].Income += t.amount;
    } else {
      dateMap[t.date].Expense += t.amount;
    }
  });

  const chartData = Object.values(dateMap).sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  const safeCount = transactions.filter((t) => !t.classification || t.classification === 'SAFE').length;
  const suspiciousCount = transactions.filter((t) => t.classification === 'SUSPICIOUS').length;
  const highRiskCount = transactions.filter((t) => t.classification === 'HIGH_RISK').length;

  const fraudDistribution = [
    { name: 'Safe', count: safeCount, color: '#10b981' },
    { name: 'Suspicious', count: suspiciousCount, color: '#f59e0b' },
    { name: 'High-Risk Flags', count: highRiskCount, color: '#ef4444' },
  ];

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">Interactive Financial Analytics</h2>
          <p className="text-sm text-gray-400">Deep-dive visual reports covering income, expenditure, category density, and security metrics.</p>
        </div>

        <div className="flex items-center gap-2 bg-[#111827] border border-white/10 p-1.5 rounded-xl">
          <Calendar className="w-4 h-4 text-gray-400 ml-2" />
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="bg-transparent text-xs text-white focus:outline-none pr-2 font-medium"
          >
            <option value="ALL">All Time</option>
            <option value="30">Last 30 Days</option>
            <option value="7">Last 7 Days</option>
          </select>
        </div>
      </div>

      <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-blue-400" />
              Cash Flow: Income vs Outgoing Expenses
            </h3>
            <p className="text-xs text-gray-400">Chronological transaction flow over time.</p>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
              <YAxis stroke="#9ca3af" fontSize={12} />
              <Tooltip
                contentStyle={{ backgroundColor: '#1f293d', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
              />
              <Legend wrapperStyle={{ paddingTop: '10px' }} />
              <Bar dataKey="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Expense" fill="#f43f5e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-2">
              <PieIcon className="w-5 h-5 text-purple-400" />
              Category Expense Density
            </h3>
            <p className="text-xs text-gray-400 mb-4">Proportionate breakdown of expense categories.</p>

            <div className="h-64 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={85}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#1f293d', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '12px', color: '#fff' }}
                  />
                </RePieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-4 pt-4 border-t border-white/10 text-xs">
            {pieData.map((item, idx) => (
              <div key={item.name} className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                <span className="text-gray-300 truncate">{item.name}: ${item.value.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-2">
              <ShieldAlert className="w-5 h-5 text-red-400" />
              Fraud Security Metrics
            </h3>
            <p className="text-xs text-gray-400 mb-6">Distribution of transactions by automated security rating.</p>

            <div className="space-y-4">
              {fraudDistribution.map((item) => (
                <div key={item.name} className="space-y-1.5">
                  <div className="flex justify-between text-xs font-medium">
                    <span className="text-gray-300">{item.name}</span>
                    <span className="text-white font-bold">{item.count} Transactions</span>
                  </div>
                  <div className="w-full bg-gray-800 h-3 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${transactions.length > 0 ? (item.count / transactions.length) * 100 : 0}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 p-4 bg-gray-900/60 border border-white/5 rounded-xl text-xs text-gray-400">
            <p className="font-semibold text-white mb-1">AI Engine Risk Summary:</p>
            <p>
              {highRiskCount > 0
                ? `${highRiskCount} high-risk flags detected requiring user acknowledgment.`
                : 'All processed transactions fall within authorized, typical behavioral boundaries.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
