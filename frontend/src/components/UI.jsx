import { Loader2, AlertCircle, Inbox } from 'lucide-react';
import { motion } from 'framer-motion';

export function Card({ children, className = '' }) {
  return (
    <div
      className={`rounded-2xl border border-[rgba(42,26,18,0.12)] bg-[#fffaf5] text-[#2a1a12] shadow-sm transition-colors duration-200 ${className}`}
    >
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, badge, actions }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="font-display text-3xl tracking-tight text-[#2a1a12]">
            {title}
          </h1>
          {badge && (
            <span className="inline-flex items-center rounded-full bg-[#b8343a]/10 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#b8343a] ring-1 ring-[#b8343a]/20">
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-sm text-[#2a1a12]/65">{subtitle}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  );
}

export function StatCard({ title, value, subtitle, icon: Icon, accent = 'orange', trend }) {
  const accentClasses = {
    orange: 'from-[#b8343a]/15 to-[#f2a431]/15 text-[#b8343a] ring-[#b8343a]/20',
    navy: 'from-[#2a1a12]/10 to-[#8d5a3f]/15 text-[#2a1a12] ring-[#2a1a12]/15',
    green: 'from-emerald-600/15 to-teal-500/10 text-emerald-700 ring-emerald-600/20',
    purple: 'from-[#d9942a]/15 to-[#f2a431]/20 text-[#9c6514] ring-[#d9942a]/25',
    rose: 'from-[#b8343a]/15 to-rose-500/10 text-[#b8343a] ring-[#b8343a]/20',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      whileHover={{ y: -3, scale: 1.01 }}
      className="group relative overflow-hidden rounded-2xl border border-[rgba(42,26,18,0.12)] bg-[#fffaf5] p-5 shadow-sm transition-all duration-300 hover:border-[#b8343a]/40 hover:shadow-md"
    >
      <div className="pointer-events-none absolute -right-10 -top-10 h-28 w-28 rounded-full bg-[#f2a431]/15 blur-2xl opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-[#2a1a12]/55">
            {title}
          </p>
          <p className="mt-2 font-sans text-2xl font-extrabold tracking-tight text-[#2a1a12] truncate">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1.5 text-xs font-medium text-[#2a1a12]/60 truncate">
              {subtitle}
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={`shrink-0 rounded-2xl bg-gradient-to-br p-3 ring-1 transition group-hover:scale-105 ${
              accentClasses[accent] || accentClasses.orange
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {trend && (
        <div className="mt-3 flex items-center gap-1.5 border-t border-[rgba(42,26,18,0.08)] pt-2.5 text-[11px] font-semibold text-emerald-700">
          {trend}
        </div>
      )}
    </motion.div>
  );
}

export function Badge({ children, className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${className}`}
    >
      {children}
    </span>
  );
}

export function LoadingState({ message = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-500 dark:text-slate-400">
      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-500/10 ring-1 ring-orange-500/20">
        <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
      </div>
      <p className="mt-3 text-sm font-semibold">{message}</p>
    </div>
  );
}

export function EmptyState({
  title = 'No records found',
  description = 'Try adjusting your filters or adding new records.',
  action,
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 py-14 px-6 text-center dark:border-slate-800 dark:bg-slate-900/40">
      <div className="rounded-2xl bg-slate-100 p-3.5 text-slate-400 dark:bg-slate-800">
        <Inbox className="h-7 w-7" />
      </div>
      <h3 className="mt-3.5 text-base font-bold text-slate-800 dark:text-slate-100">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message = 'Failed to load data.', onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/80 py-10 px-6 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
      <AlertCircle className="h-8 w-8 text-rose-500" />
      <p className="mt-2 text-sm font-semibold text-rose-800 dark:text-rose-200">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-3 rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
        >
          Try Again
        </button>
      )}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  onConfirm,
  onCancel,
  loading = false,
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#111827]"
      >
        <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">{title}</h3>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{message}</p>
        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`rounded-xl px-4 py-2 text-sm font-bold text-white shadow-sm ${
              danger ? 'bg-rose-600 hover:bg-rose-700' : 'bg-orange-600 hover:bg-orange-700'
            } disabled:opacity-50`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
