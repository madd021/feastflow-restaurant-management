import { useState } from 'react';
import { Printer, Download, Mail, X, UtensilsCrossed } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../services/api';
import { formatDateTime, formatINR, ORDER_STATUS_META, PAYMENT_STATUS_META, PRIORITY_META } from '../utils/format';
import { downloadOrderBillPdf, extractBlobErrorMessage } from '../utils/download';

export default function ReceiptModal({ order, onClose }) {
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [emailingBill, setEmailingBill] = useState(false);
  const [showEmailInput, setShowEmailInput] = useState(false);
  const [targetEmail, setTargetEmail] = useState('');
  if (!order) return null;

  const statusMeta = ORDER_STATUS_META[order.status] || { label: order.status, color: '' };
  const priMeta = PRIORITY_META[order.orderType] || { label: order.orderType, color: '' };
  const payMeta = PAYMENT_STATUS_META[order.payment?.status || 'PENDING'];

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    setDownloadingPdf(true);
    try {
      await downloadOrderBillPdf(order);
      toast.success(`Downloaded PDF bill for Order #${order.orderNumber}`);
    } catch (err) {
      toast.error(await extractBlobErrorMessage(err));
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleEmailBill = async (e) => {
    e?.preventDefault?.();
    setEmailingBill(true);
    try {
      const payload = targetEmail.trim() ? { email: targetEmail.trim() } : {};
      const res = await api.post(`/orders/${order.id}/email-bill`, payload);
      const status = res.data?.data;
      if (status?.mode === 'local-preview') {
        toast(res.data?.message || `Bill queued in preview mode for ${status?.to}`, { icon: '⚠️' });
      } else {
        toast.success(`PDF bill emailed to ${status?.to || targetEmail}!`);
      }
      setShowEmailInput(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setEmailingBill(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2a1a12]/70 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto drop-shadow-2xl">
        <div className="rounded-t-[8px] border border-[rgba(42,26,18,0.16)] bg-[#fffaf5] text-[#2a1a12]">
        <div className="no-print flex items-center justify-between border-b border-dashed border-[rgba(42,26,18,0.18)] bg-[#f1d6c1]/45 px-6 py-4">
          <div>
            <h3 className="font-display text-xl text-[#2a1a12]">
              Order Receipt #{order.orderNumber}
            </h3>
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/60">Tax Invoice &amp; Kitchen Token</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEmailInput((v) => !v)}
              disabled={emailingBill}
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(42,26,18,0.2)] bg-white px-3 py-2 text-xs font-semibold text-[#2a1a12] shadow-sm hover:border-[#b8343a] hover:text-[#b8343a] disabled:opacity-50"
            >
              <Mail className="h-4 w-4" />
              {emailingBill ? 'Sending...' : 'Email Bill'}
            </button>
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={downloadingPdf}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#b8343a] px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              {downloadingPdf ? 'Generating...' : 'Download PDF Bill'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2a1a12] px-3 py-2 text-xs font-semibold text-[#fffaf5] shadow-sm hover:bg-[#3f2417]"
            >
              <Printer className="h-4 w-4" />
              Print
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="rounded-full p-1.5 text-[#2a1a12]/60 hover:bg-[#e9c9b0]/60"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {showEmailInput && (
          <form
            onSubmit={handleEmailBill}
            className="no-print flex flex-wrap items-center gap-2 border-b border-dashed border-[rgba(42,26,18,0.16)] bg-[#f4efe7] px-6 py-3"
          >
            <input
              type="email"
              value={targetEmail}
              onChange={(e) => setTargetEmail(e.target.value)}
              placeholder="Customer email (leave blank for account email)"
              className="min-w-[200px] flex-1 rounded-full border border-[rgba(42,26,18,0.2)] bg-white px-3.5 py-1.5 text-xs text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
            />
            <button
              type="submit"
              disabled={emailingBill}
              className="rounded-full bg-[#b8343a] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2a1a12] disabled:opacity-50"
            >
              {emailingBill ? 'Sending...' : 'Send PDF'}
            </button>
          </form>
        )}

        <div className="p-6 space-y-5 text-sm">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-800 to-orange-600 text-white shadow">
              <UtensilsCrossed className="h-5 w-5" />
            </div>
            <p className="mt-2.5 text-base font-extrabold uppercase tracking-wide text-slate-900 dark:text-white">
              FeastFlow Artisan Restaurant
            </p>
            <p className="text-xs text-[#2a1a12]/60">
              42 Bistro Promenade, Culinary District • Official GST Tax Receipt
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/70 bg-slate-50/80 p-4 text-xs dark:border-slate-800 dark:bg-slate-900/60">
            <div>
              <p className="text-slate-500">Order Token</p>
              <p className="font-mono text-sm font-bold text-slate-900 dark:text-white">#{order.orderNumber}</p>
            </div>
            <div>
              <p className="text-slate-500">Order Time</p>
              <p className="font-semibold text-slate-900 dark:text-white">{formatDateTime(order.createdAt)}</p>
            </div>
            <div>
              <p className="text-slate-500">Customer</p>
              <p className="font-semibold text-slate-900 dark:text-white">{order.customerName}</p>
            </div>
            <div>
              <p className="text-slate-500">Phone / Token</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-white">{order.customerPhone}</p>
            </div>
            <div>
              <p className="text-slate-500">Lane Priority</p>
              <p className="font-bold text-slate-900 dark:text-white">{priMeta.label}</p>
            </div>
            <div>
              <p className="text-slate-500">Kitchen Status</p>
              <p className="font-bold text-slate-900 dark:text-white">{statusMeta.label}</p>
            </div>
          </div>

          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-700">
                <th className="py-2 font-bold uppercase tracking-wider text-[10px]">Item</th>
                <th className="py-2 text-center font-bold uppercase tracking-wider text-[10px]">Qty</th>
                <th className="py-2 text-right font-bold uppercase tracking-wider text-[10px]">Rate</th>
                <th className="py-2 text-right font-bold uppercase tracking-wider text-[10px]">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(order.items || []).map((it) => (
                <tr key={it.id}>
                  <td className="py-2.5 pr-3 font-semibold text-slate-900 dark:text-slate-100">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span>{it.itemName}</span>
                      {String(it.itemName || '').startsWith('Custom ') && (
                        <span className="rounded-full bg-[#b8343a]/12 px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#b8343a]">
                          Customized
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] font-normal text-slate-400">{it.stationName}</div>
                  </td>
                  <td className="py-2.5 text-center font-mono">{it.quantity}</td>
                  <td className="py-2.5 text-right font-mono">{formatINR(it.unitPrice)}</td>
                  <td className="py-2.5 text-right font-mono font-bold">{formatINR(it.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="space-y-2 border-t border-dashed border-slate-300 pt-3.5 dark:border-slate-700">
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>Subtotal</span>
              <span className="font-mono">{formatINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between text-xs text-slate-600 dark:text-slate-300">
              <span>GST ({order.gstRate}%)</span>
              <span className="font-mono">{formatINR(order.gstAmount)}</span>
            </div>
            {Number(order.pointsDiscount || 0) > 0 && (
              <div className="flex justify-between text-xs font-bold text-emerald-700">
                <span>Loyalty Points Discount ({Number(order.pointsRedeemed || order.pointsDiscount).toFixed(2)} pts)</span>
                <span className="font-mono">-{formatINR(order.pointsDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2.5 text-base font-extrabold text-slate-900 dark:border-slate-700 dark:text-white">
              <span>Grand Total</span>
              <span className="font-mono text-orange-600 dark:text-orange-400">{formatINR(order.totalAmount)}</span>
            </div>
            {Number(order.pointsEarned || 0) > 0 && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-center text-[11px] font-bold text-amber-800">
                Earned +{Number(order.pointsEarned).toFixed(2)} pts (10% back for your next bill!)
              </div>
            )}
          </div>

          <div className="flex items-center justify-between rounded-xl border border-slate-200/70 bg-slate-50 px-4 py-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
            <span>
              Method: <strong className="uppercase">{order.payment?.method?.replace(/_/g, ' ') || 'CASH AT COUNTER'}</strong>
            </span>
            <span className={`rounded-full px-2.5 py-0.5 font-bold ${payMeta?.color}`}>
              {payMeta?.label}
            </span>
          </div>

          <p className="pt-1 text-center font-mono text-[10px] uppercase tracking-wider text-[#2a1a12]/55">
            Thank you for dining with FeastFlow · Sunlit Culinary Atelier
          </p>
        </div>
        </div>
        <div className="ombra-scallop" />
      </div>
    </div>
  );
}
