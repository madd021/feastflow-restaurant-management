import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Receipt, Download, FileDown, FileSpreadsheet, XCircle, ArrowRightCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { formatDateTime, formatINR, ORDER_STATUS_META, PAYMENT_STATUS_META, PRIORITY_META } from '../../utils/format';
import { downloadAdminReport, downloadOrderBillPdf, extractBlobErrorMessage } from '../../utils/download';
import { Badge, Card, EmptyState, LoadingState, PageHeader } from '../../components/UI';
import ReceiptModal from '../../components/ReceiptModal';

const NEXT_STATUS = {
  PENDING: 'PREPARING',
  PREPARING: 'READY',
  READY: 'COMPLETED',
};

export default function AdminOrdersPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [orderType, setOrderType] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [receiptOrder, setReceiptOrder] = useState(null);
  const [cancelOrder, setCancelOrder] = useState(null);
  const [cancelReason, setCancelReason] = useState('');

  const { data: orders = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-orders', { search, status, orderType, dateFrom, dateTo }],
    queryFn: async () => {
      const params = new URLSearchParams({ sortBy: 'newest', limit: '100' });
      if (search.trim()) params.set('search', search.trim());
      if (status) params.set('status', status);
      if (orderType) params.set('orderType', orderType);
      if (dateFrom) params.set('dateFrom', dateFrom);
      if (dateTo) params.set('dateTo', dateTo);
      return (await api.get(`/orders?${params.toString()}`)).data.data;
    },
  });

  const handleAdvanceStatus = async (order) => {
    const next = NEXT_STATUS[order.status];
    if (!next) return;
    try {
      await api.patch(`/orders/${order.id}/status`, { status: next });
      toast.success(`Order #${order.orderNumber} updated to ${next}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleChangePriority = async (order, nextType) => {
    if (order.orderType === nextType) return;
    try {
      await api.patch(`/orders/${order.id}/priority`, { orderType: nextType });
      toast.success(`Order #${order.orderNumber} priority set to ${nextType}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleCancelSubmit = async (e) => {
    e.preventDefault();
    if (!cancelReason.trim() || cancelReason.trim().length < 3) {
      toast.error('Please enter a valid cancellation reason.');
      return;
    }
    try {
      await api.post(`/orders/${cancelOrder.id}/cancel`, { reason: cancelReason.trim() });
      toast.success(`Order #${cancelOrder.orderNumber} cancelled.`);
      setCancelOrder(null);
      setCancelReason('');
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleExportOrdersReport = async (format) => {
    try {
      const p = new URLSearchParams({ format });
      if (status) p.set('status', status);
      await downloadAdminReport(
        `/reports/orders?${p.toString()}`,
        `restaurant_orders_report.${format}`,
        format === 'pdf' ? 'application/pdf' : 'text/csv'
      );
      toast.success(`Downloaded Orders ${format.toUpperCase()} report!`);
    } catch (err) {
      toast.error(await extractBlobErrorMessage(err));
    }
  };

  const handleDownloadBill = async (order) => {
    try {
      await downloadOrderBillPdf(order);
      toast.success(`Downloaded PDF bill for Order #${order.orderNumber}`);
    } catch (err) {
      toast.error(await extractBlobErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Order Management"
        badge={`${orders.length} Orders`}
        subtitle="Search, filter by date/status/priority, manage transitions, and export reports or PDF bills"
        actions={
          <>
            <button
              type="button"
              onClick={() => handleExportOrdersReport('csv')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" /> Export CSV
            </button>
            <button
              type="button"
              onClick={() => handleExportOrdersReport('pdf')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-navy-800"
            >
              <FileDown className="h-3.5 w-3.5 text-orange-400" /> Export Orders PDF
            </button>
          </>
        }
      />

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Order #, Name, Phone..."
              className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="PREPARING">Preparing</option>
            <option value="READY">Ready</option>
            <option value="COMPLETED">Completed</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select
            value={orderType}
            onChange={(e) => setOrderType(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          >
            <option value="">All Priorities</option>
            <option value="VIP">VIP / Urgent</option>
            <option value="EXPRESS">Express</option>
            <option value="NORMAL">Normal</option>
          </select>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Date from"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Date to"
            className="rounded-xl border border-slate-300 px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </Card>

      {isLoading ? (
        <LoadingState message="Loading orders..." />
      ) : orders.length === 0 ? (
        <EmptyState title="No orders found" description="Try adjusting your date, status, or search filters." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-3 px-3">Order #</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Priority</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Payment</th>
                  <th className="py-3 px-3">Total (INR)</th>
                  <th className="py-3 px-3">Created</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {orders.map((o) => {
                  const st = ORDER_STATUS_META[o.status];
                  const pri = PRIORITY_META[o.orderType] || PRIORITY_META.NORMAL;
                  const pay = PAYMENT_STATUS_META[o.payment?.status || 'PENDING'];
                  const next = NEXT_STATUS[o.status];
                  return (
                    <tr key={o.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 px-3 font-extrabold text-slate-900 dark:text-white">#{o.orderNumber}</td>
                      <td className="py-3 px-3">
                        <div className="font-semibold">{o.customerName}</div>
                        <div className="text-[11px] text-slate-400">{o.customerPhone}</div>
                      </td>
                      <td className="py-3 px-3">
                        {o.status !== 'COMPLETED' && o.status !== 'CANCELLED' ? (
                          <select
                            aria-label={`Priority for Order #${o.orderNumber}`}
                            value={o.orderType}
                            onChange={(e) => handleChangePriority(o, e.target.value)}
                            className="rounded-lg border border-[rgba(42,26,18,0.18)] bg-[#f4efe7] px-2 py-1 text-[11px] font-bold text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                          >
                            <option value="NORMAL">Normal</option>
                            <option value="EXPRESS">Express</option>
                            <option value="VIP">VIP Priority</option>
                          </select>
                        ) : (
                          <Badge className={pri.color}>{pri.label}</Badge>
                        )}
                      </td>
                      <td className="py-3 px-3"><Badge className={st?.color}>{st?.label}</Badge></td>
                      <td className="py-3 px-3"><Badge className={pay.color}>{pay.label}</Badge></td>
                      <td className="py-3 px-3 font-bold text-orange-600">{formatINR(o.totalAmount)}</td>
                      <td className="py-3 px-3 text-slate-500">{formatDateTime(o.createdAt)}</td>
                      <td className="py-3 px-3 text-right space-x-1.5 whitespace-nowrap">
                        {next && (
                          <button
                            onClick={() => handleAdvanceStatus(o)}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1 font-bold text-white hover:bg-blue-700"
                          >
                            <ArrowRightCircle className="h-3.5 w-3.5" /> {next}
                          </button>
                        )}
                        {o.status !== 'COMPLETED' && o.status !== 'CANCELLED' && (
                          <button
                            onClick={() => setCancelOrder(o)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2 py-1 font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <XCircle className="h-3.5 w-3.5" /> Cancel
                          </button>
                        )}
                        <button
                          onClick={() => handleDownloadBill(o)}
                          className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-2.5 py-1 font-bold text-white hover:bg-orange-700"
                        >
                          <Download className="h-3.5 w-3.5" /> PDF Bill
                        </button>
                        <button
                          onClick={() => setReceiptOrder(o)}
                          className="inline-flex items-center gap-1 rounded-lg bg-navy-700 px-2.5 py-1 font-bold text-white hover:bg-navy-800"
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
        </Card>
      )}

      <ReceiptModal order={receiptOrder} onClose={() => setReceiptOrder(null)} />

      {cancelOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleCancelSubmit}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900"
          >
            <h3 className="text-lg font-bold">Cancel Order #{cancelOrder.orderNumber}</h3>
            <p className="mt-1 text-xs text-slate-500">Provide an operational reason for cancelling this order.</p>
            <textarea
              required
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g., Customer requested cancellation / Item out of stock..."
              className="mt-3 w-full rounded-xl border border-slate-300 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setCancelOrder(null)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                Close
              </button>
              <button type="submit" className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700">
                Confirm Cancellation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
