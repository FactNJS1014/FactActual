import React from 'react';
import { cn } from '../../lib/utils';
import { PRIORITY_CONFIG, STATUS_CONFIG } from '../../lib/constants';
import { JobPriority, JobStatus } from '../../types';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'outline' | 'secondary' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
  children: React.ReactNode;
}

export function Badge({ variant = 'default', className, children, ...props }: BadgeProps) {
  const variantStyles = {
    default: 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700',
    secondary: 'bg-slate-100 text-slate-600 border-transparent dark:bg-slate-800 dark:text-slate-400',
    outline: 'border border-slate-300 text-slate-700 dark:border-slate-600 dark:text-slate-300',
    success: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    warning: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    danger: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    info: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap transition-colors',
        variantStyles[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export function StatusBadge({ status, className }: { status: JobStatus; className?: string }) {
  const conf = STATUS_CONFIG[status] || STATUS_CONFIG.PLANNED;
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap',
        conf.color,
        className
      )}
    >
      <span className={cn('w-1.5 h-1.5 rounded-full', conf.dot)} />
      {conf.label}
    </span>
  );
}

export function PriorityBadge({ priority, className }: { priority: JobPriority; className?: string }) {
  const conf = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.LOW;
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold border uppercase tracking-wider whitespace-nowrap',
        conf.color,
        className
      )}
    >
      {conf.label}
    </span>
  );
}
