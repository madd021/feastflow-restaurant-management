import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CheckCheck, PackageX, Receipt, Trash2, Volume2, VolumeX, X } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';
import { drawerSpring } from '../motion/variants';

export default function NotificationDrawer({ open, onClose }) {
  const {
    notifications,
    unreadCount,
    soundEnabled,
    toggleSound,
    markAllRead,
    clearNotifications,
  } = useNotifications();

  const iconFor = (type) => {
    if (type === 'inventory') return <PackageX className="h-4 w-4 text-[#FF7139]" />;
    if (type === 'payment') return <Receipt className="h-4 w-4 text-emerald-500" />;
    return <Bell className="h-4 w-4 text-[#F6B94A]" />;
  };

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={drawerSpring}
            aria-label="Live Notification Center"
            className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#101114]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Notification Center
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Real-time order, payment & stock events ({unreadCount} unread)
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close notifications"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center justify-between border-b border-slate-100 bg-[#F8F5EF]/60 px-5 py-2.5 dark:border-slate-800 dark:bg-[#181A20]">
              <button
                type="button"
                onClick={toggleSound}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-white dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {soundEnabled ? <Volume2 className="h-3.5 w-3.5 text-[#FF7139]" /> : <VolumeX className="h-3.5 w-3.5 text-slate-400" />}
                {soundEnabled ? 'Sound Alerts On' : 'Muted'}
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={markAllRead}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300"
                >
                  <CheckCheck className="h-3.5 w-3.5" /> Mark read
                </button>
                <button
                  type="button"
                  onClick={clearNotifications}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {notifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center text-slate-400">
                  <Bell className="mb-3 h-10 w-10 opacity-40" />
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">All quiet on the wire</p>
                  <p className="mt-1 max-w-xs text-xs">
                    Live Socket.IO updates for orders, payments, and low inventory will stream right here.
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3.5 transition ${
                      n.read
                        ? 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#181A20]/60'
                        : 'border-[#FF7139]/40 bg-[#FF7139]/5 dark:border-[#FF7139]/40 dark:bg-[#FF7139]/10'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-800">
                        {iconFor(n.type)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{n.title}</p>
                          <span className="shrink-0 text-[10px] text-slate-400">
                            {new Date(n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
