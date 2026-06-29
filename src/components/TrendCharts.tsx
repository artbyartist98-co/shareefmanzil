import React, { useState } from 'react';
import { Expense, StartingCash, CATEGORY_COLORS } from '../types';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip as RechartsTooltip,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  LineChart,
  Line,
} from 'recharts';
import { PieChart as PieIcon, TrendingUp, DollarSign } from 'lucide-react';

interface TrendChartsProps {
  expenses: Expense[];
  startingCash: StartingCash[];
}

export default function TrendCharts({ expenses, startingCash }: TrendChartsProps) {
  const [activeTab, setActiveTab] = useState<'categories' | 'trends'>('categories');

  // Filter for the current month
  const today = new Date();
  const currentMonthStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`;

  const currentMonthExpenses = expenses.filter((e) => e.date.startsWith(currentMonthStr));
  const currentMonthCash = startingCash.filter((c) => c.date.startsWith(currentMonthStr));

  // 1. Process Category Breakdown Data
  const categoryData = currentMonthExpenses.reduce((acc: Record<string, number>, exp) => {
    acc[exp.category] = (acc[exp.category] || 0) + exp.amount;
    return acc;
  }, {});

  const pieChartData = Object.keys(categoryData).map((key) => ({
    name: key,
    value: parseFloat(categoryData[key].toFixed(2)),
    color: CATEGORY_COLORS[key] || '#64748b',
  })).sort((a, b) => b.value - a.value);

  // 2. Process Monthly Daily Trend Data
  // Create an array of days for the current month up to today
  const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
  const dailyTrendData = [];

  // Group cash and expenses by day of month (YYYY-MM-DD)
  const cashByDay: Record<string, number> = currentMonthCash.reduce((acc: Record<string, number>, cash) => {
    acc[cash.date] = (acc[cash.date] || 0) + cash.amount;
    return acc;
  }, {});

  const expensesByDay: Record<string, number> = currentMonthExpenses.reduce((acc: Record<string, number>, exp) => {
    acc[exp.date] = (acc[exp.date] || 0) + exp.amount;
    return acc;
  }, {});

  let cumulativeCash = 0;
  let cumulativeSpent = 0;

  for (let i = 1; i <= daysInMonth; i++) {
    const dayStr = String(i).padStart(2, '0');
    const fullDate = `${currentMonthStr}-${dayStr}`;

    // Stop generating trend lines past tomorrow to avoid drawing empty future days
    const itemDate = new Date(fullDate);
    if (itemDate > today) break;

    const cashAmount = cashByDay[fullDate] || 0;
    const spentAmount = expensesByDay[fullDate] || 0;

    cumulativeCash += cashAmount;
    cumulativeSpent += spentAmount;

    dailyTrendData.push({
      day: `${i}`,
      date: fullDate,
      DailySpend: parseFloat(spentAmount.toFixed(2)),
      MorningCash: parseFloat(cashAmount.toFixed(2)),
      CumulativeCash: parseFloat(cumulativeCash.toFixed(2)),
      CumulativeSpent: parseFloat(cumulativeSpent.toFixed(2)),
    });
  }

  // Formatting helpers
  const formatCurrency = (val: any) => `Rs. ${parseFloat(val).toFixed(2)}`;

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white font-display">
            Real-Time Visualizations
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Overview of the current month ({today.toLocaleDateString('default', { month: 'long', year: 'numeric' })}).
          </p>
        </div>

        {/* View Switcher */}
        <div className="flex rounded-xl bg-slate-50 p-1 dark:bg-slate-800/80">
          <button
            onClick={() => setActiveTab('categories')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'categories'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <PieIcon className="h-3.5 w-3.5" />
            <span>Categories</span>
          </button>
          <button
            onClick={() => setActiveTab('trends')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              activeTab === 'trends'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-700 dark:text-white'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            <span>Cash Flow Trends</span>
          </button>
        </div>
      </div>

      <div className="mt-6 h-80 w-full flex items-center justify-center">
        {activeTab === 'categories' ? (
          pieChartData.length === 0 ? (
            <div className="text-center text-slate-400 dark:text-slate-500 py-12">
              <PieIcon className="mx-auto h-12 w-12 stroke-1" />
              <p className="mt-4 text-sm font-medium">No expenses logged this month.</p>
              <p className="text-xs">Log an expense to see your category breakdown here.</p>
            </div>
          ) : (
            <div className="flex flex-col md:flex-row items-center justify-between w-full h-full gap-4">
              {/* Donut Chart */}
              <div className="w-full md:w-1/2 h-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={65}
                      outerRadius={85}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <RechartsTooltip
                      formatter={(val) => [`Rs. ${parseFloat(val as string).toFixed(2)}`, 'Spent']}
                      contentStyle={{
                        borderRadius: '12px',
                        borderColor: '#f1f5f9',
                        fontSize: '12px',
                        boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              {/* Custom Legend / List */}
              <div className="w-full md:w-1/2 max-h-full overflow-y-auto space-y-2 pr-2">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500 block mb-2">
                  Category Breakdown
                </span>
                {pieChartData.map((item, index) => {
                  const totalSpent = pieChartData.reduce((sum, item) => sum + item.value, 0);
                  const percentage = totalSpent > 0 ? (item.value / totalSpent) * 100 : 0;

                  return (
                    <div key={index} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {item.name}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          Rs. {item.value.toFixed(2)}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500 font-medium">
                          {percentage.toFixed(0)}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        ) : dailyTrendData.length === 0 ? (
          <div className="text-center text-slate-400 dark:text-slate-500 py-12">
            <TrendingUp className="mx-auto h-12 w-12 stroke-1" />
            <p className="mt-4 text-sm font-medium">No data available for trend lines.</p>
            <p className="text-xs">Log daily starting cash and expenses to generate trend reports.</p>
          </div>
        ) : (
          <div className="w-full h-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dailyTrendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="day"
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  stroke="#94a3b8"
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  fontSize={11}
                  stroke="#94a3b8"
                  tickFormatter={(v) => `Rs. ${v}`}
                />
                <RechartsTooltip
                  formatter={(val) => [`Rs. ${parseFloat(val as string).toFixed(2)}`]}
                  labelFormatter={(lbl) => `Day ${lbl} of the month`}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#f1f5f9',
                    fontSize: '12px',
                    boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                  }}
                />
                <Legend
                  verticalAlign="top"
                  height={36}
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: '11px', fontWeight: 600 }}
                />
                <Bar
                  name="Morning Cash Inflow"
                  dataKey="MorningCash"
                  fill="#10b981"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  name="Daily Purchase Spend"
                  dataKey="DailySpend"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
