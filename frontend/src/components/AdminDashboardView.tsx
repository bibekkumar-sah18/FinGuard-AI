import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  Search,
  AlertTriangle,
  DollarSign
} from 'lucide-react';
import type { AdminMetrics } from '../types';

interface AdminDashboardViewProps {
  data: AdminMetrics | null;
  currentTab: string;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({ data, currentTab }) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!data) {
    return (
      <div className="p-8 flex items-center justify-center min-h-[60vh]">
        <div className="w-8 h-8 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin" />
      </div>
    );
  }

  const { stats, users, fraudAlerts } = data;

  const filteredUsers = users.filter(
    (u) => u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-300">
      <div className="bg-gradient-to-r from-purple-900/40 via-indigo-900/30 to-blue-900/30 border border-purple-500/20 rounded-2xl p-6 shadow-xl flex items-center justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-purple-500/10 border border-purple-500/20 rounded-full text-purple-400 text-xs font-semibold mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Administrator Security Command Center</span>
          </div>
          <h2 className="text-2xl font-bold text-white tracking-tight">FinGuard System Telemetry & User Governance</h2>
          <p className="text-sm text-gray-400">Monitor overall volume, user accounts, threat flag statistics, and automated alert activity.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Registered Users</span>
            <div className="p-2.5 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white">{stats.totalUsers}</p>
          <span className="text-xs text-gray-400 mt-2 block">Active user credentials</span>
        </div>

        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Total Volume Processed</span>
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white">${stats.totalVolume.toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
          <span className="text-xs text-gray-400 mt-2 block">System-wide transactions</span>
        </div>

        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Suspicious Activity Count</span>
            <div className="p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white">{stats.totalSuspiciousAlerts}</p>
          <span className="text-xs text-gray-400 mt-2 block">Triggered risk warnings</span>
        </div>

        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">High Risk Alerts</span>
            <div className="p-2.5 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400">
              <AlertTriangle className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-extrabold text-white">{stats.highRiskAlerts}</p>
          <span className="text-xs text-red-400 mt-2 block font-medium">Critical flags requiring review</span>
        </div>
      </div>

      {(currentTab === 'admin-dashboard' || currentTab === 'admin-users') && (
        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-purple-400" />
                User Management Directory
              </h3>
              <p className="text-xs text-gray-400">All registered user accounts and system permissions.</p>
            </div>

            <div className="relative w-64">
              <Search className="w-4 h-4 absolute left-3 top-3 text-gray-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search users..."
                className="w-full bg-gray-900 border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-gray-900/50 text-gray-400 text-xs font-semibold uppercase tracking-wider border-b border-white/10">
                <tr>
                  <th className="px-4 py-3">User ID</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email Address</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Joined Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 text-xs font-mono text-gray-400">{u.id}</td>
                    <td className="px-4 py-3 font-semibold text-white">{u.name}</td>
                    <td className="px-4 py-3 text-xs text-gray-300">{u.email}</td>
                    <td className="px-4 py-3 text-xs font-bold">
                      <span className={`px-2.5 py-0.5 rounded-full ${
                        u.role === 'ADMIN' ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30' : 'bg-blue-500/20 text-blue-400'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400">{u.created_at ? new Date(u.created_at).toLocaleDateString() : 'Active'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {(currentTab === 'admin-dashboard' || currentTab === 'admin-fraud') && (
        <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-red-400" />
              Global Fraud Alert Log
            </h3>
            <p className="text-xs text-gray-400">Live security queue for high and medium risk financial transactions across all accounts.</p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-gray-900/50 text-gray-400 text-xs font-semibold uppercase tracking-wider border-b border-white/10">
                <tr>
                  <th className="px-4 py-3">Account User</th>
                  <th className="px-4 py-3">Transaction</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Risk Score</th>
                  <th className="px-4 py-3">Classification</th>
                  <th className="px-4 py-3">Primary Risk Reasons</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {fraudAlerts.map((fa) => (
                  <tr key={fa.id} className="hover:bg-white/5 transition-colors">
                    <td className="px-4 py-3 text-xs text-white">
                      <div>
                        <p className="font-semibold">{fa.user_name}</p>
                        <span className="text-[11px] text-gray-400">{fa.user_email}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-white">{fa.tx_title}</td>
                    <td className="px-4 py-3 text-xs font-extrabold text-white">${fa.tx_amount?.toFixed(2)}</td>
                    <td className="px-4 py-3 text-xs font-extrabold text-red-400">{fa.risk_score}/100</td>
                    <td className="px-4 py-3 text-xs">
                      <span className={`px-2.5 py-0.5 rounded-full font-bold ${
                        fa.classification === 'HIGH_RISK' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-amber-500/20 text-amber-400'
                      }`}>
                        {fa.classification}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-400 max-w-xs truncate">
                      {fa.reasons[0] || 'Behavioral variance'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
