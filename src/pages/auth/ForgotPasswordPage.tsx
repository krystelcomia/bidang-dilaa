import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { AuthCardShell } from '../../components/AuthCardShell';
import { apiFetch, ApiError } from '../../lib/api';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [showCode, setShowCode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!identifier.trim()) {
      setError('Ilagay ang iyong rehistradong email address.');
      return;
    }
    const cleanCode = recoveryCode.trim();
    if (cleanCode.length !== 6 || /\s/.test(cleanCode)) {
      setError('Ilagay ang eksaktong 6-karakter na recovery code na ginamit sa pagpaparehistro.');
      return;
    }

    setSubmitting(true);
    try {
      const data = await apiFetch<{
        verified?: boolean;
        resetUrl?: string;
        devResetUrl?: string;
        message: string;
      }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({
          identifier: identifier.trim(),
          recoveryCode: cleanCode,
        }),
      });
      const targetUrl = data.resetUrl || data.devResetUrl;
      if (targetUrl) {
        navigate(targetUrl, { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Hindi tugma ang email address at 6-karakter na recovery code.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardShell
      badgeIcon={<ShieldCheck className="w-3.5 h-3.5" />}
      badgeText="Pagbawi ng Account"
      title="Nakalimutan ang Password"
      subtitle="Ilagay ang iyong email address at ang 6-karakter na recovery code upang makapagtakda ng bagong password."
      cardWidthClass="max-w-[480px]"
      subtitleWidthClass="max-w-md"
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="fp-id"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
          >
            Email Address *
          </label>
          <div className="relative group">
            <Mail className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="fp-id"
              type="email"
              autoComplete="email"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="email@school.edu.ph"
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300/70 bg-white/75 text-sm text-slate-900 placeholder:text-slate-500 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <label
              htmlFor="fp-code"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              6-Karakter na Recovery Code *
            </label>
            <span className="text-[11px] font-semibold text-slate-500">
              {recoveryCode.trim().length}/6
            </span>
          </div>
          <div className="relative group">
            <KeyRound className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="fp-code"
              type={showCode ? 'text' : 'password'}
              maxLength={6}
              value={recoveryCode}
              onChange={(e) => setRecoveryCode(e.target.value.replace(/\s/g, '').slice(0, 6))}
              placeholder="Ilagay ang 6-karakter na code"
              className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300/70 bg-white/75 text-sm font-mono tracking-wider text-slate-900 placeholder:font-sans placeholder:tracking-normal placeholder:text-slate-500 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowCode((p) => !p)}
              aria-label={showCode ? 'Itago ang code' : 'Ipakita ang code'}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition cursor-pointer"
            >
              {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900 flex items-start gap-2 leading-snug">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Ang 6-karakter na recovery code na inilagay mo sa pagpaparehistro (makikita rin sa
            iyong Profile) ang tanging paraan upang ma-reset ang password.
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 px-5 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-lg shadow-blue-600/25 hover:opacity-95 transition disabled:opacity-60 cursor-pointer"
        >
          {submitting ? 'Bineberipika...' : 'I-verify ang Code at Mag-reset'}
        </button>
      </form>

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
