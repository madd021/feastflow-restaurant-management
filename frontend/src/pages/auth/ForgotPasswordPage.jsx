import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../../services/api';

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      if (res.data.data?.devResetCode) {
        setDevCodeHint(res.data.data.devResetCode);
      }
      toast.success('Reset code generated! Enter the code below.');
      setStep(2);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { email, token, newPassword });
      toast.success('Password reset successfully! Please log in.');
      navigate('/login');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[80vh] flex items-center justify-center overflow-hidden px-4 py-12 bg-ombra-wall text-[#2a1a12]">
      <div className="pointer-events-none absolute inset-0 bg-grain" />
      <div className="relative z-10 w-full max-w-md rounded-[26px] border border-[rgba(42,26,18,0.16)] bg-[#fffaf5] p-8 shadow-[0_24px_70px_-20px_rgba(42,26,18,0.28)]">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#2a1a12] text-[#f2a431]">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-3xl text-[#2a1a12]">Reset Password</h1>
          <p className="mt-1 text-sm text-[#2a1a12]/65">
            {step === 1 ? 'Enter your registered email to receive a reset code' : 'Enter your verification code and new password'}
          </p>
        </div>

        {step === 1 ? (
          <form onSubmit={handleRequestCode} className="mt-6 space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 px-4 py-2.5 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#2a1a12] py-2.5 text-sm font-semibold text-[#fffaf5] hover:bg-[#b8343a] transition"
            >
              {loading ? 'Sending...' : 'Request Reset Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="mt-6 space-y-4">
            {devCodeHint && (
              <div className="rounded-xl border border-[#d9942a]/40 bg-[#f1d6c1]/55 p-3 text-xs font-medium text-[#2a1a12]">
                Dev Verification Code: <strong className="font-mono text-sm text-[#b8343a]">{devCodeHint}</strong>
              </div>
            )}
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="6-character reset code"
              className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 px-4 py-2.5 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
            />
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 6 chars)"
              className="w-full rounded-xl border border-[rgba(42,26,18,0.18)] bg-[#f4efe7]/70 px-4 py-2.5 text-sm text-[#2a1a12] placeholder:text-[#2a1a12]/40 focus:border-[#b8343a] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-full bg-[#2a1a12] py-2.5 text-sm font-semibold text-[#fffaf5] hover:bg-[#b8343a] transition"
            >
              {loading ? 'Updating...' : 'Reset Password'}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-[#2a1a12]/65">
          <Link to="/login" className="font-semibold text-[#b8343a] hover:underline">Back to Sign In</Link>
        </p>
      </div>
    </div>
  );
}
