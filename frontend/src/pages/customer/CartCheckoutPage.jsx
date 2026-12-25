import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  Mail,
  Gift,
  Lock,
  CheckCircle2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatINR, getImageUrl } from '../../utils/format';
import { Card, EmptyState } from '../../components/UI';
import RazorpayDummyModal from '../../components/RazorpayDummyModal';

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,100}$/;
const PHONE_REGEX = /^\d{10}$/;

export default function CartCheckoutPage() {
  const { items, updateQuantity, removeItem, clearCart, subtotal, gstRate, gstAmount, grandTotal } = useCart();
  const { user, isAuthenticated, refreshUser } = useAuth();
  const navigate = useNavigate();

  const isUnverifiedCustomer = isAuthenticated && user?.role === 'CUSTOMER' && !user?.isIdVerified;
  const availablePoints = user?.role === 'CUSTOMER' ? Number(Number(user?.loyaltyPoints || 0).toFixed(2)) : 0;
  const maxRedeemable = Number(Math.min(availablePoints, grandTotal).toFixed(2));

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState((user?.phone || '').replace(/\D/g, '').slice(0, 10));
  const [diningMode, setDiningMode] = useState('DINE_IN'); // 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY'
  const [tableNumber, setTableNumber] = useState('Table 4');
  const [applyPoints, setApplyPoints] = useState(false);
  const [pointsToRedeem, setPointsToRedeem] = useState('');
  const [notes, setNotes] = useState('');
  const [razorpayOpen, setRazorpayOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name || '');
      setCustomerPhone((prev) => prev || (user.phone || '').replace(/\D/g, '').slice(0, 10));
    }
  }, [user]);

  const placeOrderRequest = async ({ paymentMethod, paymentDetails }) => {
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
        orderType: 'NORMAL',
        paymentMethod,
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
      setRazorpayOpen(false);
      clearCart();
      setApplyPoints(false);
      setPointsToRedeem('');
      if (refreshUser) {
        await refreshUser();
      }
      toast.success(
        `Order #${created.orderNumber} paid & placed! ${
          created.pointsEarned > 0 ? `+${Number(created.pointsEarned).toFixed(2)} pts earned! ` : ''
        }${created.billEmailStatus?.sent ? `PDF bill emailed to ${user.email}` : 'PDF bill ready.'}`
      );
      navigate('/orders', { state: { highlightOrderId: created.id, newlyPlacedOrder: created } });
    } catch (err) {
      setRazorpayOpen(false);
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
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
      toast.error('Your account is pending verification before placing orders.');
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

    if (payableTotal === 0) {
      await placeOrderRequest({ paymentMethod: 'UPI', paymentDetails: { upiId: 'points@feastflow' } });
      return;
    }

    setRazorpayOpen(true);
  };

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16">
        <EmptyState
          title="Your shopping cart is empty"
          description="Explore our wood-fired pizzas, layered mocktails, burgers, South Indian classics, Chinese, biryani, and chef meals."
          action={
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-[#b8343a] px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#2a1a12] transition"
            >
              <ShoppingBag className="h-4 w-4" /> Browse Food Menu
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 text-[#2a1a12]">
      <div className="mb-7">
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-[#b8343a]">
          Express Checkout
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#2a1a12]">
          Shopping Cart &amp; Billing
        </h1>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Cart Items */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="divide-y divide-[rgba(42,26,18,0.1)] overflow-hidden">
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
                        className="h-16 w-16 rounded-2xl object-cover bg-[#f4efe7] shrink-0 shadow-sm"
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
                      <div className="flex items-center gap-2 rounded-xl border border-[rgba(42,26,18,0.16)] bg-[#f4efe7] p-1">
                        <motion.button
                          whileTap={{ scale: 0.85 }}
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="rounded-lg bg-white p-1.5 text-[#2a1a12] shadow-sm"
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
                        className="rounded-lg p-1.5 text-[#2a1a12]/45 hover:bg-rose-50 hover:text-rose-600"
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {item.customization?.breakdown?.length > 0 && (
                    <div className="rounded-xl border border-dashed border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/65 px-3.5 py-2.5">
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
                        <span>Real Customized Price (per item)</span>
                        <span className="font-mono text-[#b8343a]">{formatINR(item.price)}</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </Card>

          <div className="flex justify-between items-center px-1">
            <Link to="/menu" className="text-xs font-bold text-[#b8343a] hover:underline">
              + Add more dishes
            </Link>
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-[#2a1a12]/60 hover:text-rose-600"
            >
              Clear Cart
            </button>
          </div>
        </div>

        {/* Checkout Panel */}
        <div className="lg:col-span-5">
          <Card className="p-6 sticky top-24">
            <h2 className="text-lg font-extrabold text-[#2a1a12] mb-3">
              Order &amp; Billing Summary
            </h2>

            {!isAuthenticated && (
              <div className="mb-4 flex items-center justify-between gap-2 rounded-xl border border-[#d9942a]/40 bg-[#f1d6c1]/55 px-3.5 py-2.5 text-xs text-[#2a1a12]">
                <span>Please sign in to place your order and receive your emailed bill.</span>
                <Link to="/login" state={{ from: { pathname: '/cart' } }} className="shrink-0 font-bold text-[#b8343a] underline">
                  Sign In
                </Link>
              </div>
            )}

            <form onSubmit={handleCheckout} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#2a1a12]/60">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter your name"
                    className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/65 px-3.5 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#2a1a12]/60">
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
                    className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/65 px-3.5 py-2 font-mono text-sm text-[#2a1a12] focus:border-[#b8343a] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              {/* Restaurant Dining Service Mode + Table Selector */}
              <div className="space-y-2">
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#2a1a12]/60">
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
                          ? 'border-[#b8343a] bg-[#f1d6c1]/55 text-[#b8343a] ring-1 ring-[#b8343a]/25'
                          : 'border-[rgba(42,26,18,0.14)] text-[#2a1a12]/75 hover:border-[#2a1a12]/35'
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
                    className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/65 px-3 py-2 text-xs font-semibold text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                  >
                    {Array.from({ length: 16 }, (_, i) => `Table ${i + 1}`).map((t) => (
                      <option key={t} value={t}>
                        {t} — Restaurant Dining Hall
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Payment Gateway: Razorpay Dummy / Test Mode */}
              <div className="rounded-2xl border border-blue-200 bg-blue-50/75 p-3.5 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-[#0c2451]">
                    <CreditCard className="h-4 w-4 text-[#1a56db]" />
                    Razorpay Secure Pay
                  </span>
                  <span className="rounded bg-amber-300/90 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#0c2451]">
                    Test Mode
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  Pay securely online using <strong>UPI, Debit/Credit Card, Netbanking, or Wallet</strong> via Razorpay Dummy Checkout. No real money is charged.
                </p>
              </div>

              <div>
                <label className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#2a1a12]/60">
                  Cooking Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="E.g., Less spicy, extra cheese..."
                  className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/65 px-3.5 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:bg-white focus:outline-none"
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

              <div className="rounded-2xl border border-[rgba(42,26,18,0.12)] bg-[#f4efe7]/75 p-4 space-y-2 text-sm">
                <div className="flex justify-between text-xs text-[#2a1a12]/70">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatINR(subtotal)}</span>
                </div>
                <div className="flex justify-between text-xs text-[#2a1a12]/70">
                  <span>GST ({gstRate}%)</span>
                  <span className="font-mono">{formatINR(gstAmount)}</span>
                </div>
                {parsedRedeem > 0 && (
                  <div className="flex justify-between text-xs font-bold text-emerald-700">
                    <span>Points Discount ({parsedRedeem.toFixed(2)} pts)</span>
                    <span className="font-mono">-{formatINR(parsedRedeem)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-dashed border-[rgba(42,26,18,0.2)] pt-2.5 text-base font-extrabold text-[#2a1a12]">
                  <span>Grand Total</span>
                  <span className="font-mono text-[#b8343a]">{formatINR(payableTotal)}</span>
                </div>
                {projectedPointsEarned > 0 && (
                  <p className="text-right text-[11px] font-semibold text-amber-800">
                    You&apos;ll earn +{projectedPointsEarned.toFixed(2)} pts (10%) on this bill
                  </p>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.97 }}
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1a56db] py-3.5 text-sm font-bold text-white shadow-md hover:bg-[#0c2451] disabled:opacity-50 transition"
              >
                {submitting ? (
                  'Processing Order...'
                ) : !isAuthenticated ? (
                  <>
                    Sign In to Checkout <ArrowRight className="h-4 w-4" />
                  </>
                ) : payableTotal === 0 ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" /> Confirm Order (Paid by Points)
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" /> Pay {formatINR(payableTotal)} with Razorpay
                  </>
                )}
              </motion.button>

              {isAuthenticated && user?.email && (
                <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#2a1a12]/65">
                  <Mail className="h-3.5 w-3.5 text-[#b8343a] shrink-0" />
                  PAID PDF bill will be emailed to <strong>{user.email}</strong>
                </p>
              )}
              <p className="flex items-center justify-center gap-1.5 text-[11px] text-[#2a1a12]/55">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Verified Razorpay Test Gateway &amp; GST Tax Billing
              </p>
            </form>
          </Card>
        </div>
      </div>

      <RazorpayDummyModal
        open={razorpayOpen}
        amount={payableTotal}
        customerName={customerName}
        customerPhone={customerPhone}
        customerEmail={user?.email}
        onClose={() => setRazorpayOpen(false)}
        onSuccess={placeOrderRequest}
      />
    </div>
  );
}
