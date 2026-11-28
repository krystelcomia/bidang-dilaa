import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { AuthCardShell } from '../../components/AuthCardShell';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!identifier.trim() || !password) {
      setError('Pakilagay ang iyong email o username at password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedUser = await login(identifier.trim(), password, rememberMe);
      navigate(loggedUser.role === 'admin' ? '/admin/dashboard' : '/student/dashboard', {
        replace: true,
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Hindi matagumpay ang pag-login. Pakisubukan muli.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthCardShell
      badgeIcon={<ShieldCheck className="w-3.5 h-3.5" />}
      badgeText="Portal Access"
      title="Maligayang Pagbabalik!"
      subtitle="Mag-log in upang dumiretso sa Student o Admin Dashboard."
      cardWidthClass="max-w-[460px]"
      subtitleWidthClass="max-w-md"
      headerSpacingClass="mb-4"
    >
      {/* Fixed-height status/error banner so card size never shifts */}
      <div
        role={error ? 'alert' : 'status'}
        className={`mb-4 h-[52px] rounded-xl border px-3.5 flex items-center justify-center text-center text-xs sm:text-[13px] leading-snug transition-colors ${
          error
            ? 'bg-rose-50/95 border-rose-200 text-rose-700 font-medium'
            : 'bg-white/60 border-slate-200/80 text-slate-600'
        }`}
      >
        <span>
          {error ?? 'Ilagay ang iyong email o username at password.'}
        </span>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="identifier"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2"
          >
            Email Address o Username
          </label>
          <div className="relative group">
            <User className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="username o email@school.edu.ph"
              className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="password"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Password
            </label>
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              Nakalimutan ang password?
            </Link>
          </div>
          <div className="relative group">
            <Lock className="w-4 h-4 text-slate-400 group-focus-within:text-blue-600 transition-colors absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Ilagay ang iyong password"
              className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-300/70 bg-white/70 text-sm text-slate-900 placeholder:text-slate-500 hover:border-slate-300 hover:bg-white/85 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/15 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Itago ang password' : 'Ipakita ang password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-white/70 transition cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            <span>Panatilihing naka-login (Remember Me)</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3.5 px-5 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
        >
          <span>{submitting ? 'Pumapasok...' : 'Mag-Log In sa Account'}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      <div className="mt-7 pt-5 border-t border-slate-200/70 flex flex-wrap items-center justify-center gap-1.5 text-sm">
        <span className="text-slate-600">Wala ka pang Student account?</span>
        <Link
          to="/register"
          className="font-semibold text-blue-700 hover:text-blue-800 hover:underline inline-flex items-center gap-1"
        >
          <span>Gumawa ng Account</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </AuthCardShell>
  );
}
