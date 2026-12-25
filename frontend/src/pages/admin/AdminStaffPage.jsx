import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { UserPlus, Shield, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';
import { Badge, Card, LoadingState } from '../../components/UI';

export default function AdminStaffPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', roleName: 'CASHIER' });
  const [saving, setSaving] = useState(false);

  const { data: staff = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-staff'],
    queryFn: async () => (await api.get('/staff')).data.data,
  });

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post('/staff', form);
      toast.success(`Staff account created for ${form.name}`);
      setModalOpen(false);
      setForm({ name: '', email: '', phone: '', password: '', roleName: 'CASHIER' });
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRoleChange = async (member, newRole) => {
    try {
      await api.put(`/staff/${member.id}`, { roleName: newRole });
      toast.success(`Updated ${member.name}'s role to ${newRole}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleToggleActive = async (member) => {
    try {
      await api.put(`/staff/${member.id}`, { isActive: !member.isActive });
      toast.success(`${member.name} ${!member.isActive ? 'activated' : 'deactivated'}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Staff & Role Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Assign Administrator, Cashier, and Kitchen Staff roles
          </p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white shadow hover:bg-orange-700"
        >
          <UserPlus className="h-4 w-4" /> Add Staff Member
        </button>
      </div>

      {isLoading ? (
        <LoadingState message="Loading staff directory..." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-3 px-4">Staff Member</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4">Assigned Role</th>
                  <th className="py-3 px-4">Account Status</th>
                  <th className="py-3 px-4">Created</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {staff.map((m) => (
                  <tr key={m.id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{m.name}</p>
                      <p className="text-[11px] text-slate-400">{m.email}</p>
                    </td>
                    <td className="py-3 px-4">{m.phone || '-'}</td>
                    <td className="py-3 px-4">
                      <select
                        value={m.role}
                        onChange={(e) => handleRoleChange(m, e.target.value)}
                        aria-label={`Role for ${m.name}`}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                      >
                        <option value="ADMIN">ADMIN</option>
                        <option value="CASHIER">CASHIER</option>
                        <option value="KITCHEN_STAFF">KITCHEN_STAFF</option>
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        className={
                          m.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                        }
                      >
                        {m.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-slate-500">{formatDateTime(m.createdAt)}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleToggleActive(m)}
                        className={`rounded-lg px-3 py-1 font-semibold ${
                          m.isActive
                            ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {m.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <Shield className="h-5 w-5 text-orange-500" /> Add Staff Member
              </h3>
              <button onClick={() => setModalOpen(false)}><X className="h-5 w-5" /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Full Name *</label>
                <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Email *</label>
                <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Phone (10 Digits)</label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                  placeholder="9876543210"
                  className="mt-1 w-full rounded-xl border px-3 py-2 font-mono dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Role *</label>
                <select value={form.roleName} onChange={(e) => setForm({ ...form, roleName: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                  <option value="CASHIER">CASHIER</option>
                  <option value="KITCHEN_STAFF">KITCHEN_STAFF</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-slate-500">Initial Password *</label>
                <input type="password" required minLength={6} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="mt-1 w-full rounded-xl border px-3 py-2 dark:border-slate-700 dark:bg-slate-800" />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border px-4 py-2 text-xs font-semibold">Cancel</button>
                <button type="submit" disabled={saving} className="rounded-xl bg-orange-600 px-5 py-2 text-xs font-bold text-white">
                  {saving ? 'Creating...' : 'Create Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
