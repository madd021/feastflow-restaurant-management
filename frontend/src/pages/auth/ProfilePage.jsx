import { useState } from 'react';
import { User, Lock, Save, ShieldCheck, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';
import { CUSTOMER_CATEGORY_LABELS } from '../../utils/format';
import { Badge, Card } from '../../components/UI';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingPass, setSavingPass] = useState(false);

  const [proofCategory, setProofCategory] = useState('VISITOR');
  const [proofFile, setProofFile] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);

  const handleUploadProof = async (e) => {
    e.preventDefault();
    if (!proofFile) {
      toast.error('Select your ID proof file first.');
      return;
    }
    const fd = new FormData();
    fd.append('customerCategory', proofCategory);
    fd.append('idProof', proofFile);
    setUploadingProof(true);
    try {
      const res = await api.post('/auth/id-proof', fd);
      updateUser(res.data.data);
      setProofFile(null);
      toast.success('ID proof uploaded! Awaiting Admin verification.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingProof(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put('/auth/profile', { name, phone });
      updateUser(res.data.data);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await api.post('/auth/change-password', passwords);
      setPasswords({ currentPassword: '', newPassword: '' });
      toast.success('Password changed successfully!');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPass(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 space-y-6">
      <div>
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
          {user?.role === 'KITCHEN_STAFF' ? 'Kitchen' : user?.role === 'CUSTOMER' ? 'Customer' : user?.role?.replace('_', ' ')} Account
        </span>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl text-[#2a1a12]">Account Profile &amp; Security</h1>
        <p className="text-sm text-[#2a1a12]/65">
          Manage your personal details, loyalty points, and password
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <Card className="p-6">
          <div className="flex items-center gap-2 text-[#b8343a] font-bold mb-4">
            <User className="h-5 w-5" /> Personal Information
          </div>
          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2a1a12]/60">Email</label>
              <input
                disabled
                value={user?.email || ''}
                className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.14)] bg-[#f4efe7] px-3.5 py-2 text-sm text-[#2a1a12]/60"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2a1a12]/60">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-white px-3.5 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2a1a12]/60">Phone (10 Digits)</label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-white px-3.5 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="inline-flex items-center gap-2 rounded-full bg-[#2a1a12] px-5 py-2 text-sm font-semibold text-[#fffaf5] hover:bg-[#b8343a] transition"
            >
              <Save className="h-4 w-4" /> {savingProfile ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 text-[#b8343a] font-bold mb-4">
            <Lock className="h-5 w-5" /> Change Password
          </div>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2a1a12]/60">Current Password</label>
              <input
                type="password"
                required
                value={passwords.currentPassword}
                onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-white px-3.5 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#2a1a12]/60">New Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={passwords.newPassword}
                onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-white px-3.5 py-2 text-sm text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={savingPass}
              className="inline-flex items-center gap-2 rounded-full bg-[#2a1a12] px-5 py-2 text-sm font-semibold text-[#fffaf5] hover:bg-[#b8343a] transition"
            >
              <Lock className="h-4 w-4" /> {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </Card>
      </div>

      {user?.role === 'CUSTOMER' && (
        <Card className="p-6 space-y-3 border border-amber-300/60 bg-gradient-to-br from-amber-50 via-[#fffaf5] to-orange-50">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-amber-700">
                FeastFlow Rewards · 10% Back
              </p>
              <h2 className="mt-0.5 text-lg font-extrabold text-[#2a1a12]">
                Loyalty Points Balance
              </h2>
            </div>
            <div className="text-right">
              <p className="font-mono text-2xl font-extrabold text-[#b8343a]">
                {Number(user.loyaltyPoints || 0).toFixed(2)} <span className="text-sm font-bold">pts</span>
              </p>
              <p className="text-[11px] font-semibold text-emerald-700">
                = ₹{Number(user.loyaltyPoints || 0).toFixed(2)} off your next bill
              </p>
            </div>
          </div>
          <p className="text-xs text-[#2a1a12]/70">
            Every time you place an order, you earn <strong>10% of your net bill</strong> as loyalty points (1 pt = ₹1.00). Redeem any amount directly at checkout to discount your next bill.
          </p>
        </Card>
      )}

      {user?.role === 'CUSTOMER' && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-bold text-orange-400">
              <ShieldCheck className="h-5 w-5" /> Guest Verification &amp; Official Restaurant ID
            </div>
            {user.isIdVerified ? (
              <Badge className="bg-emerald-500/15 text-emerald-400 ring-1 ring-emerald-500/30">
                Verified ID: {user.verifiedIdCode}
              </Badge>
            ) : user.idProofStatus === 'REJECTED' ? (
              <Badge className="bg-rose-500/15 text-rose-400 ring-1 ring-rose-500/30">
                ID Proof Rejected
              </Badge>
            ) : (
              <Badge className="bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30">
                Pending Admin Verification
              </Badge>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-[rgba(42,26,18,0.12)] bg-[#f4efe7] p-4 text-xs">
            <div>
              <p className="text-[#2a1a12]/55 font-mono uppercase text-[10px]">User Type</p>
              <p className="mt-1 font-bold text-[#2a1a12]">Customer</p>
            </div>
            <div>
              <p className="text-[#2a1a12]/55 font-mono uppercase text-[10px]">Official Restaurant ID</p>
              <p className="mt-1 font-mono font-bold text-[#b8343a]">
                {user.isIdVerified && user.verifiedIdCode ? user.verifiedIdCode : 'Issued after Admin verification'}
              </p>
            </div>
            <div>
              <p className="text-[#2a1a12]/55 font-mono uppercase text-[10px]">Ordering Access</p>
              <p className="mt-1 font-bold text-[#2a1a12]">
                {user.isIdVerified ? 'Unlocked' : 'Locked until Admin approves ID'}
              </p>
            </div>
          </div>

          {!user.isIdVerified && (
            <form onSubmit={handleUploadProof} className="space-y-3 border-t border-[rgba(42,26,18,0.12)] pt-4 text-xs">
              {user.idRejectionReason && (
                <p className="text-[#b8343a] font-semibold">Rejection Reason: {user.idRejectionReason}</p>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex-1 cursor-pointer rounded-xl border border-dashed border-[rgba(42,26,18,0.28)] bg-[#f4efe7] px-4 py-2 text-[#2a1a12]">
                  <span className="inline-flex items-center gap-2">
                    <Upload className="h-4 w-4 text-[#b8343a]" />
                    {proofFile ? proofFile.name : 'Upload new Customer ID Proof (JPG / PNG / PDF)'}
                  </span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    className="hidden"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  />
                </label>
                <button
                  type="submit"
                  disabled={uploadingProof}
                  className="rounded-xl bg-orange-600 px-4 py-2 font-bold text-white hover:bg-orange-700 disabled:opacity-50"
                >
                  {uploadingProof ? 'Uploading...' : 'Submit ID Proof'}
                </button>
              </div>
            </form>
          )}
        </Card>
      )}
    </div>
  );
}
