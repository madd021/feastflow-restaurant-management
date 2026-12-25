import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, Sparkles, Upload, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import api, { getErrorMessage } from '../../services/api';
import { BorderBeamCard, MagneticButton } from '../../components/MotionPrimitives';

export default function LoginPage() {
  const { login, updateUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // If a customer signs in without an uploaded ID proof, require uploading ID proof before proceeding
  const [needsProofUser, setNeedsProofUser] = useState(null);
  const [proofCategory, setProofCategory] = useState('VISITOR');
  const [proofFile, setProofFile] = useState(null);
  const [uploadingProof, setUploadingProof] = useState(false);

  const redirectByRole = (role) => {
    const from = location.state?.from?.pathname;
    if (from && from !== '/login') return from;
    if (role === 'ADMIN') return '/admin';
    if (role === 'CASHIER') return '/cashier';
    if (role === 'KITCHEN_STAFF') return '/kitchen';
    return '/menu';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      if (user.role === 'CUSTOMER' && !user.idProofUrl) {
        setNeedsProofUser(user);
        setProofCategory('VISITOR');
        toast('Please upload your ID proof to complete verification.');
        return;
      }
      toast.success(`Welcome back, ${user.name}!`);
      navigate(redirectByRole(user.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadProofOnSignIn = async (e) => {
    e.preventDefault();
    if (!proofFile) {
      toast.error('Please select your ID proof file.');
      return;
    }
    const fd = new FormData();
    fd.append('customerCategory', proofCategory);
    fd.append('idProof', proofFile);

    setUploadingProof(true);
    try {
      const res = await api.post('/auth/id-proof', fd);
      const updated = res.data.data;
      updateUser(updated);
      toast.success('ID proof uploaded! Redirecting to menu...');
      navigate(redirectByRole(updated.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingProof(false);
    }
  };

  const quickFillDemo = (demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
  };

  return (
    <div className="relative min-h-[85vh] flex items-center justify-center overflow-hidden px-4 py-12 bg-ombra-wall text-[#2a1a12]">
      <div className="pointer-events-none absolute inset-0 bg-grain" />
      <motion.div
        animate={{ scale: [1, 1.08, 1], x: [0, 20, 0] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-[#b8343a]/10 blur-[100px]"
      />
      <motion.div
        animate={{ scale: [1, 1.1, 1], x: [0, -20, 0] }}
        transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-[#f2a431]/15 blur-[100px]"
      />
      <div className="relative z-10 w-full max-w-4xl overflow-hidden rounded-[26px] border border-[rgba(42,26,18,0.16)] bg-[#fffaf5] shadow-[0_24px_70px_-20px_rgba(42,26,18,0.28)]">
        <div className="grid w-full overflow-hidden md:grid-cols-12">
        {/* Left Visual Restaurant Studio Panel */}
        <div className="relative hidden md:flex md:col-span-5 flex-col justify-between overflow-hidden bg-[#2a1a12] p-8 text-[#fffaf5]">
          <img
            src="/images/food/hero-feast.jpg"
            alt="Artisan Restaurant Studio"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2a1a12] via-[#2a1a12]/70 to-[#2a1a12]/45" />

          <div className="relative z-10 flex items-center">
            <img
              src="/images/feastflow-logo-light.png"
              alt="FeastFlow · Artisan Restaurant Management"
              className="h-14 w-auto object-contain drop-shadow-md"
            />
          </div>

          <div className="relative z-10 space-y-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f2a431]/20 px-3 py-1 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#f2a431] border border-[#f2a431]/35">
              <Sparkles className="h-3 w-3" /> FeastFlow Atelier
            </span>
            <h2 className="font-display text-3xl leading-tight text-[#fffaf5]">
              Wood-Fired Craft, Layered Drinks &amp; Live Service.
            </h2>
            <p className="text-xs leading-relaxed text-[#f1d6c1]/80">
              Dedicated workspaces for Guests, Cashiers, Kitchen Chefs, and Administrators.
            </p>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="md:col-span-7 p-8 sm:p-10">
          <div>
            <span className="font-mono text-[10px] font-medium uppercase tracking-[0.2em] text-[#b8343a]">
              Welcome Back
            </span>
            <h1 className="mt-1 font-display text-4xl text-[#2a1a12]">Sign In</h1>
            <p className="mt-1 text-sm text-[#2a1a12]/65">
              Access FeastFlow Artisan Restaurant System
            </p>
          </div>

          {needsProofUser ? (
            <form onSubmit={handleUploadProofOnSignIn} className="mt-6 space-y-4">
              <div className="rounded-xl border border-[#d9942a]/40 bg-[#f1d6c1]/45 p-3.5 text-xs text-[#2a1a12]">
                Signed in as <strong>{needsProofUser.name}</strong> (Customer). Please upload your ID proof before ordering.
              </div>
              <div>
                <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65 mb-1.5">
                  Upload ID Proof (JPG / PNG / PDF) *
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[rgba(42,26,18,0.28)] bg-[#f4efe7] px-4 py-3 text-xs text-[#2a1a12] hover:border-[#b8343a]">
                  <span className="flex items-center gap-2 truncate">
                    {proofFile ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <Upload className="h-4 w-4 text-[#b8343a]" />}
                    {proofFile ? proofFile.name : 'Choose ID proof file...'}
                  </span>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    className="hidden"
                    onChange={(e) => setProofFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
              <MagneticButton
                type="submit"
                disabled={uploadingProof}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2a1a12] py-3 text-sm font-semibold text-[#fffaf5] shadow-md hover:bg-[#b8343a] disabled:opacity-50 transition"
              >
                {uploadingProof ? 'Uploading...' : 'Save ID Proof & Continue'}
              </MagneticButton>
            </form>
          ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-[#2a1a12]/45" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@canteen.local"
                  className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 py-2.5 pl-10 pr-4 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#2a1a12]/65">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-[#b8343a] hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1.5">
                <Lock className="absolute left-3.5 top-3 h-4 w-4 text-[#2a1a12]/45" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 py-2.5 pl-10 pr-4 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <MagneticButton
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2a1a12] py-3 text-sm font-semibold text-[#fffaf5] shadow-md hover:bg-[#b8343a] disabled:opacity-50 transition"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="h-4 w-4" />
            </MagneticButton>
          </form>
          )}

          {import.meta.env.DEV && !needsProofUser && (
            <div className="mt-6 rounded-2xl border border-[rgba(42,26,18,0.12)] bg-[#f4efe7] p-3.5">
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[#2a1a12]/55">
                Dev Quick-Fill (Seeded Roles)
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => quickFillDemo('admin@canteen.local', 'Admin@123')}
                  className="rounded-full border border-[rgba(42,26,18,0.18)] bg-white px-3 py-1 text-[11px] font-semibold text-[#2a1a12] hover:border-[#b8343a] hover:text-[#b8343a] transition"
                >
                  Admin
                </button>
                <button
                  type="button"
                  onClick={() => quickFillDemo('cashier@canteen.local', 'Cashier@123')}
                  className="rounded-full border border-[rgba(42,26,18,0.18)] bg-white px-3 py-1 text-[11px] font-semibold text-[#2a1a12] hover:border-[#b8343a] hover:text-[#b8343a] transition"
                >
                  Cashier
                </button>
                <button
                  type="button"
                  onClick={() => quickFillDemo('kitchen@canteen.local', 'Kitchen@123')}
                  className="rounded-full border border-[rgba(42,26,18,0.18)] bg-white px-3 py-1 text-[11px] font-semibold text-[#2a1a12] hover:border-[#b8343a] hover:text-[#b8343a] transition"
                >
                  Kitchen
                </button>
                <button
                  type="button"
                  onClick={() => quickFillDemo('customer@canteen.local', 'Customer@123')}
                  className="rounded-full border border-[rgba(42,26,18,0.18)] bg-white px-3 py-1 text-[11px] font-semibold text-[#2a1a12] hover:border-[#b8343a] hover:text-[#b8343a] transition"
                >
                  Customer
                </button>
              </div>
            </div>
          )}

          <p className="mt-6 text-center text-sm text-[#2a1a12]/65">
            New guest?{' '}
            <Link to="/register" className="font-semibold text-[#b8343a] hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
      </div>
    </div>
  );
}
