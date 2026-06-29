export interface Expense {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
  amount: number;
  category: string;
}

export interface StartingCash {
  id: string;
  date: string; // YYYY-MM-DD
  amount: number;
}

export interface Subscription {
  id: string;
  name: string;
  cost: number;
  billingCycle: 'monthly' | 'yearly';
  category: string;
  nextBillingDate: string; // YYYY-MM-DD
}

export interface SavingsGoal {
  id: string;
  month: string; // YYYY-MM
  goalAmount: number;
}

export type SyncStatus = 'synced' | 'syncing' | 'error' | 'offline' | 'unauthenticated';

export const CATEGORIES = [
  'Food & Dining',
  'Shopping',
  'Transportation',
  'Bills & Utilities',
  'Entertainment',
  'Health & Fitness',
  'Subscriptions',
  'Travel',
  'Other'
];

export const CATEGORY_COLORS: Record<string, string> = {
  'Food & Dining': '#f97316', // Orange
  'Shopping': '#ec4899', // Pink
  'Transportation': '#06b6d4', // Cyan
  'Bills & Utilities': '#3b82f6', // Blue
  'Entertainment': '#8b5cf6', // Violet
  'Health & Fitness': '#10b981', // Emerald
  'Subscriptions': '#a855f7', // Purple
  'Travel': '#eab308', // Yellow
  'Other': '#64748b' // Slate
};
