import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDownUp,
  Clock,
  IndianRupee,
  Package,
  Plus,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { formatDateTime, formatINR } from '../../utils/format';
import { Badge, Card, ErrorState, LoadingState, PageHeader, StatCard } from '../../components/UI';

const STOCK_BADGE = {
  OPTIMAL: 'bg-emerald-500/15 text-emerald-700 ring-1 ring-emerald-500/30 dark:text-emerald-300',
  LOW_STOCK: 'bg-[#FF7139]/15 text-[#FF7139] ring-1 ring-[#FF7139]/30',
  OUT_OF_STOCK: 'bg-rose-500/15 text-rose-700 ring-1 ring-rose-500/30 dark:text-rose-300',
};

export default function AdminInventoryPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [createOpen, setCreateOpen] = useState(false);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [saving, setSaving] = useState(false);

  const [newItem, setNewItem] = useState({
    name: '',
    sku: '',
    category: 'Bakery',
    unit: 'kg',
    currentStock: '25',
    minStock: '10',
    maxStock: '100',
    unitCost: '150',
    supplierName: '',
    expiryDate: '',
  });

  const [adjustForm, setAdjustForm] = useState({
    type: 'RESTOCK',
    quantity: '10',
    note: '',
  });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['admin-inventory', search, statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      return (await api.get(`/inventory?${params.toString()}`)).data.data;
    },
  });

  const { data: analytics } = useQuery({
    queryKey: ['admin-inventory-analytics'],
    queryFn: async () => (await api.get('/inventory/analytics')).data.data,
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/inventory', {
        ...newItem,
        currentStock: Number(newItem.currentStock),
        minStock: Number(newItem.minStock),
        maxStock: Number(newItem.maxStock),
        unitCost: Number(newItem.unitCost),
        expiryDate: newItem.expiryDate || null,
      });
      toast.success(`Added ${newItem.name} to PostgreSQL inventory.`);
      setCreateOpen(false);
      setNewItem({
        name: '',
        sku: '',
        category: 'Bakery',
        unit: 'kg',
        currentStock: '25',
        minStock: '10',
        maxStock: '100',
        unitCost: '150',
        supplierName: '',
        expiryDate: '',
      });
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    try {
      await api.post(`/inventory/${adjustTarget.id}/adjust`, {
        type: adjustForm.type,
        quantity: Number(adjustForm.quantity),
        note: adjustForm.note.trim() || undefined,
      });
      toast.success(`Stock updated for ${adjustTarget.name}`);
      setAdjustTarget(null);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <LoadingState message="Syncing live inventory levels from PostgreSQL..." />;
  if (isError) return <ErrorState message="Failed to load inventory data." onRetry={refetch} />;

  const items = data?.items || [];
  const summary = data?.summary || {};
  const recentMovements = data?.recentMovements || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory & Stock Control"
        badge="PostgreSQL Live"
        subtitle="Ingredient stock levels, automated low-stock warnings, expiry alerts, and movement ledger"
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#FF7139] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#e55f2a] transition"
          >
            <Plus className="h-4 w-4" /> Add Ingredient
          </button>
        }
      />

      {/* Overview KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Tracked Ingredients"
          value={summary.totalSkus || 0}
          subtitle="Active pantry & kitchen SKUs"
          icon={Package}
          accent="navy"
        />
        <StatCard
          title="Low Stock Alerts"
          value={summary.lowStockCount || 0}
          subtitle="At or below minimum threshold"
          icon={AlertTriangle}
          accent="orange"
        />
        <StatCard
          title="Expiring Soon"
          value={summary.expiringSoonCount || 0}
          subtitle="Within 5 days of shelf life"
          icon={Clock}
          accent="purple"
        />
        <StatCard
          title="Inventory Valuation"
          value={formatINR(summary.totalInventoryValue || 0)}
          subtitle="Live stock holding value"
          icon={IndianRupee}
          accent="green"
        />
      </div>

      {/* Filters */}
      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ingredient, SKU, or supplier..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-[#FF7139] focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'ALL', label: 'All Stock' },
            { id: 'LOW_STOCK', label: 'Low Stock Warnings' },
            { id: 'EXPIRING_SOON', label: 'Expiry Alerts' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                statusFilter === f.id
                  ? 'bg-[#101114] text-white dark:bg-[#FF7139]'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Main Ingredient Stock Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-[#F8F5EF] text-slate-600 dark:border-slate-800 dark:bg-[#181A20] dark:text-slate-300">
              <tr>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Ingredient / SKU</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Category</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Stock Level</th>
                <th className="px-4 py-3 font-bold uppercase tracking-wider text-[10px]">Status & Expiry</th>
                <th className="px-4 py-3 text-right font-bold uppercase tracking-wider text-[10px]">Stock Value</th>
                <th className="px-4 py-3 text-right font-bold uppercase tracking-wider text-[10px]">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-slate-900 dark:text-white">{item.name}</p>
                    <p className="text-[11px] font-mono text-slate-400">
                      {item.sku} {item.supplierName ? `· ${item.supplierName}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300">{item.category}</td>
                  <td className="px-4 py-3.5 min-w-[180px]">
                    <div className="flex items-center justify-between text-[11px] font-bold">
                      <span>
                        {item.currentStock} {item.unit}
                      </span>
                      <span className="text-slate-400">Min {item.minStock}</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.stockStatus === 'OPTIMAL'
                            ? 'bg-emerald-500'
                            : item.stockStatus === 'LOW_STOCK'
                              ? 'bg-[#FF7139]'
                              : 'bg-rose-600'
                        }`}
                        style={{ width: `${Math.max(4, item.fillPercentage)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-4 py-3.5 space-y-1">
                    <Badge className={STOCK_BADGE[item.stockStatus] || STOCK_BADGE.OPTIMAL}>
                      {item.stockStatus.replace(/_/g, ' ')}
                    </Badge>
                    {item.expiryDate && (
                      <p
                        className={`text-[11px] font-semibold ${
                          item.expiryStatus === 'EXPIRING_SOON' || item.expiryStatus === 'EXPIRED'
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-400'
                        }`}
                      >
                        {item.daysToExpiry <= 0 ? 'Expired' : `Expires in ${item.daysToExpiry}d`}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                    {formatINR(item.stockValue)}
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        setAdjustTarget(item);
                        setAdjustForm({ type: 'RESTOCK', quantity: '10', note: '' });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 hover:border-[#FF7139] hover:text-[#FF7139] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <ArrowDownUp className="h-3 w-3" /> Adjust Stock
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Bottom Grid: Category Valuation Chart + Stock Movement Audit Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-5 sm:p-6 lg:col-span-5">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#FF7139]" /> Inventory Value by Category
          </h3>
          <p className="text-xs text-slate-500 mb-4">Stock holding valuation across pantry departments</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.categories || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" opacity={0.2} />
                <XAxis dataKey="category" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#101114',
                    border: '1px solid #27272a',
                    borderRadius: '12px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                  formatter={(v) => formatINR(v)}
                />
                <Bar dataKey="totalValue" fill="#FF7139" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 sm:p-6 lg:col-span-7">
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white">Recent Stock Movements</h3>
          <p className="text-xs text-slate-500 mb-4">Transactional restock, consumption & wastage ledger</p>
          <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {recentMovements.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {m.inventoryItem?.name}{' '}
                    <span className="font-mono text-[10px] text-slate-400">({m.type})</span>
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {m.note || 'Stock movement'} · {m.performedBy?.name || 'System'}
                  </p>
                </div>
                <div className="text-right font-mono">
                  <span className={m.quantityChange >= 0 ? 'font-bold text-emerald-600' : 'font-bold text-rose-600'}>
                    {m.quantityChange >= 0 ? '+' : ''}
                    {m.quantityChange} {m.inventoryItem?.unit}
                  </span>
                  <p className="text-[10px] text-slate-400">{formatDateTime(m.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Add Ingredient Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#181A20]">
            <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Add Pantry Ingredient</h3>
              <button type="button" onClick={() => setCreateOpen(false)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="mt-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Ingredient Name *</label>
                  <input
                    required
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">SKU *</label>
                  <input
                    required
                    placeholder="ING-XYZ-09"
                    value={newItem.sku}
                    onChange={(e) => setNewItem({ ...newItem, sku: e.target.value.toUpperCase() })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Category</label>
                  <input
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Unit</label>
                  <select
                    value={newItem.unit}
                    onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  >
                    <option value="kg">kg</option>
                    <option value="L">L</option>
                    <option value="pcs">pcs</option>
                    <option value="packs">packs</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Unit Cost (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={newItem.unitCost}
                    onChange={(e) => setNewItem({ ...newItem, unitCost: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Opening Stock</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={newItem.currentStock}
                    onChange={(e) => setNewItem({ ...newItem, currentStock: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Min Alert</label>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={newItem.minStock}
                    onChange={(e) => setNewItem({ ...newItem, minStock: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Max Cap</label>
                  <input
                    type="number"
                    min="1"
                    step="0.1"
                    value={newItem.maxStock}
                    onChange={(e) => setNewItem({ ...newItem, maxStock: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Supplier Name</label>
                  <input
                    value={newItem.supplierName}
                    onChange={(e) => setNewItem({ ...newItem, supplierName: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-500">Expiry Date</label>
                  <input
                    type="date"
                    value={newItem.expiryDate}
                    onChange={(e) => setNewItem({ ...newItem, expiryDate: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setCreateOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#FF7139] px-5 py-2 text-xs font-bold text-white"
                >
                  {saving ? 'Saving...' : 'Create Ingredient'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-[#181A20]">
            <div className="flex items-center justify-between border-b pb-3 dark:border-slate-800">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Adjust Stock · {adjustTarget.name}
              </h3>
              <button type="button" onClick={() => setAdjustTarget(null)}>
                <X className="h-5 w-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleAdjust} className="mt-4 space-y-3 text-sm">
              <p className="text-xs text-slate-500">
                Available Balance: <strong>{adjustTarget.currentStock} {adjustTarget.unit}</strong>
              </p>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Movement Type</label>
                <select
                  value={adjustForm.type}
                  onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="RESTOCK">RESTOCK (+ Add)</option>
                  <option value="CONSUME">CONSUME (- Deduct)</option>
                  <option value="WASTAGE">WASTAGE (- Spoiled)</option>
                  <option value="ADJUSTMENT">ADJUSTMENT (+/- Audit)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Quantity ({adjustTarget.unit})</label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={adjustForm.quantity}
                  onChange={(e) => setAdjustForm({ ...adjustForm, quantity: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Movement Note</label>
                <input
                  placeholder="Supplier invoice or prep shift..."
                  value={adjustForm.note}
                  onChange={(e) => setAdjustForm({ ...adjustForm, note: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setAdjustTarget(null)} className="rounded-xl border px-4 py-2 text-xs font-semibold">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#FF7139] px-5 py-2 text-xs font-bold text-white"
                >
                  {saving ? 'Recording...' : 'Record Movement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
