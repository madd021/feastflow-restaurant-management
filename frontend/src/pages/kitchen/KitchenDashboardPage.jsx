import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { ChefHat, Flame, PackageCheck, CheckCircle2, Filter, Clock, Radio, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import { formatElapsedTimer, PRIORITY_META } from '../../utils/format';
import { Badge, LoadingState } from '../../components/UI';

export default function KitchenDashboardPage() {
  const queryClient = useQueryClient();
  const { socket, connected } = useSocket();
  const [stationFilter, setStationFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [nowMs, setNowMs] = useState(Date.now());

  // 1-second live KDS preparation timer
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: stations = [] } = useQuery({
    queryKey: ['stations'],
    queryFn: async () => (await api.get('/menu/stations')).data.data,
  });

  const { data: orders = [], isLoading, refetch } = useQuery({
    queryKey: ['kitchen-orders', stationFilter, priorityFilter],
    queryFn: async () => {
      const params = new URLSearchParams({
        sortBy: 'priority_fifo',
        limit: '100',
      });
      if (stationFilter) params.set('station', stationFilter);
      if (priorityFilter) params.set('orderType', priorityFilter);
      return (await api.get(`/orders?${params.toString()}`)).data.data;
    },
  });

  useEffect(() => {
    if (!socket) return;
    const onNewOrder = (order) => {
      toast.success(`New ${order.orderType} Ticket #${order.orderNumber}!`);
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
    };
    const onUpdate = () => {
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
    };

    socket.on('order:created', onNewOrder);
    socket.on('order:updated', onUpdate);
    return () => {
      socket.off('order:created', onNewOrder);
      socket.off('order:updated', onUpdate);
    };
  }, [socket, queryClient]);

  const handleTransition = async (order, nextStatus) => {
    try {
      await api.patch(`/orders/${order.id}/status`, { status: nextStatus });
      toast.success(`Ticket #${order.orderNumber} → ${nextStatus}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleChangePriority = async (order, nextType) => {
    if (order.orderType === nextType) return;
    try {
      await api.patch(`/orders/${order.id}/priority`, { orderType: nextType });
      toast.success(`Ticket #${order.orderNumber} set to ${nextType}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  // Strict Priority Queue ordering: priority ASC (1=VIP, 2=Express, 3=Normal), FIFO createdAt ASC
  const sortPriorityFifo = (list) =>
    [...list].sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });

  const pendingOrders = sortPriorityFifo(orders.filter((o) => o.status === 'PENDING'));
  const preparingOrders = sortPriorityFifo(orders.filter((o) => o.status === 'PREPARING'));
  const readyOrders = sortPriorityFifo(orders.filter((o) => o.status === 'READY'));
  const completedOrders = orders
    .filter((o) => o.status === 'COMPLETED')
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 8);

  const columns = [
    {
      title: 'Pending',
      items: pendingOrders,
      icon: Clock,
      dotColor: 'bg-amber-400',
      badgeBg: 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/30',
      actionLabel: 'Accept & Start Prep',
      nextStatus: 'PREPARING',
      btnColor: 'bg-[#b8343a] hover:bg-[#99292e] text-white',
    },
    {
      title: 'Preparing',
      items: preparingOrders,
      icon: Flame,
      dotColor: 'bg-blue-400',
      badgeBg: 'bg-blue-500/20 text-blue-300 ring-1 ring-blue-500/30',
      actionLabel: 'Mark Ready for Pickup',
      nextStatus: 'READY',
      btnColor: 'bg-purple-600 hover:bg-purple-500 text-white',
    },
    {
      title: 'Ready for Pickup',
      items: readyOrders,
      icon: PackageCheck,
      dotColor: 'bg-purple-400',
      badgeBg: 'bg-purple-500/20 text-purple-300 ring-1 ring-purple-500/30',
      actionLabel: 'Complete Handover',
      nextStatus: 'COMPLETED',
      btnColor: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    },
    {
      title: 'Completed',
      items: completedOrders,
      icon: CheckCircle2,
      dotColor: 'bg-emerald-400',
      badgeBg: 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/30',
      actionLabel: null,
      nextStatus: null,
      btnColor: '',
    },
  ];

  const getTimerStyle = (minutes, isCompleted) => {
    if (isCompleted) return 'bg-slate-800 text-slate-400';
    if (minutes >= 8) return 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-500/40 animate-pulse';
    if (minutes >= 4) return 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-500/40';
    return 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30';
  };

  return (
    <div className="rounded-3xl bg-[#2a1a12] p-4 sm:p-6 text-[#fffaf5] shadow-2xl border border-[#4a2e20] space-y-6">
      {/* Warm Wood-Fired Hearth KDS Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[#b8343a] to-[#f2a431] text-white shadow">
              <ChefHat className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-2xl sm:text-3xl tracking-wide text-[#fffaf5] flex items-center gap-2.5">
                Kitchen Display System (KDS)
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300 ring-1 ring-emerald-400/30">
                  <Radio className={`h-3 w-3 ${connected ? 'animate-pulse' : ''}`} />
                  {connected ? 'LIVE SYNC' : 'POLLING'}
                </span>
              </h1>
              <p className="text-xs text-[#f1d6c1]/70 mt-0.5">
                Priority Queue: <span className="text-[#f2a431] font-bold">VIP Priority</span> •{' '}
                <span className="text-[#e89d60] font-bold">Express</span> •{' '}
                <span className="text-[#fffaf5]/80 font-bold">Normal</span> (FIFO fair scheduling)
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-[#1f120c] px-3 py-2">
            <Filter className="h-3.5 w-3.5 text-[#f2a431]" />
            <select
              value={stationFilter}
              onChange={(e) => setStationFilter(e.target.value)}
              aria-label="Filter by station"
              className="bg-transparent text-xs font-bold text-[#fffaf5] focus:outline-none"
            >
              <option value="" className="bg-[#1f120c]">All Prep Stations</option>
              {stations
                .filter((s) => !s.name.includes('Billing') && !s.name.includes('Pickup'))
                .map((s) => (
                  <option key={s.id} value={s.name} className="bg-[#1f120c]">
                    {s.name}
                  </option>
                ))}
            </select>
          </div>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
            className="rounded-xl border border-white/15 bg-[#1f120c] px-3.5 py-2 text-xs font-bold text-[#fffaf5] focus:outline-none"
          >
            <option value="">All Priorities</option>
            <option value="VIP">VIP / Urgent Only</option>
            <option value="EXPRESS">Express Only</option>
            <option value="NORMAL">Normal Only</option>
          </select>
        </div>
      </div>

      {isLoading ? (
        <LoadingState message="Syncing live kitchen tickets..." />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
          {columns.map((col) => {
            const Icon = col.icon;
            return (
              <div
                key={col.title}
                className="flex flex-col rounded-2xl border border-white/10 bg-[#1f120c]"
              >
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
                  <span className="flex items-center gap-2 text-sm font-extrabold text-[#fffaf5]">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dotColor}`} />
                    <Icon className="h-4 w-4 text-[#f1d6c1]/65" />
                    {col.title}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-extrabold ${col.badgeBg}`}>
                    {col.items.length}
                  </span>
                </div>

                <div className="flex-1 p-3 space-y-3 max-h-[72vh] overflow-y-auto">
                  {col.items.length === 0 ? (
                    <div className="py-10 text-center text-xs font-medium text-[#f1d6c1]/45">
                      No tickets in {col.title}
                    </div>
                  ) : (
                    <AnimatePresence mode="popLayout">
                      {col.items.map((order) => {
                        const priMeta = PRIORITY_META[order.orderType] || PRIORITY_META.NORMAL;
                        const isVip = order.priority === 1;
                        const isCompleted = order.status === 'COMPLETED';
                        const elapsed = formatElapsedTimer(order.createdAt, nowMs);

                        return (
                          <motion.div
                            layout
                            key={order.id}
                            initial={{ opacity: 0, scale: 0.92, y: 12 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.88, y: -8 }}
                            transition={{ type: 'spring', stiffness: 320, damping: 24 }}
                            className={`rounded-2xl border p-4 space-y-3 transition ${
                              isVip && !isCompleted
                                ? 'border-[#f2a431]/70 bg-gradient-to-b from-[#3d2118] to-[#2a1a12] shadow-[0_0_24px_-6px_rgba(242,164,49,0.4)]'
                                : 'border-white/10 bg-[#2a1a12] hover:border-[#b8343a]/60'
                            }`}
                          >
                            {/* Ticket Top Row */}
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-mono text-lg font-extrabold text-white">
                                  #{order.orderNumber}
                                </span>
                                {isVip && !isCompleted && (
                                  <Zap className="h-4 w-4 text-rose-400 animate-pulse" />
                                )}
                              </div>

                              <span
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-xs font-bold ${getTimerStyle(
                                  elapsed.minutes,
                                  isCompleted
                                )}`}
                              >
                                <Clock className="h-3 w-3" /> {elapsed.text}
                              </span>
                            </div>

                            {/* Customer & Priority Row */}
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-bold text-slate-200 truncate">
                                {order.customerName}
                              </span>
                              <Badge className={priMeta.color}>
                                P{order.priority} · {order.orderType}
                              </Badge>
                            </div>

                            {/* Dish Items */}
                            <div className="rounded-xl border border-slate-800 bg-[#0E131D] p-3 text-xs space-y-1.5">
                              {(order.items || []).map((it) => (
                                <div key={it.id} className="flex items-start justify-between gap-2">
                                  <span className="font-bold text-slate-100">
                                    <span className="font-mono text-orange-400 mr-1">{it.quantity}×</span>
                                    {it.itemName}
                                  </span>
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 shrink-0">
                                    {it.stationName}
                                  </span>
                                </div>
                              ))}
                            </div>

                            {order.notes && (
                              <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold text-amber-300">
                                Chef Note: {order.notes}
                              </p>
                            )}

                            {!isCompleted && (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-[10px] uppercase tracking-wider text-[#f1d6c1]/50 mr-auto">
                                  Priority:
                                </span>
                                {[
                                  { value: 'NORMAL', label: 'Normal' },
                                  { value: 'EXPRESS', label: 'Express' },
                                  { value: 'VIP', label: 'VIP' },
                                ].map((p) => (
                                  <button
                                    key={p.value}
                                    type="button"
                                    onClick={() => handleChangePriority(order, p.value)}
                                    className={`rounded-lg px-2 py-1 font-mono text-[10px] font-bold transition ${
                                      order.orderType === p.value
                                        ? p.value === 'VIP'
                                          ? 'bg-[#b8343a] text-white'
                                          : p.value === 'EXPRESS'
                                          ? 'bg-[#f2a431] text-[#2a1a12]'
                                          : 'bg-white/20 text-white'
                                        : 'bg-white/5 text-[#f1d6c1]/65 hover:bg-white/15 hover:text-white'
                                    }`}
                                  >
                                    {p.label}
                                  </button>
                                ))}
                              </div>
                            )}

                            {col.actionLabel && (
                              <motion.button
                                whileTap={{ scale: 0.96 }}
                                onClick={() => handleTransition(order, col.nextStatus)}
                                className={`w-full rounded-xl py-2.5 text-xs font-extrabold shadow-sm transition ${col.btnColor}`}
                              >
                                {col.actionLabel}
                              </motion.button>
                            )}
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
