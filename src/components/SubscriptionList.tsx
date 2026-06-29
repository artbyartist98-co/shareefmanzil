import React, { useState } from 'react';
import { Subscription } from '../types';
import { PlusCircle, Calendar, Trash2, ArrowRightCircle, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

interface SubscriptionListProps {
  subscriptions: Subscription[];
  onAddSubscription: (sub: Omit<Subscription, 'id'>) => void;
  onDeleteSubscription: (id: string) => void;
  onMarkRenewed: (id: string) => void;
  isSyncing: boolean;
}

export default function SubscriptionList({
  subscriptions,
  onAddSubscription,
  onDeleteSubscription,
  onMarkRenewed,
  isSyncing,
}: SubscriptionListProps) {
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [nextBillingDate, setNextBillingDate] = useState(() => {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    return nextMonth.toISOString().split('T')[0];
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !cost || isNaN(parseFloat(cost)) || parseFloat(cost) <= 0) return;

    onAddSubscription({
      name,
      cost: parseFloat(cost),
      billingCycle,
      category: 'Subscriptions',
      nextBillingDate,
    });

    setName('');
    setCost('');
  };

  // Calculate Monthly Total cost of all subscriptions
  const totalMonthlyCost = subscriptions.reduce((acc, sub) => {
    if (sub.billingCycle === 'monthly') {
      return acc + sub.cost;
    } else {
      return acc + sub.cost / 12; // amortize yearly subscriptions
    }
  }, 0);

  // Helper to calculate days until billing date
  const getDaysUntil = (dateStr: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const billingDate = new Date(dateStr);
    billingDate.setHours(0, 0, 0, 0);
    const diffTime = billingDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      {/* 1. Subscriptions list and stats */}
      <div className="lg:col-span-2 space-y-6">
        {/* Total Cost Highlight Card */}
        <div className="rounded-2xl bg-slate-900 p-6 text-white shadow-lg shadow-slate-200/40 dark:shadow-none">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Amortized Subscription Load
              </p>
              <h3 className="mt-2 text-4xl font-bold tracking-tight font-display">
                Rs. {totalMonthlyCost.toFixed(2)}
                <span className="text-lg font-normal text-slate-400"> / month</span>
              </h3>
              <p className="mt-2 text-xs text-slate-400 flex items-center gap-1">
                <Sparkles className="h-3.5 w-3.5 text-blue-400" />
                <span>Includes {subscriptions.length} active recurring subscriptions</span>
              </p>
            </div>
          </div>
        </div>

        {/* Subscriptions Grid/List */}
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
            Active Subscriptions
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Track and update all active recurring subscriptions here.
          </p>

          {subscriptions.length === 0 ? (
            <div className="py-12 text-center text-slate-400 dark:text-slate-500">
              <Calendar className="mx-auto h-12 w-12 stroke-1" />
              <p className="mt-4 text-sm font-medium">No subscriptions tracked yet.</p>
              <p className="text-xs">Add a subscription to start tracking upcoming expenses.</p>
            </div>
          ) : (
            <div className="mt-6 divide-y divide-slate-100 dark:divide-slate-800">
              {subscriptions.map((sub) => {
                const daysLeft = getDaysUntil(sub.nextBillingDate);
                const isOverdue = daysLeft < 0;

                return (
                  <motion.div
                    key={sub.id}
                    layout
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-slate-900 dark:text-white">
                          {sub.name}
                        </h4>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ${
                          sub.billingCycle === 'monthly'
                            ? 'bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400'
                            : 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
                        }`}>
                          {sub.billingCycle === 'monthly' ? 'Monthly' : 'Yearly'}
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-900 dark:text-slate-300">
                          Rs. {sub.cost.toFixed(2)}
                        </span>
                        <span>•</span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>Next: {sub.nextBillingDate}</span>
                        </span>
                        <span>•</span>
                        <span className={`font-semibold ${
                          isOverdue
                            ? 'text-rose-500'
                            : daysLeft <= 3
                            ? 'text-amber-500'
                            : 'text-emerald-500'
                        }`}>
                          {isOverdue
                            ? 'Overdue'
                            : daysLeft === 0
                            ? 'Renews Today'
                            : daysLeft === 1
                            ? 'Renews Tomorrow'
                            : `Renews in ${daysLeft} days`}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        onClick={() => onMarkRenewed(sub.id)}
                        disabled={isSyncing}
                        title="Mark renewed for next cycle"
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-50 border border-slate-100 hover:border-blue-100 hover:bg-blue-50 hover:text-blue-600 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-blue-950/40 dark:hover:text-blue-400 cursor-pointer disabled:opacity-50"
                      >
                        <ArrowRightCircle className="h-3.5 w-3.5" />
                        <span>Renew</span>
                      </button>
                      <button
                        onClick={() => onDeleteSubscription(sub.id)}
                        disabled={isSyncing}
                        className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-colors dark:hover:bg-rose-950/40 dark:hover:text-rose-400 cursor-pointer"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 2. Add subscription Form */}
      <div>
        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sticky top-6">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
            Add Subscription
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Keep track of automatic recurrent bills.
          </p>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                Service Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isSyncing}
                placeholder="e.g. Netflix, Adobe Cloud"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  Cost (Rs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  min="0.01"
                  value={cost}
                  onChange={(e) => setCost(e.target.value)}
                  disabled={isSyncing}
                  placeholder="0.00"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                  Billing Cycle
                </label>
                <select
                  value={billingCycle}
                  onChange={(e) => setBillingCycle(e.target.value as 'monthly' | 'yearly')}
                  disabled={isSyncing}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-transparent px-4 py-2.5 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:text-white dark:bg-slate-900"
                >
                  <option value="monthly">Monthly</option>
                  <option value="yearly">Yearly</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
                Next Billing Date
              </label>
              <input
                type="date"
                required
                value={nextBillingDate}
                onChange={(e) => setNextBillingDate(e.target.value)}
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
              <span>{isSyncing ? 'Syncing...' : 'Add Subscription'}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
