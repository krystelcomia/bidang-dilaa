import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, EyeOff, Lock, ShieldCheck, User } from 'lucide-react';
import { AuthCardShell } from '../../components/AuthCardShell';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

interface LoginLocationState {
  registeredNotice?: string;
  registeredEmail?: string;
}

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const routeState = (location.state as LoginLocationState | null) ?? null;

  const [identifier, setIdentifier] = useState(routeState?.registeredEmail ?? '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(routeState?.registeredNotice ?? null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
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
      subtitleWidthClass="max-w-lg"
      headerSpacingClass="mb-7"
    >
      {notice && !error && (
        <div
          role="status"
          className="mb-5 rounded-xl bg-emerald-50/95 border border-emerald-200 px-3.5 py-3 flex items-start gap-2.5 text-left text-xs sm:text-[13px] text-emerald-800 font-medium shadow-2xs animate-fade-up"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl bg-rose-50/95 border border-rose-200 px-3.5 py-2.5 text-center text-xs sm:text-[13px] text-rose-700 font-medium"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label
            htmlFor="identifier"
            className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-2"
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
          className="w-full py-3.5 px-5 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-lg shadow-blue-600/25 hover:shadow-blue-600/35 hover:-translate-y-0.5 active:translate-y-0 transition-all flex items-center justify-center disabled:opacity-60 cursor-pointer"
        >
          <span>{submitting ? 'Pumapasok...' : 'Mag-Log In sa Account'}</span>
        </button>
      </form>

      <div className="mt-7 pt-5 border-t border-slate-200/70 flex flex-wrap items-center justify-center gap-1.5 text-sm">
        <span className="text-slate-600">Wala ka pang Student account?</span>
        <Link
          to="/register"
          className="font-semibold text-blue-700 hover:text-blue-800 hover:underline"
        >
          Gumawa ng Account
        </Link>
      </div>
    </AuthCardShell>
  );
}
