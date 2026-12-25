import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Search, Eye, ShieldCheck, ShieldOff, Crown, FileCheck, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';
import { CUSTOMER_CATEGORY_LABELS, formatDateTime, formatINR, getImageUrl } from '../../utils/format';
import { Badge, Card, EmptyState, LoadingState } from '../../components/UI';

export default function AdminCustomersPage() {
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState(null);
  const [proofPreview, setProofPreview] = useState(null);

  const { data: customers = [], isLoading, refetch } = useQuery({
    queryKey: ['admin-customers', search],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      return (await api.get(`/customers?${params.toString()}`)).data.data;
    },
  });

  const { data: customerDetails, isLoading: loadingDetails } = useQuery({
    queryKey: ['customer-detail', selectedCustomerId],
    queryFn: async () => (await api.get(`/customers/${selectedCustomerId}`)).data.data,
    enabled: Boolean(selectedCustomerId),
  });

  const toggleStatus = async (c) => {
    try {
      await api.patch(`/customers/${c.id}/status`, { isActive: !c.isActive });
      toast.success(`Customer ${c.name} ${!c.isActive ? 'activated' : 'deactivated'}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleVip = async (c) => {
    try {
      await api.patch(`/customers/${c.id}/vip`, { isVip: !c.isVip });
      toast.success(`VIP access ${!c.isVip ? 'assigned to' : 'removed from'} ${c.name}`);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleVerifyId = async (c, status) => {
    let reason = '';
    if (status === 'REJECTED') {
      reason = window.prompt(`Reason for rejecting ${c.name}'s ID proof:`, 'ID photo is unclear or invalid') || '';
    }
    try {
      const res = await api.patch(`/customers/${c.id}/verify-id`, { status, reason });
      const data = res.data.data;
      toast.success(
        status === 'VERIFIED'
          ? `ID verified! Issued Restaurant ID: ${data.verifiedIdCode}`
          : `ID proof rejected for ${c.name}`
      );
      setProofPreview(null);
      refetch();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white">Customer Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Inspect registered customer accounts, order history, and account status
        </p>
      </div>

      <Card className="p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, email, or phone..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-4 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
      </Card>

      {isLoading ? (
        <LoadingState message="Loading customers..." />
      ) : customers.length === 0 ? (
        <EmptyState title="No customers found" description="Registered customers will appear here." />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/70">
                <tr className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Category &amp; ID Proof</th>
                  <th className="py-3 px-4">ID Verification</th>
                  <th className="py-3 px-4">Phone</th>
                  <th className="py-3 px-4 text-center">Orders</th>
                  <th className="py-3 px-4">Total Spent</th>
                  <th className="py-3 px-4">VIP Status</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td className="py-3 px-4">
                      <p className="font-bold text-slate-900 dark:text-white">{c.name}</p>
                      <p className="text-[11px] text-slate-400">{c.email}</p>
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {CUSTOMER_CATEGORY_LABELS[c.customerCategory] || c.customerCategory || 'Customer'}
                      </Badge>
                      {c.idProofUrl && (
                        <div>
                          <button
                            type="button"
                            onClick={() => setProofPreview(c)}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 hover:underline"
                          >
                            <FileCheck className="h-3 w-3" /> View ID Proof
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 space-y-1">
                      {c.isIdVerified ? (
                        <div>
                          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
                            Verified · {c.verifiedIdCode}
                          </Badge>
                        </div>
                      ) : c.idProofStatus === 'REJECTED' ? (
                        <div>
                          <Badge className="bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300">
                            Rejected
                          </Badge>
                        </div>
                      ) : (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                            Pending Review
                          </Badge>
                          {c.idProofUrl && (
                            <button
                              type="button"
                              onClick={() => handleVerifyId(c, 'VERIFIED')}
                              className="rounded-lg bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white hover:bg-emerald-700"
                            >
                              Verify &amp; Issue ID
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">{c.phone || '-'}</td>
                    <td className="py-3 px-4 text-center font-bold">{c.orderCount}</td>
                    <td className="py-3 px-4 font-bold text-orange-600">{formatINR(c.totalSpent)}</td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => toggleVip(c)}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                          c.isVip
                            ? 'bg-rose-500/15 text-rose-500 ring-1 ring-rose-500/30 hover:bg-rose-500/25'
                            : 'bg-slate-100 text-slate-500 hover:bg-orange-500/15 hover:text-orange-600 dark:bg-slate-800 dark:text-slate-400'
                        }`}
                      >
                        <Crown className="h-3 w-3" />
                        {c.isVip ? 'VIP Assigned' : 'Assign VIP'}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <Badge
                        className={
                          c.isActive
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300'
                        }
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                      <button
                        onClick={() => setSelectedCustomerId(c.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-100 dark:border-slate-700"
                      >
                        <Eye className="h-3.5 w-3.5" /> History
                      </button>
                      <button
                        onClick={() => toggleStatus(c)}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 font-semibold ${
                          c.isActive
                            ? 'border border-rose-200 text-rose-600 hover:bg-rose-50'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }`}
                      >
                        {c.isActive ? <><ShieldOff className="h-3.5 w-3.5" /> Deactivate</> : <><ShieldCheck className="h-3.5 w-3.5" /> Activate</>}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {selectedCustomerId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-extrabold">Customer Order History</h3>
              <button onClick={() => setSelectedCustomerId(null)}><X className="h-5 w-5" /></button>
            </div>
            {loadingDetails ? (
              <LoadingState message="Loading customer profile..." />
            ) : customerDetails ? (
              <div className="space-y-4 text-xs">
                <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-800/60">
                  <p className="font-bold text-sm">{customerDetails.name}</p>
                  <p className="text-slate-500">{customerDetails.email} • {customerDetails.phone || 'No phone'}</p>
                </div>
                {customerDetails.orders.length === 0 ? (
                  <p className="text-center py-6 text-slate-400">No orders placed by this customer yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {customerDetails.orders.map((o) => (
                      <div key={o.id} className="flex items-center justify-between py-2.5">
                        <div>
                          <p className="font-bold">Order #{o.orderNumber} ({o.orderType})</p>
                          <p className="text-slate-400">{formatDateTime(o.createdAt)} · {o.itemsCount} item(s)</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-orange-600">{formatINR(o.totalAmount)}</p>
                          <p className="text-[11px] font-semibold">{o.status}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        </div>
      )}
      {proofPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-extrabold">{proofPreview.name} — ID Proof</h3>
                <p className="text-xs text-slate-400">
                  Category: {CUSTOMER_CATEGORY_LABELS[proofPreview.customerCategory] || proofPreview.customerCategory}
                </p>
              </div>
              <button onClick={() => setProofPreview(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>
            {String(proofPreview.idProofUrl).toLowerCase().endsWith('.pdf') ? (
              <a
                href={getImageUrl(proofPreview.idProofUrl)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold text-white"
              >
                Open Uploaded PDF ID Proof
              </a>
            ) : (
              <img
                src={getImageUrl(proofPreview.idProofUrl)}
                alt={`${proofPreview.name} ID Proof`}
                className="max-h-96 w-full rounded-xl object-contain bg-slate-100 dark:bg-slate-800"
              />
            )}
            <div className="flex items-center justify-end gap-2 border-t pt-3 dark:border-slate-800">
              {proofPreview.idProofStatus !== 'REJECTED' && (
                <button
                  type="button"
                  onClick={() => handleVerifyId(proofPreview, 'REJECTED')}
                  className="rounded-xl border border-rose-300 px-4 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  Reject ID
                </button>
              )}
              {!proofPreview.isIdVerified && (
                <button
                  type="button"
                  onClick={() => handleVerifyId(proofPreview, 'VERIFIED')}
                  className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  Approve &amp; Issue Restaurant ID
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
