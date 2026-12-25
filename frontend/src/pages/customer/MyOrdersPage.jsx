import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { Receipt, Download, XCircle, Clock, CheckCircle2, ChefHat, PackageCheck, RefreshCw } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import {
  formatDateTime,
  formatElapsedTimer,
  formatINR,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  PRIORITY_META,
} from '../../utils/format';
import { downloadOrderBillPdf, extractBlobErrorMessage } from '../../utils/download';
import { Badge, Card, ConfirmDialog, EmptyState, ErrorState, LoadingState } from '../../components/UI';
import ReceiptModal from '../../components/ReceiptModal';

const TRACKING_STEPS = [
  { key: 'RECEIVED', label: 'Order Received', icon: Clock },
  { key: 'CONFIRMED', label: 'Confirmed', icon: Receipt },
  { key: 'PREPARING', label: 'Preparing', icon: ChefHat },
  { key: 'READY', label: 'Ready for Pickup', icon: PackageCheck },
  { key: 'COMPLETED', label: 'Completed', icon: CheckCircle2 },
];

function getStepIndexForStatus(status) {
  if (status === 'PENDING') return 1; // Order Received + Confirmed active
  if (status === 'PREPARING') return 2;
  if (status === 'READY') return 3;
  if (status === 'COMPLETED') return 4;
  return 0;
}

