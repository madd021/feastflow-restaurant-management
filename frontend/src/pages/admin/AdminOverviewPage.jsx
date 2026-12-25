import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  IndianRupee,
  ShoppingBag,
  Clock,
  CheckCircle2,
  XCircle,
  Users,
  TrendingUp,
  Award,
  RefreshCw,
  FileDown,
  FileSpreadsheet,
  Calendar,
  Percent,
} from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import api from '../../services/api';
import { formatINR } from '../../utils/format';
import { downloadAdminReport, extractBlobErrorMessage } from '../../utils/download';
import { Card, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/UI';
import { AnimatedCounter } from '../../components/MotionPrimitives';

const PIE_COLORS = ['#b8343a', '#d9942a', '#2a1a12', '#10b981', '#8d5a3f', '#f2a431'];

export default function AdminOverviewPage() {
  const [salesPeriod, setSalesPeriod] = useState('daily');
  const [dateRange, setDateRange] = useState('all');
  const [downloadingReport, setDownloadingReport] = useState('');

  const handleQuickDownload = async (endpoint, filename, mimeType) => {
    setDownloadingReport(filename);
    try {
      await downloadAdminReport(endpoint, filename, mimeType);
      toast.success(`Downloaded ${filename}`);
    } catch (err) {
      toast.error(await extractBlobErrorMessage(err));
    } finally {
      setDownloadingReport('');
    }
  };

  const { data: dash, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-dashboard', dateRange],
    queryFn: async () => (await api.get(`/analytics/dashboard?range=${dateRange}`)).data.data,
  });

  const { data: salesSeries = [] } = useQuery({
    queryKey: ['admin-sales-series', salesPeriod],
    queryFn: async () => (await api.get(`/analytics/sales?period=${salesPeriod}`)).data.data,
  });

  const { data: catAndStatus } = useQuery({
    queryKey: ['admin-cat-status'],
    queryFn: async () => (await api.get('/analytics/categories')).data.data,
  });

  const { data: productPerf = [] } = useQuery({
    queryKey: ['admin-products-perf'],
    queryFn: async () => (await api.get('/analytics/products')).data.data,
  });

  if (isLoading) return <LoadingState message="Computing live PostgreSQL analytics..." />;
  if (isError) return <ErrorState message="Failed to load dashboard analytics." onRetry={refetch} />;

  const maxProductRev = Math.max(...productPerf.map((p) => p.revenue || 0), 1);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-[rgba(42,26,18,0.12)] bg-[#fffaf5] p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#b8343a]/10 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#b8343a]">
              <Calendar className="h-3.5 w-3.5" /> FeastFlow Restaurant Telemetry
            </span>
            <p className="mt-2 font-display text-3xl sm:text-4xl text-[#2a1a12]">
              Good morning, Admin.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[rgba(42,26,18,0.14)] bg-[#f4efe7] p-1">
            {[
              { id: 'today', label: 'Today' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: 'all', label: 'All Time' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setDateRange(r.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  dateRange === r.id ? 'bg-[#101114] text-white dark:bg-[#FF7139]' : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <PageHeader
        title="Admin Analytics Dashboard"
        badge="PostgreSQL Live"
        subtitle="Executive revenue, completion rate, hourly demand, and kitchen performance metrics"
        actions={
          <>
            <button
              type="button"
              disabled={Boolean(downloadingReport)}
              onClick={() =>
                handleQuickDownload(
                  '/reports/summary?format=pdf',
                  'restaurant_executive_summary.pdf',
                  'application/pdf'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-50"
            >
              <FileDown className="h-3.5 w-3.5" /> Executive PDF
            </button>
            <button
              type="button"
              disabled={Boolean(downloadingReport)}
              onClick={() =>
                handleQuickDownload(
                  `/reports/sales?period=${salesPeriod}&format=csv`,
                  `restaurant_sales_report_${salesPeriod}.csv`,
                  'text/csv'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold shadow-sm hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111827]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-500" /> Sales CSV
            </button>
            <Link
              to="/admin/reports"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827]"
            >
              All Reports
            </Link>
            <button
              onClick={() => refetch()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111827]"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Refresh Metrics
            </button>
          </>
        }
      />

      {/* Kova KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Revenue"
          value={<AnimatedCounter value={dash.totalRevenue} formatter={(v) => formatINR(v)} />}
          subtitle={`Avg Order Value: ${formatINR(dash.averageOrderValue)}`}
          icon={IndianRupee}
          accent="green"
          trend="Computed from verified non-cancelled orders"
        />
        <StatCard
          title="Today's Revenue"
          value={<AnimatedCounter value={dash.todayRevenue} formatter={(v) => formatINR(v)} />}
          subtitle={`${dash.todayOrders} orders placed today`}
          icon={TrendingUp}
          accent="orange"
          trend="Real-time daily ledger"
        />
        <StatCard
          title="Total Orders"
          value={<AnimatedCounter value={dash.totalOrders} />}
          subtitle={`${dash.pendingOrders} Pending · ${dash.preparingOrders} Preparing`}
          icon={ShoppingBag}
          accent="navy"
          trend="Active FIFO & VIP queues"
        />
        <StatCard
          title="Registered Customers"
          value={<AnimatedCounter value={dash.totalCustomers} />}
          subtitle={`${dash.completedOrders} Completed · ${dash.cancelledOrders} Cancelled`}
          icon={Users}
          accent="purple"
          trend="Role-isolated customer accounts"
        />
      </div>

      {/* Operational KPI Strip + Completion Rate */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <Card className="p-4 flex items-center gap-3.5">
          <div className="rounded-xl bg-amber-500/10 p-2.5 text-amber-600"><Clock className="h-5 w-5" /></div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Pending</p>
            <p className="font-mono text-xl font-extrabold">{dash.pendingOrders}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3.5">
          <div className="rounded-xl bg-emerald-500/10 p-2.5 text-emerald-600"><CheckCircle2 className="h-5 w-5" /></div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Completed</p>
            <p className="font-mono text-xl font-extrabold">{dash.completedOrders}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3.5">
          <div className="rounded-xl bg-[#FF7139]/10 p-2.5 text-[#FF7139]"><Percent className="h-5 w-5" /></div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Completion Rate</p>
            <p className="font-mono text-xl font-extrabold">{dash.completionRate ?? 0}%</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3.5">
          <div className="rounded-xl bg-rose-500/10 p-2.5 text-rose-600"><XCircle className="h-5 w-5" /></div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Cancelled</p>
            <p className="font-mono text-xl font-extrabold">{dash.cancelledOrders}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-3.5 col-span-2 sm:col-span-1">
          <div className="rounded-xl bg-orange-500/10 p-2.5 text-orange-600"><Award className="h-5 w-5" /></div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Top Dish</p>
            <p className="text-sm font-extrabold truncate">{dash.popularItems?.[0]?.name || 'N/A'}</p>
          </div>
        </Card>
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Sales Revenue Trend</h3>
              <p className="text-xs text-slate-500">INR gross revenue aggregated across {salesPeriod} buckets</p>
            </div>
            <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800">
              {['daily', 'weekly', 'monthly'].map((p) => (
                <button
                  key={p}
                  onClick={() => setSalesPeriod(p)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold capitalize transition ${
                    salesPeriod === p ? 'bg-orange-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:hover:text-white'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="h-72">
            {salesSeries.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">No sales data recorded yet</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={salesSeries}>
                  <defs>
                    <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ea580c" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#ea580c" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid #1e293b',
                      borderRadius: '12px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                    formatter={(val) => formatINR(val)}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#ea580c" strokeWidth={2.5} fill="url(#salesGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-5">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Order Status Distribution</h3>
          <p className="text-xs text-slate-500 mb-4">Real-time status breakdown across all orders</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={catAndStatus?.statusDistribution || []}
                  dataKey="count"
                  nameKey="status"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {(catAndStatus?.statusDistribution || []).map((entry, idx) => (
                    <Cell key={entry.status} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-6">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Category-wise Revenue</h3>
          <p className="text-xs text-slate-500 mb-4">Performance across restaurant menu categories</p>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={catAndStatus?.categories || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid #1e293b',
                    borderRadius: '12px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                  formatter={(val) => formatINR(val)}
                />
                <Bar dataKey="revenue" fill="#ea580c" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-6">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Top-Selling Products</h3>
          <p className="text-xs text-slate-500 mb-4">Highest performing dishes by units sold & revenue</p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-2.5 font-bold uppercase tracking-wider text-[10px]">Dish</th>
                  <th className="py-2.5 font-bold uppercase tracking-wider text-[10px]">Category</th>
                  <th className="py-2.5 text-center font-bold uppercase tracking-wider text-[10px]">Units</th>
                  <th className="py-2.5 text-right font-bold uppercase tracking-wider text-[10px]">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {productPerf.slice(0, 6).map((p) => {
                  const pct = Math.max(8, Math.round((p.revenue / maxProductRev) * 100));
                  return (
                    <tr key={p.itemName} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="py-3 font-bold text-slate-900 dark:text-white">
                        <div>{p.itemName}</div>
                        <div className="mt-1 h-1.5 w-28 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div className="h-full rounded-full bg-gradient-to-r from-orange-600 to-amber-400" style={{ width: `${pct}%` }} />
                        </div>
                      </td>
                      <td className="py-3 text-slate-500">{p.category}</td>
                      <td className="py-3 text-center font-mono font-bold">{p.quantitySold}</td>
                      <td className="py-3 text-right font-mono font-extrabold text-orange-600">{formatINR(p.revenue)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      {/* Charts Row 3: Order Volume Line & Hourly Demand */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-6">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Order Volume Trend</h3>
          <p className="text-xs text-slate-500 mb-4">Order count velocity across {salesPeriod} intervals</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={salesSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101114',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="orders" stroke="#FF7139" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-6">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Hourly Demand Visualization</h3>
          <p className="text-xs text-slate-500 mb-4">Peak restaurant dining hours from PostgreSQL order timestamps</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dash.hourlyDemand || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101114',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="orders" fill="#F6B94A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
