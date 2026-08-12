import React from 'react';
import {
  LayoutDashboard,
  Receipt,
  PieChart,
  Target,
  BarChart3,
  ShieldAlert,
  Bot,
  User as UserIcon,
  Users,
  ShieldCheck,
  FileSpreadsheet,
  Settings,
  LogOut
} from 'lucide-react';
import type { User } from '../types';

interface NavigationProps {
  user: User;
  currentTab: string;
  onTabChange: (tab: string) => void;
  onLogout: () => void;
  unreadNotifsCount: number;
}

export const Sidebar: React.FC<NavigationProps> = ({
  user,
  currentTab,
  onTabChange,
  onLogout,
  unreadNotifsCount,
}) => {
  const userItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: undefined },
    { id: 'transactions', label: 'Transactions', icon: Receipt, badge: undefined },
    { id: 'budgets', label: 'Budgets', icon: PieChart, badge: undefined },
    { id: 'goals', label: 'Goals', icon: Target, badge: undefined },
    { id: 'analytics', label: 'Analytics', icon: BarChart3, badge: undefined },
    { id: 'fraud', label: 'Fraud Alerts', icon: ShieldAlert, badge: unreadNotifsCount > 0 ? unreadNotifsCount : undefined },
    { id: 'ai-assistant', label: 'AI Assistant', icon: Bot, badge: undefined },
    { id: 'profile', label: 'Profile', icon: UserIcon, badge: undefined },
  ];

  const adminItems = [
    { id: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard, badge: undefined },
    { id: 'admin-users', label: 'Users', icon: Users, badge: undefined },
    { id: 'admin-transactions', label: 'Transactions', icon: Receipt, badge: undefined },
    { id: 'admin-fraud', label: 'Fraud Monitoring', icon: ShieldCheck, badge: undefined },
    { id: 'admin-analytics', label: 'Analytics', icon: BarChart3, badge: undefined },
    { id: 'admin-reports', label: 'Reports', icon: FileSpreadsheet, badge: undefined },
    { id: 'admin-settings', label: 'Settings', icon: Settings, badge: undefined },
  ];

  const navItems = user.role === 'ADMIN' ? adminItems : userItems;

  return (
    <aside className="w-64 bg-[#111827]/90 border-r border-white/10 flex flex-col justify-between h-screen sticky top-0 shrink-0 select-none">
      <div>
        <div className="p-6 flex items-center gap-3 border-b border-white/5">
          <div className="p-2.5 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-xl shadow-lg shadow-blue-500/20">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white tracking-tight flex items-center gap-1">
              FinGuard <span className="text-blue-500">AI</span>
            </h1>
            <span className="text-[10px] font-semibold tracking-wider text-blue-400/80 uppercase px-2 py-0.5 bg-blue-500/10 border border-blue-500/20 rounded-full">
              {user.role} MODE
            </span>
          </div>
        </div>

        <nav className="p-4 space-y-1.5">
          <div className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider px-3 mb-2">
            Main Menu
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                    : 'text-gray-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="bg-red-500 text-white text-[11px] font-bold px-2 py-0.5 rounded-full animate-pulse">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-white/5 bg-gray-900/40">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center font-bold text-white text-sm shrink-0">
              {user.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="truncate">
              <p className="text-sm font-semibold text-white truncate">{user.name}</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
          </div>
          <button
            onClick={onLogout}
            title="Sign Out"
            className="p-2 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