export default function MyOrdersPage() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const { socket } = useSocket();
  const newlyPlacedOrder = location.state?.newlyPlacedOrder || null;

  const [receiptOrder, setReceiptOrder] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);
  const [nowMs, setNowMs] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const { data: orders = [], isLoading, isError, refetch } = useQuery({
    queryKey: ['my-orders'],
    queryFn: async () => (await api.get('/orders?sortBy=newest')).data.data,
  });

  useEffect(() => {
    if (!socket) return;

    const handleUpdate = (updatedOrder) => {
      toast.success(`Order #${updatedOrder.orderNumber} is now ${updatedOrder.status}`);
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    };

    const handlePayment = () => {
      queryClient.invalidateQueries({ queryKey: ['my-orders'] });
    };

    socket.on('order:updated', handleUpdate);
    socket.on('order:created', handlePayment);
    socket.on('payment:updated', handlePayment);

    return () => {
      socket.off('order:updated', handleUpdate);
      socket.off('order:created', handlePayment);
      socket.off('payment:updated', handlePayment);
    };
  }, [socket, queryClient]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      await api.post(`/orders/${cancelTarget.id}/cancel`, {
        reason: 'Cancelled by customer before preparation',
      });
      toast.success(`Order #${cancelTarget.orderNumber} cancelled.`);
      setCancelTarget(null);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  const handleDownloadBill = async (order) => {
    setDownloadingId(order.id);
    try {
      await downloadOrderBillPdf(order);
      toast.success(`Downloaded PDF Bill for Order #${order.orderNumber}`);
    } catch (err) {
      toast.error(await extractBlobErrorMessage(err));
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-widest text-orange-600">Real-Time Socket.IO</span>
          <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
            My Orders & Live Tracking
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Follow your meal token live from kitchen preparation to pickup
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827]"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
        </button>
      </div>

      {newlyPlacedOrder && (
        <Card className="border-emerald-500/40 bg-emerald-500/10 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
              Order Confirmed · Token #{newlyPlacedOrder.orderNumber}
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
              Your food order is queued in the kitchen ({formatINR(newlyPlacedOrder.totalAmount)} incl. GST).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleDownloadBill(newlyPlacedOrder)}
              disabled={downloadingId === newlyPlacedOrder.id}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloadingId === newlyPlacedOrder.id ? 'Generating...' : 'Download PDF Bill'}
            </button>
            <button
              type="button"
              onClick={() => setReceiptOrder(newlyPlacedOrder)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <Receipt className="h-4 w-4" /> View Receipt
            </button>
          </div>
        </Card>
      )}

      {isLoading ? (
        <LoadingState message="Fetching your order timeline..." />
      ) : isError ? (
        <ErrorState message="Failed to load order history." onRetry={refetch} />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders placed yet"
          description="Your upcoming and past restaurant orders will appear here with live kitchen tracking."
        />
      ) : (
        <div className="space-y-5">
          {orders.map((order, idx) => {
            const stMeta = ORDER_STATUS_META[order.status] || { label: order.status, color: '' };
            const payMeta = PAYMENT_STATUS_META[order.payment?.status || 'PENDING'];
            const priMeta = PRIORITY_META[order.orderType] || PRIORITY_META.NORMAL;
            const currentStepIdx = getStepIndexForStatus(order.status);
            const isActive = ['PENDING', 'PREPARING', 'READY'].includes(order.status);
            const elapsed = formatElapsedTimer(order.createdAt, nowMs);
            const progressPct = currentStepIdx <= 0 ? 0 : (currentStepIdx / (TRACKING_STEPS.length - 1)) * 100;
            const estPrepLabel =
              order.status === 'READY'
                ? 'Ready at counter now'
                : order.orderType === 'VIP'
                  ? '~4–6 mins prep'
                  : order.orderType === 'EXPRESS'
                    ? '~6–8 mins prep'
                    : '~10–14 mins prep';

            return (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.05, 0.25) }}
              >
                <Card className="p-5 sm:p-6 space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-lg font-extrabold text-slate-900 dark:text-white">
                          Order #{order.orderNumber}
                        </span>
                        <Badge className={stMeta.color}>{stMeta.label}</Badge>
                        <Badge className={priMeta.color}>{priMeta.label}</Badge>
                        <Badge className={payMeta.color}>
                          {order.payment?.method?.replace(/_/g, ' ')} · {payMeta.label}
                        </Badge>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                        <span>Placed on {formatDateTime(order.createdAt)}</span>
                        {isActive && (
                          <>
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#FF7139]/10 px-2 py-0.5 font-mono text-[11px] font-bold text-[#FF7139]">
                              <Clock className="h-3 w-3" /> Elapsed {elapsed.text}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                              Est. {estPrepLabel}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Grand Total</p>
                      <p className="font-mono text-xl font-extrabold text-orange-600 dark:text-orange-400">
                        {formatINR(order.totalAmount)}
                      </p>
                    </div>
                  </div>

                  {/* Animated Progress Bar & Sonar Step Nodes */}
                  {order.status !== 'CANCELLED' ? (
                    <div className="relative pt-3">
                      <div className="absolute left-[10%] right-[10%] top-8 h-1 rounded-full bg-slate-200 dark:bg-slate-800">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${progressPct}%` }}
                          transition={{ duration: 0.7, ease: 'easeOut' }}
                          className="h-full rounded-full bg-gradient-to-r from-[#FF7139] to-[#F6B94A]"
                        />
                      </div>

                      <div className="relative grid grid-cols-5 gap-2">
                        {TRACKING_STEPS.map((step, sIdx) => {
                          const active = sIdx <= currentStepIdx;
                          const isCurrent = sIdx === currentStepIdx && order.status !== 'COMPLETED';
                          const Icon = step.icon;
                          return (
                            <div key={step.key} className="flex flex-col items-center text-center">
                              <div className="relative">
                                {isCurrent && (
                                  <motion.span
                                    animate={{ scale: [1, 1.55], opacity: [0.65, 0] }}
                                    transition={{ duration: 1.5, repeat: Infinity }}
                                    className="absolute inset-0 rounded-2xl bg-orange-500"
                                  />
                                )}
                                <div
                                  className={`relative z-10 flex h-10 w-10 items-center justify-center rounded-2xl border-2 transition ${
                                    active
                                      ? 'border-orange-500 bg-gradient-to-br from-orange-600 to-amber-500 text-white shadow-sm'
                                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-700 dark:bg-slate-800'
                                  }`}
                                >
                                  <Icon className="h-4 w-4" />
                                </div>
                              </div>
                              <span
                                className={`mt-2 text-[11px] font-bold ${
                                  active ? 'text-slate-900 dark:text-white' : 'text-slate-400'
                                }`}
                              >
                                {step.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 ring-1 ring-rose-500/20 dark:bg-rose-950/30 dark:text-rose-300">
                      Cancelled Reason: {order.cancelReason || 'Order cancelled'}
                    </div>
                  )}

                  <div className="rounded-2xl border border-slate-200/70 bg-slate-50/70 p-4 text-xs space-y-2 dark:border-slate-800 dark:bg-slate-900/50">
                    {(order.items || []).map((it) => (
                      <div key={it.id} className="flex justify-between">
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {it.quantity} × {it.itemName}{' '}
                          <span className="font-normal text-slate-400">({it.stationName})</span>
                        </span>
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{formatINR(it.subtotal)}</span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap justify-end gap-2.5 pt-1">
                    {order.status === 'PENDING' && (
                      <button
                        onClick={() => setCancelTarget(order)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 px-3.5 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
                      >
                        <XCircle className="h-4 w-4" /> Cancel Order
                      </button>
                    )}
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleDownloadBill(order)}
                      disabled={downloadingId === order.id}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-4 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                    >
                      <Download className="h-4 w-4" />
                      {downloadingId === order.id ? 'Generating...' : 'Download PDF Bill'}
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setReceiptOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-navy-800 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-navy-700 dark:bg-slate-800 dark:hover:bg-slate-700"
                    >
                      <Receipt className="h-4 w-4" /> View Receipt
                    </motion.button>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel Order #${cancelTarget?.orderNumber}?`}
        message="Are you sure you want to cancel this order? This action cannot be undone."
        confirmLabel="Yes, Cancel Order"
        danger
        loading={cancelling}
        onCancel={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}
