import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  Minus,
  Trash2,
  Receipt,
  CheckCircle,
  CreditCard,
  Printer,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { useSocket } from '../../context/SocketContext';
import {
  formatDateTime,
  formatINR,
  getImageUrl,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
  PRIORITY_META,
} from '../../utils/format';
import { Badge, Card, LoadingState, PageHeader } from '../../components/UI';
import ReceiptModal from '../../components/ReceiptModal';

export default function CashierPOSPage() {
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const [tab, setTab] = useState('pos');
  const [menuSearch, setMenuSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [ticketItems, setTicketItems] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('NORMAL');
  const [paymentMethod, setPaymentMethod] = useState('CASH_AT_COUNTER');
  const [markPaidNow, setMarkPaidNow] = useState(true);
  const [placing, setPlacing] = useState(false);

  const [orderSearch, setOrderSearch] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);

  const { data: settings } = useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => (await api.get('/settings')).data.data,
  });

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/menu/categories')).data.data,
  });

  const { data: menuItems = [], isLoading: loadingMenu } = useQuery({
    queryKey: ['pos-menu', menuSearch, selectedCategory],
    queryFn: async () => {
      const params = new URLSearchParams({ available: 'true' });
      if (menuSearch.trim()) params.set('search', menuSearch.trim());
      if (selectedCategory) params.set('category', selectedCategory);
      return (await api.get(`/menu?${params.toString()}`)).data.data;
    },
  });

  const { data: recentOrders = [], isLoading: loadingOrders, refetch: refetchOrders } = useQuery({
    queryKey: ['cashier-orders', orderSearch],
    queryFn: async () => {
      const params = new URLSearchParams({ sortBy: 'newest', limit: '30' });
      if (orderSearch.trim()) params.set('search', orderSearch.trim());
      return (await api.get(`/orders?${params.toString()}`)).data.data;
    },
  });

  const searchInputRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!socket) return;
    const refresh = () => queryClient.invalidateQueries({ queryKey: ['cashier-orders'] });
    socket.on('order:created', refresh);
    socket.on('order:updated', refresh);
    socket.on('payment:updated', refresh);
    return () => {
      socket.off('order:created', refresh);
      socket.off('order:updated', refresh);
      socket.off('payment:updated', refresh);
    };
  }, [socket, queryClient]);

  const gstRate = settings?.gstRate ?? 5;
  const subtotal = Number(ticketItems.reduce((s, i) => s + i.price * i.quantity, 0).toFixed(2));
  const gstAmount = Number(((subtotal * gstRate) / 100).toFixed(2));
  const grandTotal = Number((subtotal + gstAmount).toFixed(2));

  const addToTicket = (food) => {
    setTicketItems((prev) => {
      const idx = prev.findIndex((x) => x.id === food.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { id: food.id, name: food.name, price: Number(food.price), quantity: 1 }];
    });
  };

  const updateTicketQty = (id, qty) => {
    if (qty <= 0) {
      setTicketItems((prev) => prev.filter((x) => x.id !== id));
    } else {
      setTicketItems((prev) => prev.map((x) => (x.id === id ? { ...x, quantity: qty } : x)));
    }
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    if (ticketItems.length === 0) {
      toast.error('Select at least one dish for the order.');
      return;
    }
    if (!/^[a-zA-Z\s.'-]{2,100}$/.test(customerName.trim())) {
      toast.error('Please enter a valid customer name (letters only).');
      return;
    }
    if (!/^\d{10}$/.test(customerPhone.trim())) {
      toast.error('Please enter a valid 10-digit phone number.');
      return;
    }

    setPlacing(true);
    try {
      const res = await api.post('/orders', {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        orderType,
        paymentMethod: 'CASH_AT_COUNTER',
        idempotencyKey: `pos_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        items: ticketItems.map((i) => ({ foodItemId: i.id, quantity: i.quantity })),
      });

      let order = res.data.data;

      if (markPaidNow && order.payment?.id) {
        const payRes = await api.patch(`/payments/${order.payment.id}/status`, {
          status: 'PAID',
          method: 'CASH_AT_COUNTER',
        });
        order = { ...order, payment: payRes.data.data };
      }

      toast.success(`POS Order #${order.orderNumber} generated!`);
      setTicketItems([]);
      setCustomerName('');
      setCustomerPhone('');
      setReceiptOrder(order);
      refetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPlacing(false);
    }
  };

  const handleMarkPaid = async (order) => {
    if (!order.payment?.id) return;
    try {
      const res = await api.patch(`/payments/${order.payment.id}/status`, {
        status: 'PAID',
        method: order.payment.method,
      });
      const emailStatus = res.data?.data?.billEmailStatus;
      toast.success(
        emailStatus?.sent
          ? `Payment settled for Order #${order.orderNumber} · PDF bill emailed to ${emailStatus.to}`
          : `Payment settled for Order #${order.orderNumber}`
      );
      refetchOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cashier Point of Sale (POS)"
        badge="Counter Register"
        subtitle="Rapid dish lookup, priority billing, GST calculation & instant receipt printing"
        actions={
          <div className="flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
            <button
              onClick={() => setTab('pos')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                tab === 'pos' ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              POS Terminal
            </button>
            <button
              onClick={() => setTab('transactions')}
              className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
                tab === 'transactions' ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-sm' : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Transactions ({recentOrders.length})
            </button>
          </div>
        }
      />

      {tab === 'pos' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left: Food Categories Column */}
          <div className="lg:col-span-2">
            <Card className="p-3 space-y-1.5 sticky top-24">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Categories
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('')}
                className={`w-full rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                  selectedCategory === ''
                    ? 'bg-[#101114] text-white dark:bg-[#FF7139]'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                All Items
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedCategory(c.name)}
                  className={`w-full rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
                    selectedCategory === c.name
                      ? 'bg-[#FF7139] text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </Card>
          </div>

          {/* Center: Food Products Grid + Fast Search */}
          <div className="lg:col-span-5 space-y-4">
            <Card className="p-3.5">
              <div className="relative">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  placeholder="Quick search dish or code (press / to focus)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-[#FF7139] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </Card>

            {loadingMenu ? (
              <LoadingState message="Loading counter menu..." />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {menuItems.map((food) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => addToTicket(food)}
                    className="group flex items-center justify-between gap-2.5 rounded-2xl border border-slate-200/80 bg-white p-2.5 text-left shadow-soft transition active:scale-[0.98] hover:border-[#FF7139] hover:shadow-md dark:border-slate-800 dark:bg-[#181A20]"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <img
                        src={getImageUrl(food.imageUrl)}
                        alt={food.name}
                        className="h-12 w-12 rounded-xl object-cover shrink-0 bg-slate-100"
                      />
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          #{food.foodCode}
                        </span>
                        <p className="font-bold text-xs text-slate-900 dark:text-white truncate">{food.name}</p>
                        <p className="font-mono text-xs font-extrabold text-[#FF7139] mt-0.5">
                          {formatINR(food.price)}
                        </p>
                      </div>
                    </div>
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#FF7139]/10 text-[#FF7139] group-hover:bg-[#FF7139] group-hover:text-white transition">
                      <Plus className="h-3.5 w-3.5" />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Billing Panel */}
          <div className="lg:col-span-5">
            <Card className="p-5 sm:p-6 space-y-4 sticky top-24">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-orange-500" /> Counter Billing Ticket
                </h2>
                {ticketItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setTicketItems([])}
                    className="text-xs font-bold text-rose-500 hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              {ticketItems.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs font-medium text-slate-500 dark:border-slate-800 dark:bg-slate-900/40">
                  Tap dishes on the left to build a counter order.
                </p>
              ) : (
                <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                  <AnimatePresence initial={false}>
                    {ticketItems.map((it) => (
                      <motion.div
                        layout
                        key={it.id}
                        initial={{ opacity: 0, x: 14 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="flex items-center justify-between py-2.5 text-xs"
                      >
                        <div className="min-w-0 flex-1 pr-2">
                          <p className="font-bold text-slate-900 dark:text-white truncate">{it.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">{formatINR(it.price)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <motion.button
                            whileTap={{ scale: 0.85 }}
                            type="button"
                            onClick={() => updateTicketQty(it.id, it.quantity - 1)}
                            className="rounded-lg border p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            <Minus className="h-3 w-3" />
                          </motion.button>
                          <motion.span
                            key={it.quantity}
                            initial={{ scale: 1.3 }}
                            animate={{ scale: 1 }}
                            className="w-5 text-center font-mono font-bold"
                          >
                            {it.quantity}
                          </motion.span>
                          <motion.button
                            whileTap={{ scale: 0.85 }}
                            type="button"
                            onClick={() => updateTicketQty(it.id, it.quantity + 1)}
                            className="rounded-lg border p-1 hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
                          >
                            <Plus className="h-3 w-3" />
                          </motion.button>
                          <span className="w-16 text-right font-mono font-bold">{formatINR(it.price * it.quantity)}</span>
                          <button type="button" onClick={() => updateTicketQty(it.id, 0)} className="text-rose-500">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}

              <form onSubmit={handleCreateOrder} className="space-y-3 border-t border-slate-100 pt-3 dark:border-slate-800">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Customer Name *</label>
                    <input
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Walk-in / Name"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Phone (10 Digits) *</label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="9876543210"
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Priority</label>
                    <select
                      value={orderType}
                      onChange={(e) => setOrderType(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="NORMAL">Normal</option>
                      <option value="EXPRESS">Express</option>
                      <option value="VIP">VIP Priority</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">Payment Method</label>
                    <div className="mt-1 flex items-center justify-between rounded-xl border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-amber-300">
                      <span>Cash at Counter</span>
                      <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-500">POS Only</span>
                    </div>
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={markPaidNow}
                    onChange={(e) => setMarkPaidNow(e.target.checked)}
                    className="rounded text-emerald-600"
                  />
                  Mark payment as PAID immediately upon order creation
                </label>

                <div className="rounded-2xl border border-slate-200/70 bg-slate-50 p-3.5 space-y-1.5 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                  <div className="flex justify-between text-slate-500"><span>Subtotal</span><span className="font-mono">{formatINR(subtotal)}</span></div>
                  <div className="flex justify-between text-slate-500"><span>GST ({gstRate}%)</span><span className="font-mono">{formatINR(gstAmount)}</span></div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold dark:border-slate-700">
                    <span>Grand Total</span>
                    <span className="font-mono text-orange-600 dark:text-orange-400">{formatINR(grandTotal)}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={placing || ticketItems.length === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
                >
                  <Printer className="h-4 w-4" /> {placing ? 'Generating...' : 'Generate Order & Print Receipt'}
                </button>
              </form>
            </Card>
          </div>
        </div>
      ) : (
        <Card className="p-5 space-y-4">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={orderSearch}
              onChange={(e) => setOrderSearch(e.target.value)}
              placeholder="Search order # or customer name..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {loadingOrders ? (
            <LoadingState message="Loading transactions..." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-900/60">
                  <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                    <th className="py-3 px-3 font-bold uppercase tracking-wider text-[10px]">Order #</th>
                    <th className="py-3 px-3 font-bold uppercase tracking-wider text-[10px]">Customer</th>
                    <th className="py-3 px-3 font-bold uppercase tracking-wider text-[10px]">Priority</th>
                    <th className="py-3 px-3 font-bold uppercase tracking-wider text-[10px]">Status</th>
                    <th className="py-3 px-3 font-bold uppercase tracking-wider text-[10px]">Total</th>
                    <th className="py-3 px-3 font-bold uppercase tracking-wider text-[10px]">Payment</th>
                    <th className="py-3 px-3 font-bold uppercase tracking-wider text-[10px]">Time</th>
                    <th className="py-3 px-3 text-right font-bold uppercase tracking-wider text-[10px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recentOrders.map((o) => {
                    const st = ORDER_STATUS_META[o.status];
                    const pay = PAYMENT_STATUS_META[o.payment?.status || 'PENDING'];
                    const pri = PRIORITY_META[o.orderType] || PRIORITY_META.NORMAL;
                    return (
                      <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="py-3 px-3 font-mono font-extrabold text-slate-900 dark:text-white">#{o.orderNumber}</td>
                        <td className="py-3 px-3">
                          <div className="font-bold">{o.customerName}</div>
                          <div className="font-mono text-[11px] text-slate-400">{o.customerPhone}</div>
                        </td>
                        <td className="py-3 px-3"><Badge className={pri.color}>{pri.label}</Badge></td>
                        <td className="py-3 px-3"><Badge className={st?.color}>{st?.label}</Badge></td>
                        <td className="py-3 px-3 font-mono font-bold text-orange-600">{formatINR(o.totalAmount)}</td>
                        <td className="py-3 px-3"><Badge className={pay.color}>{pay.label}</Badge></td>
                        <td className="py-3 px-3 text-slate-500">{formatDateTime(o.createdAt)}</td>
                        <td className="py-3 px-3 text-right space-x-2 whitespace-nowrap">
                          {o.payment?.status === 'PENDING' && o.status !== 'CANCELLED' && (
                            <button
                              onClick={() => handleMarkPaid(o)}
                              className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              <CheckCircle className="h-3.5 w-3.5" /> Collect Pay
                            </button>
                          )}
                          <button
                            onClick={() => setReceiptOrder(o)}
                            className="inline-flex items-center gap-1 rounded-xl bg-navy-800 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-navy-700"
                          >
                            <Receipt className="h-3.5 w-3.5" /> Receipt
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />
    </div>
  );
}
