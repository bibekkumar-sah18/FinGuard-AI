import React, { useState } from 'react';
import { Bell, Sparkles, AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { NotificationItem, User } from '../types';

interface HeaderProps {
  user: User;
  notifications: NotificationItem[];
  onMarkNotificationsRead: () => void;
  onOpenAiAssistant: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  notifications,
  onMarkNotificationsRead,
  onOpenAiAssistant,
}) => {
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <header className="h-16 bg-[#111827]/70 backdrop-blur-md border-b border-white/10 px-8 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <h2 className="text-xl font-bold text-white tracking-tight">
          Welcome back, <span className="gradient-text">{user.name.split(' ')[0]}</span> 👋
        </h2>
      </div>

      <div className="flex items-center gap-4">
        <button
          onClick={onOpenAiAssistant}
          className="flex items-center gap-2 px-3.5 py-1.5 bg-gradient-to-r from-purple-600/20 to-indigo-600/20 hover:from-purple-600/30 hover:to-indigo-600/30 border border-purple-500/30 rounded-xl text-purple-300 text-xs font-semibold shadow-sm transition-all"
        >
          <Sparkles className="w-3.5 h-3.5 text-purple-400" />
          <span>Ask FinGuard AI</span>
        </button>

        <div className="relative">
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="p-2.5 bg-gray-900/60 hover:bg-gray-800 border border-white/10 rounded-xl text-gray-300 relative transition-all"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-[#111827] border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="p-3.5 border-b border-white/10 flex items-center justify-between bg-gray-900/50">
                <span className="text-xs font-bold text-white uppercase tracking-wider">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={() => {
                      onMarkNotificationsRead();
                      setShowNotifMenu(false);
                    }}
                    className="text-[11px] text-blue-400 hover:text-blue-300 font-semibold"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-white/5">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-gray-400">No new notifications</div>
                ) : (
                  notifications.map((n) => (
                    <div key={n.id} className={`p-3.5 flex gap-3 text-xs ${!n.is_read ? 'bg-blue-500/5' : ''}`}>
                      {n.type === 'FRAUD' ? (
                        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                      ) : n.type === 'BUDGET' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <p className="font-semibold text-white mb-0.5">{n.title}</p>
                        <p className="text-gray-400 text-[11px] leading-relaxed">{n.message}</p>
                        <span className="text-[10px] text-gray-500 mt-1 block">
                          {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
