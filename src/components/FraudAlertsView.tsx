import React, { useState } from 'react';
import { ShieldAlert, AlertTriangle, ShieldCheck, Info } from 'lucide-react';
import type { FraudAlert } from '../types';

interface FraudAlertsViewProps {
  alerts: FraudAlert[];
  onUpdateAlertStatus: (id: string, status: string) => Promise<void>;
}

export const FraudAlertsView: React.FC<FraudAlertsViewProps> = ({ alerts, onUpdateAlertStatus }) => {
  const [selectedFilter, setSelectedFilter] = useState<string>('ALL');

  const filteredAlerts = alerts.filter((a) => {
    if (selectedFilter === 'ALL') return true;
    if (selectedFilter === 'PENDING') return a.status === 'PENDING';
    if (selectedFilter === 'HIGH_RISK') return a.classification === 'HIGH_RISK';
    return true;
  });

  return (
    <div className="p-8 space-y-6 animate-in fade-in duration-300">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldAlert className="w-6 h-6 text-red-500" />
            AI Fraud Detection & Risk Alerts
          </h2>
          <p className="text-sm text-gray-400">Review flagged suspicious activities, high-risk scoring reasons, and manage authorization decisions.</p>
        </div>

        <div className="flex bg-[#111827] border border-white/10 p-1 rounded-xl">
          <button
            onClick={() => setSelectedFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              selectedFilter === 'ALL' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            All Alerts ({alerts.length})
          </button>
          <button
            onClick={() => setSelectedFilter('PENDING')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              selectedFilter === 'PENDING' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            Pending Action
          </button>
          <button
            onClick={() => setSelectedFilter('HIGH_RISK')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              selectedFilter === 'HIGH_RISK' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'
            }`}
          >
            High Risk Only
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {filteredAlerts.length === 0 ? (
          <div className="bg-[#111827]/90 border border-white/10 rounded-2xl p-12 text-center text-gray-400 space-y-3">
            <ShieldCheck className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-lg font-bold text-white">No Threat Incidents</h3>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Your account transactions match normal spending velocity and zero security flags are pending review.
            </p>
          </div>
        ) : (
          filteredAlerts.map((a) => (
            <div
              key={a.id}
              className={`bg-[#111827]/90 border rounded-2xl p-6 shadow-xl space-y-4 transition-all ${
                a.classification === 'HIGH_RISK'
                  ? 'border-red-500/40 bg-gradient-to-r from-red-950/20 via-transparent to-transparent'
                  : 'border-amber-500/40'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-3 rounded-xl ${
                      a.classification === 'HIGH_RISK'
                        ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    <AlertTriangle className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-white">{a.tx_title || 'Flagged Transaction'}</h3>
                      <span className="text-xs text-gray-400 font-semibold">(${a.tx_amount?.toFixed(2)})</span>
                    </div>
                    <p className="text-xs text-gray-400">
                      Merchant: <span className="text-gray-300 font-semibold">{a.merchant}</span> • Method: {a.payment_method} • Location: {a.location}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider block">Risk Score</span>
                    <span className="text-xl font-extrabold text-red-400">{a.risk_score}/100</span>
                  </div>
                  <span
                    className={`px-3 py-1 text-xs font-bold rounded-full ${
                      a.status === 'RESOLVED'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-red-500/20 text-red-400 border border-red-500/30 animate-pulse'
                    }`}
                  >
                    {a.status}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-bold text-gray-300 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-blue-400" />
                  AI Risk Engine Explanation Flags:
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {a.reasons.map((reason, rIdx) => (
                    <div key={rIdx} className="p-3 bg-gray-900/60 border border-white/5 rounded-xl text-xs text-gray-300 flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-400 shrink-0 mt-1.5" />
                      <span>{reason}</span>
                    </div>
                  ))}
                </div>
              </div>

              {a.status === 'PENDING' && (
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                  <button
                    onClick={() => onUpdateAlertStatus(a.id, 'FALSE_POSITIVE')}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-semibold text-xs rounded-xl transition-all"
                  >
                    Mark as Authorized (False Positive)
                  </button>
                  <button
                    onClick={() => onUpdateAlertStatus(a.id, 'RESOLVED')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-500/20 transition-all"
                  >
                    Acknowledge & Confirm Secure
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
