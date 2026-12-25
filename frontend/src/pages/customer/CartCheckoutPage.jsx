import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Landmark,
  Wallet,
  Mail,
  Crown,
  Gift,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatINR, getImageUrl } from '../../utils/format';
import { Card, EmptyState } from '../../components/UI';

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,100}$/;
const PHONE_REGEX = /^\d{10}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

const BANKS = ['State Bank of India (SBI)', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra', 'Bank of Baroda'];

function isValidExpiry(mmYy) {
  const m = String(mmYy || '').trim().match(/^(\d{2})\/(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  return new Date(year, month, 0, 23, 59, 59) >= new Date();
}

export default function CartCheckoutPage() {
  const { items, updateQuantity, removeItem, clearCart, subtotal, gstRate, gstAmount, grandTotal } = useCart();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();

  const canUseVip = Boolean(user?.isVip || user?.role === 'ADMIN');
  const isUnverifiedCustomer = isAuthenticated && user?.role === 'CUSTOMER' && !user?.isIdVerified;
  const availablePoints = user?.role === 'CUSTOMER' ? Number(Number(user?.loyaltyPoints || 0).toFixed(2)) : 0;
  const maxRedeemable = Number(Math.min(availablePoints, grandTotal).toFixed(2));

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState((user?.phone || '').replace(/\D/g, '').slice(0, 10));
  const [orderType, setOrderType] = useState('NORMAL');
  const [paymentMode, setPaymentMode] = useState('CASH_AT_COUNTER'); // 'CASH_AT_COUNTER' | 'PAY_NOW'
  const [onlineMethod, setOnlineMethod] = useState('UPI'); // 'UPI' | 'DEBIT_CARD' | 'CREDIT_CARD' | 'NET_BANKING'
  const [upiId, setUpiId] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [bankName, setBankName] = useState(BANKS[0]);
  const [diningMode, setDiningMode] = useState('DINE_IN'); // 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'
  const [tableNumber, setTableNumber] = useState('Table 4');
  const [applyPoints, setApplyPoints] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState('');
  const [notes, setNotes] = useState('');

  const parsedRedeem = applyPoints
    ? Number(Math.min(Math.max(0, Number(pointsToRedeem) || 0), maxRedeemable).toFixed(2))
    : 0;
  const payableTotal = Number(Math.max(0, grandTotal - parsedRedeem).toFixed(2));
  const projectedPointsEarned =
    isAuthenticated && user?.role === 'CUSTOMER' ? Number((payableTotal * 0.1).toFixed(2)) : 0;

  useEffect(() => {
    if (applyPoints && Number(pointsToRedeem) > maxRedeemable) {
      setPointsToRedeem(String(maxRedeemable));
    }
  }, [applyPoints, maxRedeemable, pointsToRedeem]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name || '');
      setCustomerPhone((prev) => prev || (user.phone || '').replace(/\D/g, '').slice(0, 10));
    }
  }, [user]);

  useEffect(() => {
    if (orderType === 'VIP' && !canUseVip) {
      setOrderType('NORMAL');
    }
  }, [canUseVip, orderType]);

  const handleCardNumberChange = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    const grouped = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
    setCardNumber(grouped);
  };

  const handleExpiryChange = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    if (digits.length >= 3) {
      setCardExpiry(`${digits.slice(0, 2)}/${digits.slice(2)}`);
    } else {
      setCardExpiry(digits);
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();

    if (!isAuthenticated) {
      toast.error('Please sign in first to place an order.');
      navigate('/login', { state: { from: { pathname: '/cart' } } });
      return;
    }

    if (isUnverifiedCustomer) {
      toast.error('Your ID proof must be verified by Admin before placing orders.');
      return;
    }

    if (items.length === 0) {
      toast.error('Your cart is empty.');
      return;
    }

    if (!NAME_REGEX.test(customerName.trim())) {
      toast.error('Customer name must contain only letters and spaces (2–100 chars).');
      return;
    }

    if (!PHONE_REGEX.test(customerPhone.trim())) {
      toast.error('Phone number must be exactly 10 numeric digits.');
      return;
    }

    const effectiveMethod = paymentMode === 'CASH_AT_COUNTER' ? 'CASH_AT_COUNTER' : onlineMethod;
    let paymentDetails;

    if (paymentMode === 'PAY_NOW') {
      if (onlineMethod === 'UPI') {
        if (!UPI_REGEX.test(upiId.trim())) {
          toast.error('Enter a valid UPI ID (e.g., madhav@okaxis).');
          return;
        }
        paymentDetails = { upiId: upiId.trim() };
      } else if (onlineMethod === 'DEBIT_CARD' || onlineMethod === 'CREDIT_CARD') {
        const rawDigits = cardNumber.replace(/\s+/g, '');
        if (!/^\d{16}$/.test(rawDigits)) {
          toast.error('Card number must be 16 digits.');
          return;
        }
        if (!NAME_REGEX.test(cardHolder.trim())) {
          toast.error('Enter a valid cardholder name (letters only).');
          return;
        }
        if (!isValidExpiry(cardExpiry)) {
          toast.error('Enter a valid non-expired MM/YY card expiry.');
          return;
        }
        if (!/^\d{3,4}$/.test(cardCvv)) {
          toast.error('CVV must be 3 or 4 numeric digits.');
          return;
        }
        paymentDetails = {
          cardNumber: rawDigits,
          cardHolder: cardHolder.trim(),
          cardExpiry: cardExpiry.trim(),
          cardCvv: cardCvv.trim(),
        };
      } else if (onlineMethod === 'NET_BANKING') {
        if (!bankName) {
          toast.error('Please choose a bank for Net Banking.');
          return;
        }
        paymentDetails = { bankName };
      }
    }

    setSubmitting(true);
    try {
      const idempotencyKey = `web_${user.id}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const serviceTag =
        diningMode === 'DINE_IN'
          ? `[Dine-In · ${tableNumber}]`
          : diningMode === 'TAKEAWAY'
          ? '[Takeaway]'
          : '[Delivery]';
      const combinedNotes = [serviceTag, notes.trim()].filter(Boolean).join(' ');

      const res = await api.post('/orders', {
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: user?.email,
        orderType,
        paymentMethod: effectiveMethod,
        paymentDetails,
        notes: combinedNotes,
        redeemPoints: parsedRedeem,
        idempotencyKey,
        items: items.map((i) => ({
          foodItemId: i.foodItemId || i.id,
          quantity: i.quantity,
          ...(i.customization?.type === 'PIZZA'
            ? {
                customization: {
                  type: 'PIZZA',
                  sauceId: i.customization.sauceId,
                  cheeseIds: i.customization.cheeseIds || [],
                  toppingIds: i.customization.toppingIds || [],
                },
              }
            : i.customization?.type === 'DRINK'
            ? {
                customization: {
                  type: 'DRINK',
                  glassSize: i.customization.glassSize || 'REGULAR',
                  sweetness: i.customization.sweetness || 'Balanced',
                  picks: (i.customization.picks || []).map((p) => ({
                    stepKey: p.stepKey,
                    name: p.name,
                  })),
                },
              }
            : {}),
        })),
      });

      const created = res.data.data;
      clearCart();
      setApplyPoints(false);
      setPointsToRedeem('');
      if (refreshUser) {
        await refreshUser();
      }
      toast.success(
        `Order #${created.orderNumber} placed! ${
          created.pointsEarned > 0 ? `+${Number(created.pointsEarned).toFixed(2)} pts earned! ` : ''
        }${created.billEmailStatus?.sent ? `Bill emailed to ${user.email}` : 'PDF bill ready.'}`
      );
      navigate('/orders', { state: { highlightOrderId: created.id, newlyPlacedOrder: created } });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Your shopping cart is empty"
          description="Explore our freshly prepared dishes across Fast Food, South Indian, Beverages, Chinese, and Meals counters."
          action={
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-6 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95"
            >
              <ShoppingBag className="h-4 w-4" /> Browse Food Menu
            </Link>
          }
        />
      </div>
    );
  }

  const priorityOptions = [
    { value: 'NORMAL', label: 'Normal', allowed: true },
    { value: 'EXPRESS', label: 'Express', allowed: true },
    ...(canUseVip ? [{ value: 'VIP', label: 'VIP', allowed: true }] : []),
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-7">
        <span className="text-[11px] font-bold uppercase tracking-widest text-orange-600">Express Checkout</span>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white">
          Shopping Cart &amp; Billing
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
            <AnimatePresence initial={false}>
              {items.map((item) => (
                <motion.div
                  layout
                  key={item.id}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, x: -40, height: 0 }}
                  transition={{ duration: 0.24 }}
                  className="p-4 sm:p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={getImageUrl(item.imageUrl)}
                        alt={item.name}
                        className="h-16 w-16 rounded-2xl object-cover bg-slate-100 shrink-0 shadow-sm"
                      />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-[#2a1a12]">{item.name}</h3>
                          {item.isCustomized && (
                            <span className="rounded-full bg-[#b8343a]/12 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#b8343a]">
                              Customized
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#2a1a12]/60">
                          {item.stationName} · {formatINR(item.price)} each
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                      <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1">
                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="rounded-lg bg-white p-1.5 text-slate-700 shadow-sm"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </motion.button>
                        <span className="w-7 text-center font-mono text-sm font-bold">{item.quantity}</span>
                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="rounded-lg bg-[#b8343a] p-1.5 text-white shadow-sm"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </motion.button>
                      </div>

                      <p className="w-24 text-right font-mono text-sm font-extrabold text-[#2a1a12]">
                        {formatINR(item.price * item.quantity)}
                      </p>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {item.customization?.breakdown?.length > 0 && (
                    <div className="rounded-xl border border-dashed border-[rgba(42,26,18,0.18)] bg-[#fffaf5] px-3.5 py-2.5">
                      <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#b8343a]">
                        Customizations &amp; Price Breakdown
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1">
                        {item.customization.breakdown.map((entry, idx) => (
                          <div
                            key={`${entry.group}-${entry.label}-${idx}`}
                            className="flex items-center justify-between text-xs text-[#2a1a12]/80"
                          >
                            <span>
                              <span className="font-mono text-[9px] uppercase tracking-wider text-[#2a1a12]/45 mr-1.5">
                                {entry.group}:
                              </span>
                              {entry.label}
                            </span>
                            <span className="font-mono text-[11px] font-semibold text-[#2a1a12]">
                              {formatINR(entry.price)}
                            </span>
                          </div>
                        ))}
                      </div>
                      <div className="mt-2 flex items-center justify-between border-t border-dashed border-[rgba(42,26,18,0.15)] pt-1.5 text-xs font-bold text-[#2a1a12]">
                        <span>Real Customized Price (per pizza)</span>
                        <span className="font-mono text-[#b8343a]">{formatINR(item.price)}</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </Card>

          <div className="flex justify-between items-center px-1">
            <Link to="/menu" className="text-xs font-bold text-orange-600 hover:underline">
              + Add more dishes
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-slate-500 hover:text-rose-600"
            >
              Clear Cart
            </button>
          </div>
        </div>

        {/* Checkout Panel */}
        <div className="lg:col-span-5">
          <Card className="p-6 sticky top-24">
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mb-3">
              Order &amp; Billing Summary
            </h2>

            {!isAuthenticated && (
              <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-orange-500/35 bg-orange-500/10 px-3.5 py-2.5 text-xs text-orange-700 dark:text-amber-300">
                <span>Please sign in to place your order and receive your emailed bill.</span>
                <Link to="/login" state={{ from: { pathname: '/cart' } }} className="shrink-0 font-bold underline">
                  Sign In
                </Link>
              </div>
            )}

            {isUnverifiedCustomer && (
              <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
                <strong>ID Pending Admin Verification:</strong> Once Admin verifies your ID proof, your Restaurant Guest ID is issued and checkout unlocks.
              </div>
            )}

            <form onSubmit={handleCheckout} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Phone Number (10 Digits) *
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                    placeholder="9876543210"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 font-mono text-sm focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Restaurant Dining Service Mode + Table Selector */}
              <div className="space-y-2">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Dining Service
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'DINE_IN', label: 'Dine-In' },
                    { id: 'TAKEAWAY', label: 'Takeaway' },
                    { id: 'DELIVERY', label: 'Delivery' },
                  ].map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setDiningMode(mode.id)}
                      className={`rounded-xl border py-2 text-xs font-bold transition ${
                        diningMode === mode.id
                          ? 'border-orange-600 bg-orange-50 text-orange-700 ring-1 ring-orange-500/30'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                {diningMode === 'DINE_IN' && (
                  <select
                    aria-label="Select Dining Table"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-orange-500 focus:outline-none"
                  >
                    {Array.from({ length: 16 }, (_, i) => `Table ${i + 1}`).map((t) => (
                      <option key={t} value={t}>
                        {t} — Restaurant Dining Hall
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Order Priority without Ranks; VIP only for VIP-assigned accounts */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Order Priority
                  </label>
                  {canUseVip ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-500">
                      <Crown className="h-3 w-3" /> VIP Enabled
                    </span>
                  ) : (
                    <span className="text-[10px] text-slate-400">VIP is for VIP-assigned accounts</span>
                  )}
                </div>
                <div className={`grid gap-2 ${canUseVip ? 'grid-cols-3' : 'grid-cols-2'}`}>
                  {priorityOptions.map((opt) => (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      key={opt.value}
                      type="button"
                      onClick={() => setOrderType(opt.value)}
                      className={`rounded-xl border p-2.5 text-center transition ${
                        orderType === opt.value
                          ? 'border-orange-600 bg-orange-50 text-orange-700 ring-1 ring-orange-500/30 dark:bg-orange-500/15 dark:text-orange-300'
                          : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      <span className="block text-xs font-bold">{opt.label}</span>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Payment Method: Cash at Counter vs Pay Now (UPI / Debit / Credit / Net Banking) */}
              <div className="space-y-3">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setPaymentMode('CASH_AT_COUNTER')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      paymentMode === 'CASH_AT_COUNTER'
                        ? 'border-navy-800 bg-navy-800 text-white shadow-sm dark:border-orange-500 dark:bg-orange-600'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Wallet className="h-3.5 w-3.5" /> Cash at Counter
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="button"
                    onClick={() => setPaymentMode('PAY_NOW')}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-bold transition ${
                      paymentMode === 'PAY_NOW'
                        ? 'border-navy-800 bg-navy-800 text-white shadow-sm dark:border-orange-500 dark:bg-orange-600'
                        : 'border-slate-200 text-slate-700 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" /> Pay Now
                  </motion.button>
                </div>

                {paymentMode === 'PAY_NOW' && (
                  <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-3 dark:border-slate-700/80 dark:bg-slate-900/60">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {[
                        { id: 'UPI', label: 'UPI', icon: Smartphone },
                        { id: 'DEBIT_CARD', label: 'Debit Card', icon: CreditCard },
                        { id: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard },
                        { id: 'NET_BANKING', label: 'Net Banking', icon: Landmark },
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setOnlineMethod(m.id)}
                          className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 text-[11px] font-bold transition ${
                            onlineMethod === m.id
                              ? 'border-orange-500 bg-orange-500/15 text-orange-600 dark:text-amber-300'
                              : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          <m.icon className="h-3.5 w-3.5" />
                          <span>{m.label}</span>
                        </button>
                      ))}
                    </div>

                    {onlineMethod === 'UPI' && (
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          UPI ID *
                        </label>
                        <input
                          type="text"
                          required
                          value={upiId}
                          onChange={(e) => setUpiId(e.target.value.replace(/\s/g, ''))}
                          placeholder="yourname@okaxis"
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        />
                      </div>
                    )}

                    {(onlineMethod === 'DEBIT_CARD' || onlineMethod === 'CREDIT_CARD') && (
                      <div className="space-y-2.5">
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            16-Digit {onlineMethod === 'DEBIT_CARD' ? 'Debit' : 'Credit'} Card Number *
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            required
                            value={cardNumber}
                            onChange={(e) => handleCardNumberChange(e.target.value)}
                            placeholder="1234 5678 9012 3456"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            Cardholder Name *
                          </label>
                          <input
                            type="text"
                            required
                            value={cardHolder}
                            onChange={(e) => setCardHolder(e.target.value)}
                            placeholder="Name on card"
                            className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              Expiry (MM/YY) *
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={5}
                              required
                              value={cardExpiry}
                              onChange={(e) => handleExpiryChange(e.target.value)}
                              placeholder="08/28"
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              CVV *
                            </label>
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={onlineMethod === 'CREDIT_CARD' ? 4 : 3}
                              required
                              value={cardCvv}
                              onChange={(e) =>
                                setCardCvv(
                                  e.target.value.replace(/\D/g, '').slice(0, onlineMethod === 'CREDIT_CARD' ? 4 : 3)
                                )
                              }
                              placeholder="123"
                              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {onlineMethod === 'NET_BANKING' && (
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-500">
                          Select Bank *
                        </label>
                        <select
                          value={bankName}
                          onChange={(e) => setBankName(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                        >
                          {BANKS.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Cooking Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="E.g., Less spicy, extra cheese..."
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-orange-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* Loyalty Points Redemption (10% back from previous bills, 1 pt = ₹1) */}
              {isAuthenticated && user?.role === 'CUSTOMER' && (
                <div className="rounded-2xl border border-amber-300/60 bg-amber-50/80 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 font-bold text-amber-900">
                      <Gift className="h-4 w-4 text-[#b8343a]" /> Loyalty Points
                    </span>
                    <span className="font-mono font-bold text-[#b8343a]">
                      {availablePoints.toFixed(2)} pts (₹{availablePoints.toFixed(2)})
                    </span>
                  </div>

                  {availablePoints > 0 ? (
                    <>
                      <label className="flex cursor-pointer items-center gap-2 font-semibold text-[#2a1a12]">
                        <input
                          type="checkbox"
                          checked={applyPoints}
                          onChange={(e) => {
                            const checked = e.target.checked;
                            setApplyPoints(checked);
                            setPointsToRedeem(checked ? String(maxRedeemable) : '');
                          }}
                          className="h-4 w-4 rounded accent-[#b8343a]"
                        />
                        Redeem points discount on this bill
                      </label>

                      {applyPoints && (
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            aria-label="Points to redeem"
                            min="0"
                            max={maxRedeemable}
                            step="0.01"
                            value={pointsToRedeem}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw === '') {
                                setPointsToRedeem('');
                                return;
                              }
                              const num = Number(raw);
                              if (!Number.isNaN(num)) {
                                setPointsToRedeem(String(Math.min(Math.max(0, num), maxRedeemable)));
                              }
                            }}
                            className="w-full rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-mono text-xs text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setPointsToRedeem(String(maxRedeemable))}
                            className="shrink-0 rounded-lg bg-[#2a1a12] px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase text-white hover:bg-[#b8343a]"
                          >
                            Use Max
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-[11px] text-amber-900/75">
                      Earn <strong>+{projectedPointsEarned.toFixed(2)} pts</strong> (10% of this bill) to redeem on your next order!
                    </p>
                  )}
                </div>
              )}

              <div className="rounded-2xl border border-slate-200/70 bg-slate-50/90 p-4 space-y-2 text-sm dark:border-slate-800 dark:bg-slate-900/70">
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
                  <span>GST ({gstRate}%)</span>
                  <span className="font-mono">{formatINR(gstAmount)}</span>
                </div>
                {parsedRedeem > 0 && (
                  <div className="flex justify-between text-xs font-bold text-emerald-700">
                    <span>Points Discount ({parsedRedeem.toFixed(2)} pts)</span>
                    <span className="font-mono">-{formatINR(parsedRedeem)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900 dark:border-slate-700 dark:text-white">
                  <span>Grand Total</span>
                  <span className="font-mono text-orange-600 dark:text-orange-400">{formatINR(payableTotal)}</span>
                </div>
                {projectedPointsEarned > 0 && (
                  <p className="text-right text-[11px] font-semibold text-amber-700">
                    You&apos;ll earn +{projectedPointsEarned.toFixed(2)} pts (10%) on this bill
                  </p>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 py-3.5 text-sm font-bold text-white shadow-glow hover:opacity-95 disabled:opacity-50 transition"
              >
                {submitting ? (
                  'Placing Order...'
                ) : isAuthenticated ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Confirm &amp; Place Order
                  </>
                ) : (
                  <>
                    Sign In to Checkout <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </motion.button>

              {isAuthenticated && user?.email && (
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                  <Mail className="h-3.5 w-3.5 text-orange-400 shrink-0" />
                  PDF bill will be automatically emailed to <strong className="text-slate-300">{user.email}</strong>
                </p>
              )}
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                Verified Order &amp; Tax Billing Protection
              </p>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
