import React, { useState, useEffect } from 'react';
import { Expense, StartingCash, Subscription, SavingsGoal, SyncStatus } from './types';
import { initAuth, googleSignIn, logout, getAccessToken } from './firebaseAuth';
import { findSpreadsheet, createSpreadsheet, loadAllData, syncSheetData } from './utils/sheetsService';
import { User } from 'firebase/auth';
import {
  Wallet,
  Calendar,
  Settings,
  RefreshCw,
  LogOut,
  Target,
  FileSpreadsheet,
  Grid,
  History,
  TrendingUp,
  AlertCircle,
  HelpCircle,
  CheckCircle2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import MetricCard from './components/MetricCard';
import ExpenseForm from './components/ExpenseForm';
import CashFlowDashboard from './components/CashFlowDashboard';
import SubscriptionList from './components/SubscriptionList';
import SavingsGoalReport from './components/SavingsGoalReport';
import TrendCharts from './components/TrendCharts';
import ExpenseHistory from './components/ExpenseHistory';
import ConfirmationModal from './components/ConfirmationModal';

export default function App() {
  const [needsAuth, setNeedsAuth] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Core Data State
  const [spreadsheetId, setSpreadsheetId] = useState<string | null>(() => {
    return localStorage.getItem('budget_tracker_spreadsheet_id');
  });
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [startingCash, setStartingCash] = useState<StartingCash[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);

  // UI State
  const [activeTab, setActiveTab] = useState<'dashboard' | 'history' | 'subscriptions' | 'goals'>('dashboard');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('unauthenticated');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Confirmation Modal State
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  // Initialize Firebase Auth
  useEffect(() => {
    const unsubscribe = initAuth(
      (currentUser, accessToken) => {
        setUser(currentUser);
        setToken(accessToken);
        setNeedsAuth(false);
        setSyncStatus('syncing');
      },
      () => {
        setUser(null);
        setToken(null);
        setNeedsAuth(true);
        setSyncStatus('unauthenticated');
      }
    );
    return () => unsubscribe();
  }, []);

  // Trigger Sheet Data Sync when Auth Token is available
  useEffect(() => {
    if (token) {
      syncWithGoogleSheets(token);
    }
  }, [token]);

  // Main Orchestrator to search or create Spreadsheet and load data
  const syncWithGoogleSheets = async (accessToken: string) => {
    setSyncStatus('syncing');
    setErrorMessage(null);
    try {
      let sheetId = spreadsheetId;

      // 1. If we don't have a spreadsheetId cached, search Google Drive
      if (!sheetId) {
        sheetId = await findSpreadsheet(accessToken);
      }

      // 2. If it still doesn't exist in Drive, create a new one!
      if (!sheetId) {
        sheetId = await createSpreadsheet(accessToken);
      }

      // Save spreadsheet ID to cache
      setSpreadsheetId(sheetId);
      localStorage.setItem('budget_tracker_spreadsheet_id', sheetId);

      // 3. Load all data from the spreadsheet tabs
      const data = await loadAllData(accessToken, sheetId);
      setExpenses(data.expenses);
      setStartingCash(data.startingCash);
      setSubscriptions(data.subscriptions);
      setSavingsGoals(data.savingsGoals);

      setSyncStatus('synced');
    } catch (error: any) {
      console.error('Error syncing sheets:', error);
      setSyncStatus('error');
      setErrorMessage(error.message || 'Unknown error syncing with Google Sheets.');
    }
  };

  const handleLogin = async () => {
    setIsLoggingIn(true);
    setErrorMessage(null);
    try {
      const result = await googleSignIn();
      if (result) {
        setToken(result.accessToken);
        setUser(result.user);
        setNeedsAuth(false);
      }
    } catch (err: any) {
      console.error('Login failed:', err);
      setSyncStatus('error');
      setErrorMessage(err.message || 'Authentication failed. Please try again.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setToken(null);
    setNeedsAuth(true);
    setExpenses([]);
    setStartingCash([]);
    setSubscriptions([]);
    setSavingsGoals([]);
    setSpreadsheetId(null);
    localStorage.removeItem('budget_tracker_spreadsheet_id');
  };

  const handleForceRefresh = () => {
    const activeToken = token || getAccessToken();
    if (activeToken) {
      syncWithGoogleSheets(activeToken);
    } else {
      handleLogin();
    }
  };

  // --- MUTATION OPERATIONS ---

  // 1. Add Daily Starting Cash
  const handleAddStartingCash = async (amount: number) => {
    const activeToken = token || getAccessToken();
    if (!activeToken || !spreadsheetId) return;

    setSyncStatus('syncing');
    const todayStr = new Date().toISOString().split('T')[0];

    // Check if starting cash already exists for today
    const exists = startingCash.some((c) => c.date === todayStr);
    let updatedCashList: StartingCash[];

    if (exists) {
      updatedCashList = startingCash.map((c) =>
        c.date === todayStr ? { ...c, amount } : c
      );
    } else {
      updatedCashList = [
        ...startingCash,
        { id: `cash_${Date.now()}`, date: todayStr, amount },
      ];
    }

    // Pessimistically/Optimistically update local state
    setStartingCash(updatedCashList);

    try {
      const rows = updatedCashList.map((c) => [c.id, c.date, c.amount]);
      await syncSheetData(activeToken, spreadsheetId, 'StartingCash', ['id', 'date', 'amount'], rows);
      setSyncStatus('synced');
    } catch (error: any) {
      setSyncStatus('error');
      setErrorMessage('Failed to sync starting cash to Google Sheets.');
    }
  };

  // 2. Add Expense item
  const handleAddExpense = async (newExp: { name: string; amount: number; category: string; date: string }) => {
    const activeToken = token || getAccessToken();
    if (!activeToken || !spreadsheetId) return;

    setSyncStatus('syncing');
    const fullExpense: Expense = {
      id: `exp_${Date.now()}`,
      ...newExp,
    };

    const updatedExpenses = [...expenses, fullExpense];
    setExpenses(updatedExpenses);

    try {
      const rows = updatedExpenses.map((e) => [e.id, e.date, e.name, e.amount, e.category]);
      await syncSheetData(activeToken, spreadsheetId, 'Expenses', ['id', 'date', 'name', 'amount', 'category'], rows);
      setSyncStatus('synced');
    } catch (error) {
      setSyncStatus('error');
      setErrorMessage('Failed to sync expense to Google Sheets.');
    }
  };

  // 3. Delete Expense (WITH CONFIRMATION DIALOG as mandated by workspace skill)
  const handleDeleteExpense = (id: string) => {
    const expenseToDelete = expenses.find((e) => e.id === id);
    if (!expenseToDelete) return;

    setConfirmModal({
      isOpen: true,
      title: 'Delete Expense Log?',
      message: `Are you sure you want to delete "${expenseToDelete.name}" (Rs. ${expenseToDelete.amount.toFixed(2)})? This action will update your Google Sheets.`,
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        const activeToken = token || getAccessToken();
        if (!activeToken || !spreadsheetId) return;

        setSyncStatus('syncing');
        const updatedExpenses = expenses.filter((e) => e.id !== id);
        setExpenses(updatedExpenses);

        try {
          const rows = updatedExpenses.map((e) => [e.id, e.date, e.name, e.amount, e.category]);
          await syncSheetData(activeToken, spreadsheetId, 'Expenses', ['id', 'date', 'name', 'amount', 'category'], rows);
          setSyncStatus('synced');
        } catch (error) {
          setSyncStatus('error');
          setErrorMessage('Failed to sync deleted expense to Google Sheets.');
        }
      },
    });
  };

  // 4. Add Subscription
  const handleAddSubscription = async (newSub: Omit<Subscription, 'id'>) => {
    const activeToken = token || getAccessToken();
    if (!activeToken || !spreadsheetId) return;

    setSyncStatus('syncing');
    const fullSub: Subscription = {
      id: `sub_${Date.now()}`,
      ...newSub,
    };

    const updatedSubs = [...subscriptions, fullSub];
    setSubscriptions(updatedSubs);

    try {
      const rows = updatedSubs.map((s) => [
        s.id,
        s.name,
        s.cost,
        s.billingCycle,
        s.category,
        s.nextBillingDate,
      ]);
      await syncSheetData(
        activeToken,
        spreadsheetId,
        'Subscriptions',
        ['id', 'name', 'cost', 'billingCycle', 'category', 'nextBillingDate'],
        rows
      );
      setSyncStatus('synced');
    } catch (error) {
      setSyncStatus('error');
      setErrorMessage('Failed to sync subscription to Google Sheets.');
    }
  };

  // 5. Delete Subscription (WITH CONFIRMATION DIALOG)
  const handleDeleteSubscription = (id: string) => {
    const subToDelete = subscriptions.find((s) => s.id === id);
    if (!subToDelete) return;

    setConfirmModal({
      isOpen: true,
      title: 'Delete Recurring Subscription?',
      message: `Are you sure you want to stop tracking "${subToDelete.name}" (Rs. ${subToDelete.cost.toFixed(2)}/${subToDelete.billingCycle === 'monthly' ? 'mo' : 'yr'})? This will update your Google Sheets.`,
      onConfirm: async () => {
        setConfirmModal((prev) => ({ ...prev, isOpen: false }));
        const activeToken = token || getAccessToken();
        if (!activeToken || !spreadsheetId) return;

        setSyncStatus('syncing');
        const updatedSubs = subscriptions.filter((s) => s.id !== id);
        setSubscriptions(updatedSubs);

        try {
          const rows = updatedSubs.map((s) => [
            s.id,
            s.name,
            s.cost,
            s.billingCycle,
            s.category,
            s.nextBillingDate,
          ]);
          await syncSheetData(
            activeToken,
            spreadsheetId,
            'Subscriptions',
            ['id', 'name', 'cost', 'billingCycle', 'category', 'nextBillingDate'],
            rows
          );
          setSyncStatus('synced');
        } catch (error) {
          setSyncStatus('error');
          setErrorMessage('Failed to delete subscription from Google Sheets.');
        }
      },
    });
  };

  // 6. Mark Subscription Renewed (advance nextBillingDate)
  const handleMarkSubscriptionRenewed = async (id: string) => {
    const activeToken = token || getAccessToken();
    if (!activeToken || !spreadsheetId) return;

    setSyncStatus('syncing');
    const updatedSubs = subscriptions.map((sub) => {
      if (sub.id === id) {
        const nextDate = new Date(sub.nextBillingDate);
        if (sub.billingCycle === 'monthly') {
          nextDate.setMonth(nextDate.getMonth() + 1);
        } else {
          nextDate.setFullYear(nextDate.getFullYear() + 1);
        }
        return {
          ...sub,
          nextBillingDate: nextDate.toISOString().split('T')[0],
        };
      }
      return sub;
    });

    setSubscriptions(updatedSubs);

    try {
      const rows = updatedSubs.map((s) => [
        s.id,
        s.name,
        s.cost,
        s.billingCycle,
        s.category,
        s.nextBillingDate,
      ]);
      await syncSheetData(
        activeToken,
        spreadsheetId,
        'Subscriptions',
        ['id', 'name', 'cost', 'billingCycle', 'category', 'nextBillingDate'],
        rows
      );
      setSyncStatus('synced');
    } catch (error) {
      setSyncStatus('error');
      setErrorMessage('Failed to update subscription renewal in Google Sheets.');
    }
  };

  // 7. Set Monthly Savings Goal
  const handleSetSavingsGoal = async (newGoal: { month: string; goalAmount: number }) => {
    const activeToken = token || getAccessToken();
    if (!activeToken || !spreadsheetId) return;

    setSyncStatus('syncing');

    // Check if goal already exists for month
    const exists = savingsGoals.some((g) => g.month === newGoal.month);
    let updatedGoals: SavingsGoal[];

    if (exists) {
      updatedGoals = savingsGoals.map((g) =>
        g.month === newGoal.month ? { ...g, goalAmount: newGoal.goalAmount } : g
      );
    } else {
      updatedGoals = [
        ...savingsGoals,
        { id: `goal_${Date.now()}`, month: newGoal.month, goalAmount: newGoal.goalAmount },
      ];
    }

    setSavingsGoals(updatedGoals);

    try {
      const rows = updatedGoals.map((g) => [g.id, g.month, g.goalAmount]);
      await syncSheetData(activeToken, spreadsheetId, 'SavingsGoals', ['id', 'month', 'goalAmount'], rows);
      setSyncStatus('synced');
    } catch (error) {
      setSyncStatus('error');
      setErrorMessage('Failed to sync savings goal to Google Sheets.');
    }
  };

  // --- RENDERING VIEWS ---

  if (needsAuth) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8 dark:bg-slate-950 font-sans">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-blue-600 text-white shadow-xl shadow-blue-500/20 mb-6">
            <Wallet className="h-8 w-8" />
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Shareef Manzil Expense Recorder
          </h2>
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            A real-time daily expense logger, subscription tracker, and cash flow planner securely backed by your own Google Sheets.
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white py-8 px-6 shadow-xl border border-slate-100 rounded-3xl dark:bg-slate-900 dark:border-slate-800 sm:px-10 space-y-6">
            <div className="rounded-2xl bg-blue-50/50 p-4.5 dark:bg-slate-800/40 border border-blue-100/30">
              <h4 className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400 flex items-center gap-1.5">
                <FileSpreadsheet className="h-4 w-4" />
                <span>Google Sheets Integration</span>
              </h4>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Your data is kept 100% private. This application automatically connects to Google Drive to create a spreadsheet named <span className="font-semibold text-slate-900 dark:text-white">Shareef Manzil Expense Recorder</span>, keeping your records always synced.
              </p>
            </div>

            <button
              onClick={handleLogin}
              disabled={isLoggingIn}
              className="w-full flex justify-center items-center gap-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl px-5 py-3 text-sm font-semibold text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-100 dark:hover:bg-slate-700 cursor-pointer transition-colors shadow-sm disabled:opacity-50"
            >
              {isLoggingIn ? (
                <RefreshCw className="h-4 w-4 animate-spin text-slate-400" />
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.62 0 3.08.56 4.22 1.65l3.15-3.15C17.45 1.84 14.93 1 12 1 7.31 1 3.25 3.7 1.28 7.64l3.99 3.09C6.21 7.21 8.87 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.81-.07-1.59-.2-2.36H12v4.47h6.46c-.28 1.48-1.12 2.73-2.38 3.58l3.69 2.86c2.16-2 3.72-4.94 3.72-8.55z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.27 13.91a7.13 7.13 0 0 1 0-3.82l-3.99-3.09a11.97 11.97 0 0 0 0 10l3.99-3.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.97-1.07 7.96-2.9l-3.69-2.86c-1.02.68-2.33 1.09-4.27 1.09-3.13 0-5.79-2.17-6.73-5.09l-3.99 3.09C3.25 20.3 7.31 23 12 23z"
                  />
                </svg>
              )}
              <span>{isLoggingIn ? 'Connecting...' : 'Sign In with Google'}</span>
            </button>

            {errorMessage && (
              <div className="rounded-xl bg-rose-50 border border-rose-100 p-3.5 text-xs text-rose-600 dark:bg-rose-950/20 dark:border-rose-900 flex gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans flex flex-col">
      {/* Header Panel */}
      <header className="sticky top-0 z-40 bg-white border-b border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 flex items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-500/10">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-slate-900 dark:text-white text-base leading-none">
                Shareef Manzil Expense Recorder
              </h1>
              <p className="text-[10px] text-slate-400 dark:text-slate-500 font-semibold uppercase tracking-wider mt-1 flex items-center gap-1.5">
                <FileSpreadsheet className="h-3 w-3 text-emerald-500" />
                <span>Sheets Connected</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Sync status indicator badge */}
            <div className="hidden sm:flex items-center gap-2 rounded-full border border-slate-100 px-3 py-1 bg-slate-50/50 text-xs dark:border-slate-800 dark:bg-slate-900/50">
              {syncStatus === 'synced' && (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Synced with Sheets</span>
                </>
              )}
              {syncStatus === 'syncing' && (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin text-blue-500" />
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Syncing...</span>
                </>
              )}
              {syncStatus === 'error' && (
                <>
                  <AlertCircle className="h-4 w-4 text-rose-500" />
                  <span className="text-slate-600 dark:text-slate-300 font-medium">Sync failed</span>
                </>
              )}
              <button
                onClick={handleForceRefresh}
                disabled={syncStatus === 'syncing'}
                title="Force reload from Google Sheets"
                className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RefreshCw className="h-3 w-3" />
              </button>
            </div>

            {/* User Profile */}
            {user && (
              <div className="flex items-center gap-3 pl-4 border-l border-slate-100 dark:border-slate-800">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'User'} className="h-8 w-8 rounded-full" />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center font-bold text-xs uppercase">
                    {user.displayName ? user.displayName.slice(0, 2) : 'US'}
                  </div>
                )}
                <div className="hidden md:block">
                  <p className="text-xs font-semibold text-slate-800 dark:text-white leading-none">
                    {user.displayName || 'Personal Account'}
                  </p>
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 leading-none">
                    {user.email}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  title="Sign out of Google"
                  className="rounded-xl p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-600 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <LogOut className="h-4.5 w-4.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Sync Status Overlay Error message */}
      {errorMessage && (
        <div className="bg-rose-50 border-b border-rose-100 dark:bg-rose-950/20 dark:border-rose-900">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between text-xs text-rose-600 dark:text-rose-400">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="font-bold hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* Tab Navigation Menu */}
      <div className="bg-white border-b border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav className="flex space-x-6 h-12 items-end">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: Grid },
              { id: 'history', label: 'Expense History', icon: History },
              { id: 'subscriptions', label: 'Subscriptions', icon: Calendar },
              { id: 'goals', label: 'Savings Goals', icon: Target },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-2 pb-3.5 px-1 text-xs font-semibold tracking-wide transition-colors border-b-2 cursor-pointer ${
                    isActive
                      ? 'border-blue-600 text-blue-600 dark:border-blue-400 dark:text-blue-400 font-bold'
                      : 'border-transparent text-slate-400 hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="grid grid-cols-1 gap-6 lg:grid-cols-3"
            >
              {/* Daily Tracker & Recent Log */}
              <div className="lg:col-span-2 space-y-6">
                <CashFlowDashboard
                  expenses={expenses}
                  startingCash={startingCash}
                  onAddStartingCash={handleAddStartingCash}
                  onDeleteExpense={handleDeleteExpense}
                  isSyncing={syncStatus === 'syncing'}
                />
                <TrendCharts expenses={expenses} startingCash={startingCash} />
              </div>

              {/* Side bar manual logger */}
              <div className="space-y-6">
                <ExpenseForm onAddExpense={handleAddExpense} isSyncing={syncStatus === 'syncing'} />
              </div>
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <ExpenseHistory
                expenses={expenses}
                onDeleteExpense={handleDeleteExpense}
                isSyncing={syncStatus === 'syncing'}
              />
            </motion.div>
          )}

          {activeTab === 'subscriptions' && (
            <motion.div
              key="subscriptions"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <SubscriptionList
                subscriptions={subscriptions}
                onAddSubscription={handleAddSubscription}
                onDeleteSubscription={handleDeleteSubscription}
                onMarkRenewed={handleMarkSubscriptionRenewed}
                isSyncing={syncStatus === 'syncing'}
              />
            </motion.div>
          )}

          {activeTab === 'goals' && (
            <motion.div
              key="goals"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <SavingsGoalReport
                savingsGoals={savingsGoals}
                expenses={expenses}
                startingCash={startingCash}
                onSetSavingsGoal={handleSetSavingsGoal}
                isSyncing={syncStatus === 'syncing'}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Confirmation Modal for destructive edits */}
      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
      />
    </div>
  );
}
