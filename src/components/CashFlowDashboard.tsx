import React, { useState } from 'react';
import { Expense, StartingCash, CATEGORIES } from '../types';
import { DollarSign, Trash2, ShieldAlert, Sparkles, Plus, Wallet, ShoppingCart } from 'lucide-react';
import { motion } from 'motion/react';
import MetricCard from './MetricCard';

interface CashFlowDashboardProps {
  expenses: Expense[];
  startingCash: StartingCash[];
  onAddStartingCash: (amount: number) => void;
  onDeleteExpense: (id: string) => void;
  isSyncing: boolean;
}

const CATEGORY_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  'Food & Dining': { bg: 'bg-orange-100 dark:bg-orange-950/40', text: 'text-orange-600 dark:text-orange-400', label: 'Food' },
  'Shopping': { bg: 'bg-pink-100 dark:bg-pink-950/40', text: 'text-pink-600 dark:text-pink-400', label: 'Shop' },
  'Transportation': { bg: 'bg-cyan-100 dark:bg-cyan-950/40', text: 'text-cyan-600 dark:text-cyan-400', label: 'Comm' },
  'Bills & Utilities': { bg: 'bg-blue-100 dark:bg-blue-950/40', text: 'text-blue-600 dark:text-blue-400', label: 'Bills' },
  'Entertainment': { bg: 'bg-violet-100 dark:bg-violet-950/40', text: 'text-violet-600 dark:text-violet-400', label: 'Ent' },
  'Health & Fitness': { bg: 'bg-emerald-100 dark:bg-emerald-950/40', text: 'text-emerald-600 dark:text-emerald-400', label: 'Fit' },
  'Subscriptions': { bg: 'bg-purple-100 dark:bg-purple-950/40', text: 'text-purple-600 dark:text-purple-400', label: 'Subs' },
  'Travel': { bg: 'bg-yellow-100 dark:bg-yellow-950/40', text: 'text-yellow-600 dark:text-yellow-400', label: 'Trav' },
  'Other': { bg: 'bg-slate-100 dark:bg-slate-800', text: 'text-slate-600 dark:text-slate-300', label: 'Misc' }
};

