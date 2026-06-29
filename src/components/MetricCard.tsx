import React from 'react';
import { motion } from 'motion/react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  subValue?: string;
  icon: LucideIcon;
  iconColor: string;
  bgColor: string;
  progress?: {
    value: number; // 0 to 100
    color: string;
    label?: string;
  };
  onClick?: () => void;
}

export default function MetricCard({
  title,
  value,
  subValue,
  icon: Icon,
  iconColor,
  bgColor,
  progress,
  onClick,
}: MetricCardProps) {
  const CardWrapper = onClick ? 'button' : 'div';

  return (
    <motion.div
      whileHover={onClick ? { y: -4, scale: 1.01 } : undefined}
      whileTap={onClick ? { scale: 0.99 } : undefined}
      className={`relative overflow-hidden rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-shadow hover:shadow-md dark:border-slate-800 dark:bg-slate-900 w-full text-left ${
        onClick ? 'cursor-pointer' : ''
      }`}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 dark:text-slate-500">
            {title}
          </p>
          <h3 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 dark:text-white font-display">
            {value}
          </h3>
          {subValue && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {subValue}
            </p>
          )}
        </div>
        <div className={`rounded-2xl p-4.5 ${bgColor}`}>
          <Icon className={`h-6 w-6 ${iconColor}`} />
        </div>
      </div>

      {progress && (
        <div className="mt-4">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {progress.label || 'Progress'}
            </span>
            <span className="font-bold text-slate-700 dark:text-slate-300">
              {Math.round(progress.value)}%
            </span>
          </div>
          <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(100, progress.value)}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className={`h-full rounded-full ${progress.color}`}
            />
          </div>
        </div>
      )}
    </motion.div>
  );
}
