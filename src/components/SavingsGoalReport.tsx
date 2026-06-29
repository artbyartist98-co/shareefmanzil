import React, { useState } from 'react';
import { SavingsGoal, Expense, StartingCash } from '../types';
import { Target, TrendingUp, DollarSign, Percent, AlertCircle, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface SavingsGoalReportProps {
  savingsGoals: SavingsGoal[];
  expenses: Expense[];
  startingCash: StartingCash[];
  onSetSavingsGoal: (goal: { month: string; goalAmount: number }) => void;
  isSyncing: boolean;
}

export default function SavingsGoalReport({
  savingsGoals,
  expenses,
  startingCash,
  onSetSavingsGoal,
  isSyncing,
}: SavingsGoalReportProps) {
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const today = new Date();
    return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;
  });

  const [goalInput, setGoalInput] = useState('');

  // Find active goal for selected month
  const activeGoal = savingsGoals.find((g) => g.month === selectedMonth);
  const goalAmount = activeGoal ? activeGoal.goalAmount : 0;

  // Calculate stats for the selected month
  const monthStartingCash = startingCash
    .filter((c) => c.date.startsWith(selectedMonth))
    .reduce((sum, c) => sum + c.amount, 0);

  const monthExpenses = expenses
    .filter((e) => e.date.startsWith(selectedMonth))
    .reduce((sum, e) => sum + e.amount, 0);

  const actualSavings = monthStartingCash - monthExpenses;
  const savingsRate = monthStartingCash > 0 ? (actualSavings / monthStartingCash) * 100 : 0;
  const goalProgress = goalAmount > 0 ? (actualSavings / goalAmount) * 100 : 0;

  const handleSubmitGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalInput || isNaN(parseFloat(goalInput)) || parseFloat(goalInput) < 0) return;

    onSetSavingsGoal({
      month: selectedMonth,
      goalAmount: parseFloat(goalInput),
    });
    setGoalInput('');
  };

  // Human advice generator
  const getSavingsAdvice = () => {
    if (goalAmount === 0) {
      return 'Set a monthly savings goal above to calculate your report progress and receive specialized insights.';
    }
    if (monthStartingCash === 0) {
      return "Start logging your morning cash to activate your savings tracker! Once cash is injected, we will calculate your net savings rate.";
    }
    if (actualSavings < 0) {
      return 'Alert: Your spending exceeds your starting cash this month. Try tracking your daily spendable balance closely and deferring non-essential Shopping.';
    }
    if (goalProgress >= 100) {
      return `Phenomenal job! You have exceeded your savings goal of Rs. ${goalAmount} by Rs. ${(actualSavings - goalAmount).toFixed(2)}! Your savings rate is currently a healthy ${savingsRate.toFixed(1)}%.`;
    }
    if (goalProgress >= 75) {
      return `Almost there! You are at ${goalProgress.toFixed(0)}% of your goal. You only need Rs. ${(goalAmount - actualSavings).toFixed(2)} more to reach it. Defer minor Entertainment spending this week!`;
    }
    if (goalProgress > 0) {
      return `You are making steady progress! Saved Rs. ${actualSavings.toFixed(2)} so far. Keep an eye on daily expenses and try to log starting cash consistently every morning.`;
    }
    return 'Your savings are currently at Rs. 0. Add more starting cash or reduce daily spending to build positive momentum.';
  };

  // Generate month options (previous 3 months and next 3 months)
  const getMonthOptions = () => {
    const options = [];
    const today = new Date();
    for (let i = -5; i <= 1; i++) {
      const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const val = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('default', { month: 'long', year: 'numeric' });
      options.push({ val, label });
    }
    return options;
  };

  return (
    <div className="space-y-6">
      {/* Selector and Goal Input row */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Select Report Month
          </label>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white dark:bg-slate-900"
          >
            {getMonthOptions().map((opt) => (
              <option key={opt.val} value={opt.val}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:col-span-2">
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Configure Savings Goal for {new Date(selectedMonth + '-02').toLocaleDateString('default', { month: 'long', year: 'numeric' })}
          </h3>
          <form onSubmit={handleSubmitGoal} className="mt-3 flex items-center gap-3">
            <div className="relative flex-1">
              <span className="absolute inset-y-0 left-0 flex items-center pl-4 text-slate-400 dark:text-slate-500 text-xs font-medium">
                Rs.
              </span>
              <input
                type="number"
                min="0"
                required
                placeholder={activeGoal ? `Current: Rs. ${goalAmount}` : 'Set Savings Goal amount (e.g. 15000)'}
                value={goalInput}
                onChange={(e) => setGoalInput(e.target.value)}
                disabled={isSyncing}
                className="w-full rounded-xl border border-slate-200 bg-transparent pl-12 pr-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white"
              />
            </div>
            <button
              type="submit"
              disabled={isSyncing}
              className="rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 px-5 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-50 cursor-pointer shrink-0"
            >
              Set Goal
            </button>
          </form>
        </div>
      </div>

      {/* Goal Progress Summary */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-4 font-display">
        {/* KPI 1: Injected Cash */}
        <div className="rounded-2xl border border-slate-50 bg-slate-50/50 p-6 dark:border-slate-800/50 dark:bg-slate-800/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Total Cash Inflow</span>
            <DollarSign className="h-5 w-5 text-emerald-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Rs. {monthStartingCash.toFixed(2)}
          </p>
          <p className="text-xs text-slate-400 mt-1 font-sans">Sum of morning cash logs</p>
        </div>

        {/* KPI 2: Logged Expenses */}
        <div className="rounded-2xl border border-slate-50 bg-slate-50/50 p-6 dark:border-slate-800/50 dark:bg-slate-800/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Total Outflow</span>
            <DollarSign className="h-5 w-5 text-rose-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Rs. {monthExpenses.toFixed(2)}
          </p>
          <p className="text-xs text-slate-400 mt-1 font-sans">Sum of all purchases</p>
        </div>

        {/* KPI 3: Actual Net Savings */}
        <div className="rounded-2xl border border-slate-50 bg-slate-50/50 p-6 dark:border-slate-800/50 dark:bg-slate-800/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Net Saved</span>
            <TrendingUp className="h-5 w-5 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            Rs. {actualSavings.toFixed(2)}
          </p>
          <p className="text-xs text-slate-400 mt-1 font-sans">Inflow minus Outflow</p>
        </div>

        {/* KPI 4: Savings Rate */}
        <div className="rounded-2xl border border-slate-50 bg-slate-50/50 p-6 dark:border-slate-800/50 dark:bg-slate-800/20">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">Savings Rate</span>
            <Percent className="h-5 w-5 text-purple-500" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {savingsRate.toFixed(1)}%
          </p>
          <p className="text-xs text-slate-400 mt-1 font-sans">Saved portion of Inflow</p>
        </div>
      </div>

      {/* Main progress bar report */}
      <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h4 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 font-display">
              <Target className="h-5 w-5 text-blue-500" />
              <span>Goal Progress Report</span>
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Goal amount: <span className="font-semibold text-slate-700 dark:text-slate-300">Rs. {goalAmount}</span> •
              Net Saved: <span className="font-semibold text-blue-600 dark:text-blue-400">Rs. {actualSavings.toFixed(2)}</span>
            </p>
          </div>
          {goalAmount > 0 && (
            <div className="rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-400">
              {goalProgress >= 100 ? 'Goal Achieved!' : `${goalProgress.toFixed(0)}% Completed`}
            </div>
          )}
        </div>

        {goalAmount > 0 ? (
          <div className="mt-6">
            <div className="h-4 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, Math.max(0, goalProgress))}%` }}
                transition={{ duration: 0.6, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  goalProgress >= 100
                    ? 'bg-emerald-500'
                    : goalProgress >= 50
                    ? 'bg-blue-500'
                    : goalProgress > 0
                    ? 'bg-amber-500'
                    : 'bg-rose-500'
                }`}
              />
            </div>
          </div>
        ) : (
          <div className="mt-6 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center text-slate-400">
            Please enter a savings goal above to visualize your progress bar report.
          </div>
        )}

        {/* Advice / Callout card */}
        <div className="mt-6 flex gap-3.5 items-start rounded-xl bg-slate-50/50 border border-slate-100 p-4 dark:bg-slate-800/30 dark:border-slate-800">
          <div className="rounded-lg bg-white p-2 dark:bg-slate-800 text-blue-500 shadow-xs shrink-0">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <h5 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Status Advisor
            </h5>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {getSavingsAdvice()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
