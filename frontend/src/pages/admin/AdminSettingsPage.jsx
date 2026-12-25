import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Settings, Save, History } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';
import { Card, LoadingState } from '../../components/UI';

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    canteenName: '',
    gstRate: 5,
    contactPhone: '',
    contactEmail: '',
    address: '',
    specialOfferText: '',
    isAcceptingOrders: true,
  });
  const [saving, setSaving] = useState(false);

  const { data: settings, isLoading } = useQuery({
    queryKey: ['system-settings'],
    queryFn: async () => (await api.get('/settings')).data.data,
  });

  const { data: auditLogs = [] } = useQuery({
    queryKey: ['audit-logs'],
    queryFn: async () => (await api.get('/audit-logs?limit=25')).data.data,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        canteenName: settings.canteenName || '',
        gstRate: settings.gstRate ?? 5,
        contactPhone: settings.contactPhone || '',
        contactEmail: settings.contactEmail || '',
        address: settings.address || '',
        specialOfferText: settings.specialOfferText || '',
        isAcceptingOrders: Boolean(settings.isAcceptingOrders),
      });
    }
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/settings', {
        ...form,
        gstRate: Number(form.gstRate),
      });
      queryClient.invalidateQueries({ queryKey: ['system-settings'] });
      toast.success('System settings updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <LoadingState message="Loading settings..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">System Settings & Audit Trail</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Configure GST tax rate, restaurant banner, and inspect security audit logs
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="p-6 lg:col-span-6">
          <h2 className="text-base font-extrabold flex items-center gap-2 mb-4">
            <Settings className="h-5 w-5 text-orange-500" /> Restaurant Configuration
          </h2>
          <form onSubmit={handleSave} className="space-y-4 text-sm">
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Restaurant Name</label>
              <input value={form.canteenName} onChange={(e) => setForm({ ...form, canteenName: e.target.value })} className="mt-1 w-full rounded-xl border px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">GST Rate (%)</label>
                <input type="number" step="0.1" min="0" max="28" value={form.gstRate} onChange={(e) => setForm({ ...form, gstRate: e.target.value })} className="mt-1 w-full rounded-xl border px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Contact Phone</label>
                <input value={form.contactPhone} onChange={(e) => setForm({ ...form, contactPhone: e.target.value })} className="mt-1 w-full rounded-xl border px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Contact Email</label>
              <input type="email" value={form.contactEmail} onChange={(e) => setForm({ ...form, contactEmail: e.target.value })} className="mt-1 w-full rounded-xl border px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Address</label>
              <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="mt-1 w-full rounded-xl border px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase text-slate-500">Special Offer Ribbon</label>
              <input value={form.specialOfferText} onChange={(e) => setForm({ ...form, specialOfferText: e.target.value })} className="mt-1 w-full rounded-xl border px-3.5 py-2 dark:border-slate-700 dark:bg-slate-800" />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold">
              <input type="checkbox" checked={form.isAcceptingOrders} onChange={(e) => setForm({ ...form, isAcceptingOrders: e.target.checked })} />
              Restaurant is currently open and accepting orders
            </label>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-orange-700">
              <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Configuration'}
            </button>
          </form>
        </Card>

        <Card className="p-6 lg:col-span-6 space-y-4">
          <h2 className="text-base font-extrabold flex items-center gap-2">
            <History className="h-5 w-5 text-navy-600 dark:text-orange-400" /> Recent Security & Audit Logs
          </h2>
          <div className="max-h-[430px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono font-bold text-orange-600">{log.action}</span>
                  <p className="text-slate-600 dark:text-slate-300">
                    {log.user?.name || 'System'} ({log.user?.role?.name || 'N/A'}) · {log.entityType}
                  </p>
                </div>
                <span className="text-[11px] text-slate-400 shrink-0">{formatDateTime(log.createdAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
