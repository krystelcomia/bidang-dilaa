import React, { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, KeyRound, Lock } from 'lucide-react';
import { AuthCardShell } from '../../components/AuthCardShell';
import { apiFetch, ApiError } from '../../lib/api';

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!token) {
      setError('Walang reset token sa link.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      setSuccess(res.message);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Hindi napalitan ang password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardShell
      badgeIcon={<KeyRound className="w-3.5 h-3.5" />}
      badgeText="Bagong Password"
      title="Magtakda ng Bagong Password"
      subtitle="Gumawa ng matibay na bagong password para sa iyong Bidang-Dila account."
      cardWidthClass="max-w-[460px]"
      subtitleWidthClass="max-w-sm"
      headerSpacingClass="mb-6"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-rose-50/95 border border-rose-200 px-3.5 py-2.5 text-center text-xs sm:text-[13px] text-rose-700 font-medium"
        >
          {error}
        </div>
      )}

      {success ? (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-5 text-sm text-emerald-800 space-y-3 text-center">
          <div className="inline-flex items-center gap-2 font-bold">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            <span>Tagumpay!</span>
          </div>
          <p>{success}</p>
          <div className="pt-1">
            <Link
              to="/login"
              className="inline-block px-5 py-2.5 rounded-xl bg-brand-gradient text-white font-semibold text-xs shadow-sm"
            >
              Mag-login Ngayon
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="rp-pass"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Bagong Password *
            </label>
            <div className="relative group">
              <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="rp-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Min. 8 karakter (malaki, maliit, numero)"
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300/70 bg-white/75 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label={showPass ? 'Itago ang password' : 'Ipakita ang password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="rp-confirm"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
            >
              Kumpirmahin ang Bagong Password *
            </label>
            <div className="relative group">
              <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="rp-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Ulitin ang password"
                className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300/70 bg-white/75 text-sm text-slate-900 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((p) => !p)}
                aria-label={showConfirm ? 'Itago ang kumpirmasyon' : 'Ipakita ang kumpirmasyon'}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-lg shadow-blue-600/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Sine-save...' : 'I-save ang Bagong Password'}
          </button>
        </form>
      )}

      <div className="mt-6 pt-5 border-t border-slate-200/70 text-center">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-700"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Bumalik sa Log In</span>
        </Link>
      </div>
    </AuthCardShell>
  );
}
