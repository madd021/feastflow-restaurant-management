import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileDown, FileSpreadsheet } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatDateTime, formatINR } from '../../utils/format';
import { downloadAdminReport, extractBlobErrorMessage } from '../../utils/download';
import { Card, LoadingState } from '../../components/UI';

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState('summary'); // 'summary' | 'sales' | 'products' | 'orders'
  const [period, setPeriod] = useState('daily');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [exporting, setExporting] = useState('');

  const { data: summaryReport, isLoading: loadingSummary } = useQuery({
    queryKey: ['report-summary'],
    queryFn: async () => (await api.get('/reports/summary')).data.data,
    enabled: reportType === 'summary',
  });

  const { data: salesReport, isLoading: loadingSales } = useQuery({
    queryKey: ['report-sales', period, dateFrom, dateTo],
    queryFn: async () => {
      const p = new URLSearchParams({ period });
      if (dateFrom) p.set('dateFrom', dateFrom);
      if (dateTo) p.set('dateTo', dateTo);
      return (await api.get(`/reports/sales?${p.toString()}`)).data.data;
    },
    enabled: reportType === 'sales',
  });

  const { data: productReport = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['report-products'],
    queryFn: async () => (await api.get('/reports/products')).data.data,
    enabled: reportType === 'products',
  });

  const { data: ordersReport = [], isLoading: loadingOrders } = useQuery({
    queryKey: ['report-orders', orderStatus],
    queryFn: async () => {
      const p = new URLSearchParams();
      if (orderStatus) p.set('status', orderStatus);
      const q = p.toString();
      return (await api.get(`/reports/orders${q ? `?${q}` : ''}`)).data.data;
    },
    enabled: reportType === 'orders',
  });

  const downloadExport = async (format) => {
    setExporting(format);
    try {
      const params = new URLSearchParams({ format });
      let path = '/reports/summary';
      if (reportType === 'sales') {
        path = '/reports/sales';
        params.set('period', period);
        if (dateFrom) params.set('dateFrom', dateFrom);
        if (dateTo) params.set('dateTo', dateTo);
      } else if (reportType === 'products') {
        path = '/reports/products';
      } else if (reportType === 'orders') {
        path = '/reports/orders';
        if (orderStatus) params.set('status', orderStatus);
      }

      await downloadAdminReport(
        `${path}?${params.toString()}`,
        `restaurant_${reportType}_report.${format}`,
        format === 'pdf' ? 'application/pdf' : 'text/csv'
      );
      toast.success(`Downloaded ${format.toUpperCase()} report!`);
    } catch (err) {
      toast.error(await extractBlobErrorMessage(err));
    } finally {
      setExporting('');
    }
  };

  const isLoading = loadingSummary || loadingSales || loadingProducts || loadingOrders;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Admin Reports & Exports</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Authorized Admin export center for Executive Summary, Sales & Tax, Product Performance, and Order History (CSV & PDF)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={Boolean(exporting)}
            onClick={() => downloadExport('csv')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
            {exporting === 'csv' ? 'Exporting...' : 'Export CSV'}
          </button>
          <button
            type="button"
            disabled={Boolean(exporting)}
            onClick={() => downloadExport('pdf')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-700 px-4 py-2 text-xs font-bold text-white hover:bg-navy-800 disabled:opacity-50"
          >
            <FileDown className="h-4 w-4 text-orange-400" />
            {exporting === 'pdf' ? 'Generating PDF...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {/* Report Selector */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'summary', label: 'Executive Summary' },
            { id: 'sales', label: 'Sales & Tax Report' },
            { id: 'products', label: 'Product Performance' },
            { id: 'orders', label: 'Order History Report' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setReportType(t.id)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                reportType === t.id ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {reportType === 'sales' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Period:</span>
            {['daily', 'weekly', 'monthly'].map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`rounded-lg px-3 py-1 font-semibold capitalize ${
                  period === p ? 'bg-navy-700 text-white' : 'border border-slate-200 dark:border-slate-700'
                }`}
              >
                {p}
              </button>
            ))}
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              aria-label="Report start date"
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              aria-label="Report end date"
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
        )}

        {reportType === 'orders' && (
          <div className="flex items-center gap-2 text-xs">
            <span className="font-semibold text-slate-500">Status:</span>
            <select
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value)}
              aria-label="Filter report status"
              className="rounded-lg border border-slate-200 px-3 py-1 text-xs dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PREPARING">Preparing</option>
              <option value="READY">Ready</option>
              <option value="COMPLETED">Completed</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>
        )}
      </Card>

      {isLoading ? (
        <LoadingState message="Compiling report from PostgreSQL..." />
      ) : reportType === 'summary' && summaryReport ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr className="border-b dark:border-slate-800 text-slate-500">
                <th className="py-3 px-4">Executive Metric</th>
                <th className="py-3 px-4 text-right">Value</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {(summaryReport.metrics || []).map((row) => (
                <tr key={row.label}>
                  <td className="py-2.5 px-4 font-bold text-slate-900 dark:text-white">{row.label}</td>
                  <td className="py-2.5 px-4 text-right font-mono font-semibold text-orange-600 dark:text-orange-400">
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : reportType === 'sales' && salesReport ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Card className="p-4"><p className="text-xs text-slate-500">Orders Count</p><p className="text-xl font-extrabold">{salesReport.summary.totalOrders}</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Net Subtotal</p><p className="text-xl font-extrabold">{formatINR(salesReport.summary.totalSubtotal)}</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Total GST Collected</p><p className="text-xl font-extrabold">{formatINR(salesReport.summary.totalGst)}</p></Card>
            <Card className="p-4"><p className="text-xs text-slate-500">Gross Revenue</p><p className="text-xl font-extrabold text-orange-600">{formatINR(salesReport.summary.totalRevenue)}</p></Card>
          </div>
          <Card className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr className="border-b dark:border-slate-800 text-slate-500">
                  <th className="py-3 px-4">Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Subtotal</th>
                  <th className="py-3 px-4">GST</th>
                  <th className="py-3 px-4">Total</th>
                  <th className="py-3 px-4">Payment</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {salesReport.records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-4 font-bold">#{r.orderNumber}</td>
                    <td className="py-2.5 px-4">{r.customerName}</td>
                    <td className="py-2.5 px-4">{r.orderType}</td>
                    <td className="py-2.5 px-4">{formatINR(r.subtotal)}</td>
                    <td className="py-2.5 px-4">{formatINR(r.gstAmount)}</td>
                    <td className="py-2.5 px-4 font-bold text-orange-600">{formatINR(r.totalAmount)}</td>
                    <td className="py-2.5 px-4">{r.paymentStatus}</td>
                    <td className="py-2.5 px-4 text-slate-500">{formatDateTime(r.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      ) : reportType === 'products' ? (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr className="border-b dark:border-slate-800 text-slate-500">
                <th className="py-3 px-4">Dish Name</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Prep Station</th>
                <th className="py-3 px-4 text-center">Units Sold</th>
                <th className="py-3 px-4 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {productReport.map((p) => (
                <tr key={p.itemName}>
                  <td className="py-2.5 px-4 font-bold">{p.itemName}</td>
                  <td className="py-2.5 px-4">{p.category}</td>
                  <td className="py-2.5 px-4 text-slate-500">{p.station}</td>
                  <td className="py-2.5 px-4 text-center font-bold">{p.quantitySold}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-orange-600">{formatINR(p.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/70">
              <tr className="border-b dark:border-slate-800 text-slate-500">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Items</th>
                <th className="py-3 px-4 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ordersReport.map((o) => (
                <tr key={o.id}>
                  <td className="py-2.5 px-4 font-bold">#{o.orderNumber}</td>
                  <td className="py-2.5 px-4">{o.customerName}</td>
                  <td className="py-2.5 px-4">{o.status}</td>
                  <td className="py-2.5 px-4 text-slate-500">
                    {(o.items || []).map((i) => `${i.itemName} x${i.quantity}`).join(', ')}
                  </td>
                  <td className="py-2.5 px-4 text-right font-bold text-orange-600">{formatINR(o.totalAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
