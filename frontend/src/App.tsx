import { useState, useEffect } from 'react';
import { AuthModal } from './components/AuthModal';
import { Sidebar } from './components/Sidebar';
import { Header } from './components/Header';
import { UserDashboardView } from './components/UserDashboardView';
import { TransactionsView } from './components/TransactionsView';
import { BudgetsView } from './components/BudgetsView';
import { GoalsView } from './components/GoalsView';
import { AnalyticsView } from './components/AnalyticsView';
import { FraudAlertsView } from './components/FraudAlertsView';
import { AiAssistantView } from './components/AiAssistantView';
import { AdminDashboardView } from './components/AdminDashboardView';
import type { User, DashboardOverview, Transaction, Budget, Goal, FraudAlert, NotificationItem, AdminMetrics } from './types';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [currentTab, setCurrentTab] = useState<string>('dashboard');

  const [dashboardData, setDashboardData] = useState<DashboardOverview | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [fraudAlerts, setFraudAlerts] = useState<FraudAlert[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [adminData, setAdminData] = useState<AdminMetrics | null>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('finguard_user');
    const storedToken = localStorage.getItem('finguard_token');
    if (storedUser && storedToken) {
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      setToken(storedToken);
      setCurrentTab(parsedUser.role === 'ADMIN' ? 'admin-dashboard' : 'dashboard');
    }
  }, []);

  const fetchAllData = async () => {
    if (!token || !user) return;

    try {
      const headers = { Authorization: `Bearer ${token}` };

      if (user.role === 'ADMIN') {
        const resAdmin = await fetch('/api/admin/metrics', { headers });
        if (resAdmin.ok) setAdminData(await resAdmin.json());
      } else {
        const [resDash, resTx, resBgt, resGol, resFrd, resNtf] = await Promise.all([
          fetch('/api/dashboard/overview', { headers }),
          fetch('/api/transactions', { headers }),
          fetch('/api/budgets', { headers }),
          fetch('/api/goals', { headers }),
          fetch('/api/fraud/alerts', { headers }),
          fetch('/api/notifications', { headers }),
        ]);

        if (resDash.ok) setDashboardData(await resDash.json());
        if (resTx.ok) setTransactions(await resTx.json());
        if (resBgt.ok) setBudgets(await resBgt.json());
        if (resGol.ok) setGoals(await resGol.json());
        if (resFrd.ok) setFraudAlerts(await resFrd.json());
        if (resNtf.ok) setNotifications(await resNtf.json());
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    }
  };

  useEffect(() => {
    if (user && token) {
      fetchAllData();
    }
  }, [user, token]);

  const handleLoginSuccess = (loggedInUser: User, jwtToken: string) => {
    setUser(loggedInUser);
    setToken(jwtToken);
    localStorage.setItem('finguard_user', JSON.stringify(loggedInUser));
    localStorage.setItem('finguard_token', jwtToken);
    setCurrentTab(loggedInUser.role === 'ADMIN' ? 'admin-dashboard' : 'dashboard');
  };

  const handleLogout = () => {
    setUser(null);
    setToken(null);
    localStorage.removeItem('finguard_user');
    localStorage.removeItem('finguard_token');
  };

  const handleAddTransaction = async (data: any) => {
    if (!token) return;
    const res = await fetch('/api/transactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      await fetchAllData();
    }
  };

  const handleDeleteTransaction = async (id: string) => {
    if (!token) return;
    const res = await fetch(`/api/transactions/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await fetchAllData();
    }
  };

  const handleSaveBudget = async (category: string, monthly_limit: number) => {
    if (!token) return;
    const res = await fetch('/api/budgets', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ category, monthly_limit }),
    });
    if (res.ok) {
      await fetchAllData();
    }
  };

  const handleCreateGoal = async (goalData: any) => {
    if (!token) return;
    const res = await fetch('/api/goals', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(goalData),
    });
    if (res.ok) {
      await fetchAllData();
    }
  };

  const handleDepositGoal = async (id: string, amount: number) => {
    if (!token) return;
    const res = await fetch(`/api/goals/${id}/deposit`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ amount }),
    });
    if (res.ok) {
      await fetchAllData();
    }
  };

  const handleUpdateAlertStatus = async (id: string, status: string) => {
    if (!token) return;
    const res = await fetch(`/api/fraud/alerts/${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await fetchAllData();
    }
  };

  const handleMarkNotificationsRead = async () => {
    if (!token) return;
    await fetch('/api/notifications/read', {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` },
    });
    await fetchAllData();
  };

  if (!user || !token) {
    return <AuthModal onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="flex min-h-screen bg-[#0b0f19] text-gray-100 font-sans antialiased">
      <Sidebar
        user={user}
        currentTab={currentTab}
        onTabChange={setCurrentTab}
        onLogout={handleLogout}
        unreadNotifsCount={notifications.filter((n) => !n.is_read).length}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          user={user}
          notifications={notifications}
          onMarkNotificationsRead={handleMarkNotificationsRead}
          onOpenAiAssistant={() => setCurrentTab('ai-assistant')}
        />

        <main className="flex-1 overflow-y-auto">
          {user.role === 'USER' && (
            <>
              {currentTab === 'dashboard' && (
                <UserDashboardView
                  data={dashboardData}
                  onOpenAddModal={() => setCurrentTab('transactions')}
                  onNavigateToTab={setCurrentTab}
                />
              )}
              {currentTab === 'transactions' && (
                <TransactionsView
                  transactions={transactions}
                  onAddTransaction={handleAddTransaction}
                  onDeleteTransaction={handleDeleteTransaction}
                />
              )}
              {currentTab === 'budgets' && (
                <BudgetsView budgets={budgets} onSaveBudget={handleSaveBudget} />
              )}
              {currentTab === 'goals' && (
                <GoalsView
                  goals={goals}
                  onCreateGoal={handleCreateGoal}
                  onDepositGoal={handleDepositGoal}
                />
              )}
              {currentTab === 'analytics' && (
                <AnalyticsView transactions={transactions} />
              )}
              {currentTab === 'fraud' && (
                <FraudAlertsView
                  alerts={fraudAlerts}
                  onUpdateAlertStatus={handleUpdateAlertStatus}
                />
              )}
              {currentTab === 'ai-assistant' && (
                <AiAssistantView user={user} token={token} />
              )}
              {currentTab === 'profile' && (
                <div className="p-8 max-w-2xl mx-auto space-y-6">
                  <div className="bg-[#111827] border border-white/10 rounded-2xl p-6 shadow-xl space-y-4">
                    <h2 className="text-xl font-bold text-white">User Security Profile</h2>
                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between py-2 border-b border-white/5">
                        <span className="text-gray-400">Account ID:</span>
                        <span className="font-mono text-white">{user.id}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-white/5">
                        <span className="text-gray-400">Full Name:</span>
                        <span className="text-white font-semibold">{user.name}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-white/5">
                        <span className="text-gray-400">Email Address:</span>
                        <span className="text-white">{user.email}</span>
                      </div>
                      <div className="flex justify-between py-2 border-b border-white/5">
                        <span className="text-gray-400">Role Privilege:</span>
                        <span className="text-blue-400 font-bold">{user.role}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}

          {user.role === 'ADMIN' && (
            <AdminDashboardView data={adminData} currentTab={currentTab} />
          )}
        </main>
      </div>
    </div>
  );
}
export default App;