export default function CashFlowDashboard({
  expenses,
  startingCash,
  onAddStartingCash,
  onDeleteExpense,
  isSyncing,
}: CashFlowDashboardProps) {
  const [cashInput, setCashInput] = useState('');

  const todayStr = new Date().toISOString().split('T')[0];

  // Get starting cash for today
  const todayStartingCashObj = startingCash.find((c) => c.date === todayStr);
  const todayStartingCash = todayStartingCashObj ? todayStartingCashObj.amount : 0;

  // Get expenses logged today
  const todayExpenses = expenses.filter((e) => e.date === todayStr);
  const todayTotalSpend = todayExpenses.reduce((sum, e) => sum + e.amount, 0);

  // Remaining Daily Spendable Balance
  const remainingSpendable = todayStartingCash - todayTotalSpend;

  // Percentage of daily cash spent
  const dailySpentPercent = todayStartingCash > 0 ? (todayTotalSpend / todayStartingCash) * 100 : 0;

  const handleCashSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cashInput || isNaN(parseFloat(cashInput)) || parseFloat(cashInput) < 0) return;

    onAddStartingCash(parseFloat(cashInput));
    setCashInput('');
  };

  return (
    <div className="space-y-6">
      {/* 1. Greeting & Hero Balance Tracker */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Metric 1: Remaining Daily Spendable Balance */}
        <div className="md:col-span-2">
          {todayStartingCash === 0 ? (
            <div className="rounded-2xl border border-dashed border-amber-200 bg-amber-50/40 p-6 dark:border-amber-950/40 dark:bg-amber-950/10 flex flex-col justify-between h-full">
              <div>
                <span className="flex items-center gap-1.5 text-amber-800 dark:text-amber-400 font-semibold text-xs uppercase tracking-wider">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Morning Cash Required
                </span>
                <p className="mt-2 text-sm text-amber-700 dark:text-amber-300 leading-relaxed">
                  Log your available wallet cash this morning to automatically activate your Remaining Daily Spendable Balance tracker.
                </p>
              </div>

              <form onSubmit={handleCashSubmit} className="mt-4 flex gap-2 max-w-sm">
                <div className="relative flex-1">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 font-medium text-xs">Rs.</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    disabled={isSyncing}
                    value={cashInput}
                    onChange={(e) => setCashInput(e.target.value)}
                    placeholder="Enter starting cash (e.g. 5000)"
                    className="w-full rounded-xl border border-slate-200 bg-white dark:bg-slate-900 pl-11 pr-3.5 py-2 text-sm outline-none focus:border-amber-500 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSyncing}
                  className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs px-4 py-2 transition-colors cursor-pointer"
                >
                  Set Cash
                </button>
              </form>
            </div>
          ) : (
            <MetricCard
              title="Daily Spendable Balance"
              value={`Rs. ${remainingSpendable.toFixed(2)}`}
              subValue={`Today's Morning Cash: Rs. ${todayStartingCash.toFixed(2)}`}
              icon={Wallet}
              iconColor="text-white"
              bgColor="bg-blue-600 shadow-lg shadow-blue-100 dark:shadow-none"
              progress={{
                value: dailySpentPercent,
                color: remainingSpendable < 0 ? 'bg-rose-500' : dailySpentPercent > 80 ? 'bg-amber-500' : 'bg-white',
                label: `Spent: Rs. ${todayTotalSpend.toFixed(2)} logged today`,
              }}
            />
          )}
        </div>

        {/* Metric 2: Log/Adjust Today's morning cash */}
        {todayStartingCash > 0 && (
          <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col justify-between">
            <div>
              <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 dark:text-slate-500">
                Adjust Starting Cash
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Update or adjust your morning cash balance for today if needed.
              </p>
            </div>

            <form onSubmit={handleCashSubmit} className="mt-4 flex items-center gap-2">
              <div className="relative flex-1">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400 font-medium text-xs">Rs.</span>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  disabled={isSyncing}
                  value={cashInput}
                  onChange={(e) => setCashInput(e.target.value)}
                  placeholder={todayStartingCash.toFixed(2)}
                  className="w-full rounded-xl border border-slate-200 bg-transparent pl-11 pr-3.5 py-2 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white"
                />
              </div>
              <button
                type="submit"
                disabled={isSyncing}
                className="rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs px-3.5 py-2 transition-colors cursor-pointer shrink-0"
              >
                Update
              </button>
            </form>
          </div>
        )}
      </div>

      {/* 2. Today's Purchases details list */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 font-display">
          <ShoppingCart className="h-5 w-5 text-blue-600" />
          <span>Today's Logged Purchases</span>
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Items purchased today are subtracted from your daily starting balance.
        </p>

        {todayExpenses.length === 0 ? (
          <div className="py-12 text-center text-slate-400 dark:text-slate-500">
            <Sparkles className="mx-auto h-10 w-10 stroke-1 text-slate-300" />
            <p className="mt-4 text-sm font-medium">No purchases logged today.</p>
            <p className="text-xs">Add items purchased in the logging form on the side.</p>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {todayExpenses.map((expense) => {
              const catStyle = CATEGORY_STYLES[expense.category] || { bg: 'bg-slate-100', text: 'text-slate-600', label: 'Misc' };
              return (
                <motion.div
                  key={expense.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center justify-between p-3.5 bg-slate-50/70 hover:bg-slate-100/50 dark:bg-slate-800/40 dark:hover:bg-slate-800/80 rounded-2xl border border-slate-100/10 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl ${catStyle.bg} flex items-center justify-center ${catStyle.text} shrink-0`}>
                      <span className="font-bold uppercase text-[10px] tracking-wider">{catStyle.label}</span>
                    </div>
                    <div>
                      <h4 className="font-semibold text-slate-800 dark:text-white text-sm">
                        {expense.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 uppercase font-bold tracking-wider mt-0.5">
                        {expense.category} • {expense.date}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-800 dark:text-white text-sm font-display">
                      -Rs. {expense.amount.toFixed(2)}
                    </span>
                    <button
                      onClick={() => onDeleteExpense(expense.id)}
                      disabled={isSyncing}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </motion.div>
              );
            })}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-between text-sm font-bold text-slate-900 dark:text-white font-display">
              <span className="text-slate-500 dark:text-slate-400">Total Today's Expenses:</span>
              <span>-Rs. {todayTotalSpend.toFixed(2)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
