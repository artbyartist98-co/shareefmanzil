import React, { useState } from 'react';
import { CATEGORIES } from '../types';
import { PlusCircle, ShoppingBag, Coffee, Car, Utensils, Zap, HelpCircle } from 'lucide-react';

interface ExpenseFormProps {
  onAddExpense: (expense: { name: string; amount: number; category: string; date: string }) => void;
  isSyncing: boolean;
}

const QUICK_ADD_TEMPLATES = [
  { name: 'Morning Coffee', amount: 250.0, category: 'Food & Dining', icon: Coffee },
  { name: 'Lunch Special', amount: 850.0, category: 'Food & Dining', icon: Utensils },
  { name: 'Gasoline Refill', amount: 1500.0, category: 'Transportation', icon: Car },
  { name: 'Grocery Run', amount: 3500.0, category: 'Shopping', icon: ShoppingBag },
  { name: 'Utility Payment', amount: 4500.0, category: 'Bills & Utilities', icon: Zap },
];

export default function ExpenseForm({ onAddExpense, isSyncing }: ExpenseFormProps) {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [date, setDate] = useState(() => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) return;

    onAddExpense({
      name,
      amount: parseFloat(amount),
      category,
      date,
    });

    setName('');
    setAmount('');
  };

  const handleQuickAdd = (template: typeof QUICK_ADD_TEMPLATES[0]) => {
    const today = new Date().toISOString().split('T')[0];
    onAddExpense({
      name: template.name,
      amount: template.amount,
      category: template.category,
      date: today,
    });
  };

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
        Log Daily Expense
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
        Add items you purchased today or backlog past expenses.
      </p>

      {/* Quick Add Panel */}
      <div className="mt-4">
        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 block mb-2">
          ⚡ Quick Add
        </span>
        <div className="flex flex-wrap gap-2">
          {QUICK_ADD_TEMPLATES.map((item, index) => {
            const Icon = item.icon;
            return (
              <button
                key={index}
                type="button"
                onClick={() => handleQuickAdd(item)}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-200 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Icon className="h-3.5 w-3.5 text-blue-500" />
                <span>{item.name} (Rs. {item.amount.toFixed(2)})</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Manual Input Form */}
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Item Name
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSyncing}
            placeholder="e.g. Avocado Toast"
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Amount (Rs.)
            </label>
            <input
              type="number"
              step="0.01"
              required
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={isSyncing}
              placeholder="0.00"
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              disabled={isSyncing}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white dark:bg-slate-900"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
            Date
          </label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            disabled={isSyncing}
            className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={isSyncing}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 active:bg-blue-800 focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
        >
          <PlusCircle className="h-4.5 w-4.5" />
          <span>{isSyncing ? 'Syncing...' : 'Log Expense'}</span>
        </button>
      </form>
    </div>
  );
}
