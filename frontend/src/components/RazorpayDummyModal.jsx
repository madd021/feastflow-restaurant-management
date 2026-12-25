import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ShieldCheck,
  Smartphone,
  CreditCard,
  Landmark,
  Wallet,
  Lock,
  CheckCircle2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatINR } from '../utils/format';

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,100}$/;
const UPI_REGEX = /^[a-zA-Z0-9._-]{2,}@[a-zA-Z]{2,}$/;

const BANKS = [
  'State Bank of India (SBI)',
  'HDFC Bank',
  'ICICI Bank',
  'Axis Bank',
  'Kotak Mahindra Bank',
  'Bank of Baroda',
];

const WALLETS = ['Paytm Wallet', 'PhonePe Wallet', 'Amazon Pay', 'Mobikwik'];

function isValidExpiry(mmYy) {
  const m = String(mmYy || '').trim().match(/^(\d{2})\/(\d{2})$/);
  if (!m) return false;
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return false;
  return new Date(year, month, 0, 23, 59, 59) >= new Date();
}

function makeDummyId(prefix) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz0123456789';
  let out = '';
  for (let i = 0; i < 14; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}_${out}`;
}

export default function RazorpayDummyModal({
  open,
  amount,
  customerName,
  customerPhone,
  customerEmail,
  onClose,
  onSuccess,
}) {
  const [tab, setTab] = useState('UPI'); // 'UPI' | 'CARD' | 'NET_BANKING' | 'WALLET'
  const [cardType, setCardType] = useState('DEBIT_CARD'); // 'DEBIT_CARD' | 'CREDIT_CARD'
  const [upiId, setUpiId] = useState('demo@okaxis');
  const [cardNumber, setCardNumber] = useState('4111 1111 1111 1111');
  const [cardHolder, setCardHolder] = useState(customerName || 'FeastFlow Guest');
  const [cardExpiry, setCardExpiry] = useState('12/29');
  const [cardCvv, setCardCvv] = useState('123');
  const [bankName, setBankName] = useState(BANKS[0]);
  const [walletName, setWalletName] = useState(WALLETS[0]);
  const [phase, setPhase] = useState('form'); // 'form' | 'processing' | 'success'
  const [paymentId, setPaymentId] = useState('');

  const handleCardNumberChange = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 16);
    setCardNumber(digits.replace(/(\d{4})(?=\d)/g, '$1 '));
  };

  const handleExpiryChange = (val) => {
    const digits = val.replace(/\D/g, '').slice(0, 4);
    setCardExpiry(digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits);
  };

  const handlePayNow = (e) => {
    e.preventDefault();
    if (phase !== 'form') return;

    let paymentMethod = 'UPI';
    let paymentDetails = {};

    if (tab === 'UPI') {
      if (!UPI_REGEX.test(upiId.trim())) {
        toast.error('Enter a valid UPI ID (e.g., demo@okaxis).');
        return;
      }
      paymentMethod = 'UPI';
      paymentDetails = { upiId: upiId.trim() };
    } else if (tab === 'CARD') {
      const rawDigits = cardNumber.replace(/\s+/g, '');
      if (!/^\d{16}$/.test(rawDigits)) {
        toast.error('Card number must be 16 digits.');
        return;
      }
      const holder = (cardHolder || customerName || '').trim();
      if (!NAME_REGEX.test(holder)) {
        toast.error('Enter a valid cardholder name.');
        return;
      }
      if (!isValidExpiry(cardExpiry)) {
        toast.error('Enter a valid non-expired MM/YY expiry.');
        return;
      }
      if (!/^\d{3,4}$/.test(cardCvv)) {
        toast.error('CVV must be 3 or 4 numeric digits.');
        return;
      }
      paymentMethod = cardType;
      paymentDetails = {
        cardNumber: rawDigits,
        cardHolder: holder,
        cardExpiry: cardExpiry.trim(),
        cardCvv: cardCvv.trim(),
      };
    } else if (tab === 'NET_BANKING') {
      paymentMethod = 'NET_BANKING';
      paymentDetails = { bankName };
    } else if (tab === 'WALLET') {
      // Maps cleanly to existing UPI/NET_BANKING backend enum without DB migration
      paymentMethod = 'UPI';
      paymentDetails = { upiId: `${walletName.toLowerCase().replace(/\s+/g, '')}@razorpay` };
    }

    const rzpPaymentId = makeDummyId('pay');
    const rzpOrderId = makeDummyId('order');
    setPaymentId(rzpPaymentId);
    setPhase('processing');

    setTimeout(() => {
      setPhase('success');
      setTimeout(() => {
        onSuccess({
          paymentMethod,
          paymentDetails: {
            ...paymentDetails,
            razorpayPaymentId: rzpPaymentId,
            razorpayOrderId: rzpOrderId,
          },
        });
        setPhase('form');
      }, 650);
    }, 900);
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Razorpay Test Mode Checkout"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => phase === 'form' && onClose?.()}
            className="fixed inset-0 bg-[#0b172a]/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: 'spring', stiffness: 320, damping: 26 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl"
          >
            {/* Classic Razorpay Header */}
            <div className="bg-gradient-to-r from-[#0c2451] to-[#1a56db] px-5 py-4 text-white">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow">
                    <img
                      src="/images/feastflow-icon.png"
                      alt="FeastFlow"
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-bold leading-tight">FeastFlow Restaurant</h3>
                      <span className="rounded bg-amber-400/95 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#0c2451]">
                        Test Mode
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-blue-100">Secured by Razorpay (Dummy Checkout)</p>
                  </div>
                </div>
                {phase === 'form' && (
                  <button
                    type="button"
                    aria-label="Close Razorpay checkout"
                    onClick={onClose}
                    className="rounded-lg p-1 text-white/75 hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                )}
              </div>

              <div className="mt-4 flex items-end justify-between rounded-xl bg-white/10 px-3.5 py-2.5">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-blue-100">Amount Payable</p>
                  <p className="font-mono text-2xl font-bold text-white">{formatINR(amount)}</p>
                </div>
                <div className="text-right text-[11px] text-blue-100 leading-tight">
                  <p className="truncate max-w-[160px] font-semibold text-white">{customerPhone}</p>
                  {customerEmail && <p className="truncate max-w-[160px]">{customerEmail}</p>}
                </div>
              </div>
            </div>

            {phase === 'processing' && (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center space-y-3">
                <Loader2 className="h-10 w-10 animate-spin text-[#1a56db]" />
                <p className="text-base font-bold text-slate-900">Verifying Payment...</p>
                <p className="text-xs text-slate-500">Connecting to Razorpay Test Gateway · Do not close this window</p>
              </div>
            )}

            {phase === 'success' && (
              <div className="flex flex-col items-center justify-center px-6 py-14 text-center space-y-2.5">
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-8 w-8" />
                </div>
                <p className="text-lg font-bold text-slate-900">Payment Successful!</p>
                <p className="font-mono text-xs text-slate-500">Ref: {paymentId}</p>
                <p className="text-xs text-emerald-700 font-semibold">Generating your PDF bill &amp; emailing receipt...</p>
              </div>
            )}

            {phase === 'form' && (
              <form onSubmit={handlePayNow} className="p-5 space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-blue-50 px-3 py-2 text-[11px] text-blue-900 border border-blue-100">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <Sparkles className="h-3.5 w-3.5 text-[#1a56db]" /> Demo Sandbox Payment
                  </span>
                  <span className="text-blue-700">No real money charged</span>
                </div>

                {/* Method Tabs */}
                <div className="grid grid-cols-4 gap-1.5">
                  {[
                    { id: 'UPI', label: 'UPI', icon: Smartphone },
                    { id: 'CARD', label: 'Card', icon: CreditCard },
                    { id: 'NET_BANKING', label: 'Bank', icon: Landmark },
                    { id: 'WALLET', label: 'Wallet', icon: Wallet },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setTab(m.id)}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] font-bold transition ${
                        tab === m.id
                          ? 'border-[#1a56db] bg-blue-50 text-[#1a56db]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <m.icon className="h-4 w-4" />
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>

                {/* Tab Content */}
                {tab === 'UPI' && (
                  <div className="space-y-2.5">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      UPI ID (GPay / PhonePe / Paytm)
                    </label>
                    <input
                      type="text"
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value.replace(/\s/g, ''))}
                      placeholder="yourname@okaxis"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-[#1a56db] focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-1.5">
                      {['demo@okaxis', 'guest@ybl', 'pay@paytm'].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setUpiId(preset)}
                          className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-700 hover:border-[#1a56db] hover:text-[#1a56db]"
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {tab === 'CARD' && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { id: 'DEBIT_CARD', label: 'Debit Card' },
                        { id: 'CREDIT_CARD', label: 'Credit Card' },
                      ].map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setCardType(t.id)}
                          className={`rounded-lg border py-1.5 text-xs font-bold ${
                            cardType === t.id
                              ? 'border-[#1a56db] bg-blue-50 text-[#1a56db]'
                              : 'border-slate-200 text-slate-600'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardNumber}
                      onChange={(e) => handleCardNumberChange(e.target.value)}
                      placeholder="4111 1111 1111 1111"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-[#1a56db] focus:outline-none"
                    />
                    <input
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      placeholder="Cardholder Name"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-[#1a56db] focus:outline-none"
                    />
                    <div className="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={5}
                        required
                        value={cardExpiry}
                        onChange={(e) => handleExpiryChange(e.target.value)}
                        placeholder="MM/YY"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-[#1a56db] focus:outline-none"
                      />
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        required
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="CVV"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm focus:border-[#1a56db] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {tab === 'NET_BANKING' && (
                  <div className="space-y-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Select Bank
                    </label>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold focus:border-[#1a56db] focus:outline-none"
                    >
                      {BANKS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {tab === 'WALLET' && (
                  <div className="grid grid-cols-2 gap-2">
                    {WALLETS.map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setWalletName(w)}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-bold text-left transition ${
                          walletName === w
                            ? 'border-[#1a56db] bg-blue-50 text-[#1a56db]'
                            : 'border-slate-200 text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>
                )}

                <button
                  type="submit"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1a56db] py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-[#0c2451]"
                >
                  <Lock className="h-4 w-4" />
                  Pay {formatINR(amount)} Now
                </button>

                <p className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                  Razorpay Test Mode · Simulated Payment (Zero Real Charge)
                </p>
              </form>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
