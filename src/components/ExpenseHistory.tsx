import React, { useState } from 'react';
import { Expense, CATEGORIES } from '../types';
import { Search, Filter, Trash2, HelpCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface ExpenseHistoryProps {
  expenses: Expense[];
  onDeleteExpense: (id: string) => void;
  isSyncing: boolean;
}

export default function ExpenseHistory({ expenses, onDeleteExpense, isSyncing }: ExpenseHistoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Filter expenses
  const filteredExpenses = expenses
    .filter((exp) => {
      const matchesSearch = exp.name.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCategory = selectedCategory === 'All' || exp.category === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => b.date.localeCompare(a.date)); // Sort descending by date

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
            Expense History
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            View, search, and manage all your historical logged expenses.
          </p>
        </div>

        {/* Filter and Search controls */}
        <div className="flex flex-wrap gap-2.5">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search purchases..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="rounded-xl border border-slate-200 bg-transparent pl-9 pr-4 py-2 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white max-w-[180px]"
            />
          </div>

          {/* Category Filter */}
          <div className="relative">
            <Filter className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="rounded-xl border border-slate-200 bg-transparent pl-9 pr-4 py-2 text-xs outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white dark:bg-slate-900"
            >
              <option value="All">All Categories</option>
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {filteredExpenses.length === 0 ? (
        <div className="py-16 text-center text-slate-400 dark:text-slate-500">
          <HelpCircle className="mx-auto h-12 w-12 stroke-1 text-slate-300" />
          <p className="mt-4 text-sm font-medium">No transactions match your filters.</p>
          <p className="text-xs">Try adjusting your search criteria or log a new expense.</p>
        </div>
      ) : (
        <div className="mt-6 overflow-hidden">
          <div className="max-h-[500px] overflow-y-auto pr-2 divide-y divide-slate-100 dark:divide-slate-800">
            {filteredExpenses.map((exp) => (
              <motion.div
                key={exp.id}
                layout
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-between py-3.5 first:pt-0 last:pb-0"
              >
                <div>
                  <h4 className="font-semibold text-slate-800 dark:text-white text-sm">
                    {exp.name}
                  </h4>
                  <div className="mt-1 flex items-center gap-2.5 text-xs text-slate-400 dark:text-slate-500 font-medium">
                    <span className="rounded-full bg-slate-50 px-2 py-0.5 text-[10px] text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                      {exp.category}
                    </span>
                    <span>•</span>
                    <span>{exp.date}</span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-bold text-slate-900 dark:text-white text-sm">
                    -Rs. {exp.amount.toFixed(2)}
                  </span>
                  <button
                    onClick={() => onDeleteExpense(exp.id)}
                    disabled={isSyncing}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
