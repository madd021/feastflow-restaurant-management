import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, Mail, Upload, ShieldCheck, CheckCircle2, Building2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';

const NAME_REGEX = /^[a-zA-Z\s.'-]{2,100}$/;
const PHONE_REGEX = /^\d{10}$/;

const DEFAULT_CUSTOMER_CATEGORY = 'VISITOR';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [organizations, setOrganizations] = useState([]);
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    customerCategory: DEFAULT_CUSTOMER_CATEGORY,
    organizationId: '',
    otp: '',
  });
  const [idProofFile, setIdProofFile] = useState(null);
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    api
      .get('/auth/organizations')
      .then((res) => {
        const orgs = res.data.data || [];
        setOrganizations(orgs);
        if (orgs.length > 0) {
          setForm((prev) => ({ ...prev, organizationId: prev.organizationId || orgs[0].id }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSendOtp = async () => {
    if (!form.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      toast.error('Enter a valid email address first.');
      return;
    }
    setSendingOtp(true);
    try {
      const res = await api.post('/auth/send-otp', {
        email: form.email.trim(),
        name: form.name.trim() || 'Customer',
      });
      setOtpSent(true);
      if (res.data?.data?.devOtp) {
        setDevOtpHint(res.data.data.devOtp);
      } else {
        setDevOtpHint('');
      }
      toast.success(`Verification OTP sent to ${form.email.trim()}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSendingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!NAME_REGEX.test(form.name.trim())) {
      toast.error('Full name must contain only letters and spaces (2–100 chars).');
      return;
    }
    if (!PHONE_REGEX.test(form.phone.trim())) {
      toast.error('Phone number must be exactly 10 digits (no letters or symbols).');
      return;
    }
    if (!/^\d{6}$/.test(form.otp.trim())) {
      toast.error('Please send and enter the 6-digit Email Verification OTP.');
      return;
    }
    if (!idProofFile) {
      toast.error('Please upload your valid Customer ID proof.');
      return;
    }

    const payload = new FormData();
    payload.append('name', form.name.trim());
    payload.append('email', form.email.trim().toLowerCase());
    payload.append('phone', form.phone.trim());
    payload.append('password', form.password);
    payload.append('customerCategory', form.customerCategory);
    if (form.organizationId) {
      payload.append('organizationId', form.organizationId);
    }
    payload.append('otp', form.otp.trim());
    payload.append('idProof', idProofFile);

    setSubmitting(true);
    try {
      await register(payload);
      toast.success('Account created & verified! Welcome to FeastFlow.');
      navigate('/menu');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-[85vh] flex items-center justify-center overflow-hidden px-4 py-12 bg-ombra-wall text-[#2a1a12]">
      <div className="pointer-events-none absolute inset-0 bg-grain" />
      <div className="relative z-10 w-full max-w-lg rounded-[26px] border border-[rgba(42,26,18,0.16)] bg-[#fffaf5] p-8 shadow-[0_24px_70px_-20px_rgba(42,26,18,0.28)]">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center px-2 py-1">
            <img
              src="/images/feastflow-logo.png"
              alt="FeastFlow · Artisan Restaurant Management"
              className="h-14 w-auto object-contain"
            />
          </div>
          <h1 className="mt-3 font-display text-3xl text-[#2a1a12]">
            Create Guest Account
          </h1>
          <p className="mt-1 text-sm text-[#2a1a12]/65">
            Verify email via OTP &amp; upload ID proof. Admin verifies your ID to issue your Restaurant Guest ID &amp; enable ordering.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {organizations.length > 0 && (
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                Restaurant / Branch *
              </label>
              <div className="relative mt-1">
                <Building2 className="absolute left-3.5 top-3 h-4 w-4 text-[#2a1a12]/45" />
                <select
                  value={form.organizationId}
                  onChange={(e) => setForm({ ...form, organizationId: e.target.value })}
                  className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 py-2.5 pl-10 pr-4 text-sm font-medium text-[#2a1a12] focus:border-[#b8343a] focus:bg-white focus:outline-none"
                >
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name} ({org.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                Full Name *
              </label>
              <input
                type="text"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Patel Madhav"
                className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 px-3.5 py-2.5 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                Phone Number (10 Digits) *
              </label>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                placeholder="9876543210"
                className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 px-3.5 py-2.5 font-mono text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* Email + OTP Verification */}
          <div className="space-y-2">
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
              Email Address &amp; Verification OTP *
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#2a1a12]/45" />
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => {
                    setForm({ ...form, email: e.target.value });
                    setOtpSent(false);
                    setDevOtpHint('');
                  }}
                  placeholder="customer@restaurant.com"
                  className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 py-2.5 pl-10 pr-3 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="button"
                disabled={sendingOtp}
                onClick={handleSendOtp}
                className="shrink-0 rounded-full bg-[#2a1a12] px-4 py-2 text-xs font-semibold text-[#fffaf5] hover:bg-[#b8343a] disabled:opacity-50 transition"
              >
                {sendingOtp ? 'Sending...' : otpSent ? 'Resend OTP' : 'Send OTP'}
              </button>
            </div>

            {otpSent && (
              <div className="rounded-xl border border-[#d9942a]/40 bg-[#f1d6c1]/45 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#b8343a] flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Enter 6-Digit Email OTP
                  </span>
                  {devOtpHint && (
                    <span className="font-mono text-[11px] font-bold text-emerald-700">
                      Preview OTP: {devOtpHint}
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={form.otp}
                  onChange={(e) => setForm({ ...form, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })}
                  placeholder="6-digit OTP"
                  className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-white px-3.5 py-2 font-mono text-sm tracking-widest text-[#2a1a12] focus:border-[#b8343a] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Mandatory Customer ID Proof Upload */}
          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65 mb-1.5">
              Upload Customer ID Proof (JPG / PNG / PDF) *
            </label>
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-dashed border-[rgba(42,26,18,0.28)] bg-[#f4efe7] px-4 py-3 text-xs hover:border-[#b8343a] transition">
              <div className="flex items-center gap-2.5 min-w-0">
                {idProofFile ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Upload className="h-4 w-4 text-[#b8343a] shrink-0" />
                )}
                <span className="truncate font-semibold text-[#2a1a12]">
                  {idProofFile ? idProofFile.name : 'Choose ID proof file...'}
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-[#2a1a12] px-3 py-1 text-[10px] font-semibold text-[#fffaf5]">
                Browse
              </span>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                className="hidden"
                onChange={(e) => setIdProofFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div>
            <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
              Password *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="mt-1 w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 px-3.5 py-2.5 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-[#2a1a12] py-3 text-sm font-semibold text-[#fffaf5] shadow-md hover:bg-[#b8343a] disabled:opacity-50 transition"
          >
            {submitting ? 'Creating Verified Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#2a1a12]/65">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#b8343a] hover:underline">
            Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
