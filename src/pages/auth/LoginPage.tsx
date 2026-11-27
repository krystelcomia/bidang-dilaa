import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { PublicLayout } from '../../components/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

const EQ_HEIGHTS = [30, 56, 40, 80, 52, 94, 66, 42, 84, 58, 92, 68, 46, 76, 52, 86, 62, 38];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [portalGuide, setPortalGuide] = useState<'student' | 'admin'>('student');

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
    <PublicLayout>
      <section className="flex-1 bg-gradient-to-br from-slate-50 via-blue-50/50 to-sky-50/60 py-8 sm:py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
        <div className="w-full max-w-6xl bg-white rounded-[2rem] shadow-2xl shadow-blue-950/10 border border-slate-200/80 overflow-hidden grid lg:grid-cols-12 animate-fade-up">
          {/* Left Creative Blue Showcase Panel */}
          <div className="lg:col-span-5 bg-hero-mesh text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute inset-0 bg-dot-grid opacity-50 pointer-events-none" />
            <div className="absolute -right-20 -top-20 w-72 h-72 rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
            <div className="absolute -left-20 bottom-0 w-72 h-72 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

            <div className="relative z-10 space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-xs font-semibold text-sky-100">
                <Sparkles className="w-3.5 h-3.5 text-sky-300" />
                <span>BIDANG-DILA Portal Access</span>
              </div>

              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  Magsalita nang may kumpiyansa sa wikang Filipino.
                </h1>
                <p className="mt-2.5 text-sm text-blue-100/90 leading-relaxed">
                  {portalGuide === 'student'
                    ? 'Mag-log in upang sagutin ang mga tanong sa Tagalog gamit ang boses at makita ang real-time transcription.'
                    : 'Mag-log in bilang Admin upang pamahalaan ang mga tanong, pakinggan ang mga sagot, at magbigay ng marka.'}
                </p>
              </div>

              {/* Framed Student Illustration Preview */}
              <div className="relative rounded-2xl overflow-hidden border border-white/20 bg-slate-900 shadow-lg aspect-[16/10]">
                <img
                  src="/images/login-bg.jpg"
                  alt="Mag-aaral na gumagamit ng Bidang-Dila"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center gap-2.5 rounded-xl bg-slate-950/75 backdrop-blur-md border border-white/15 px-3 py-2">
                  <div className="w-7 h-7 rounded-lg bg-brand-gradient flex items-center justify-center shrink-0">
                    <Mic className="w-3.5 h-3.5 text-white" />
                  </div>
                  <div
                    className="flex items-center justify-between gap-0.5 h-5 flex-1 min-w-0 overflow-hidden"
                    aria-hidden="true"
                  >
                    {EQ_HEIGHTS.map((h, i) => (
                      <span
                        key={i}
                        className="w-1 rounded-full bg-gradient-to-t from-blue-400 to-sky-200 animate-eq-bar shrink-0"
                        style={{ height: `${h}%`, animationDelay: `${i * 0.07}s` }}
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-semibold text-emerald-300 shrink-0">
                    fil-PH Ready
                  </span>
                </div>
              </div>

              {/* Role Preview Toggle */}
              <div className="rounded-2xl bg-white/[0.09] border border-white/15 p-3.5 backdrop-blur-md space-y-3">
                <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950/30 p-1">
                  <button
                    type="button"
                    onClick={() => setPortalGuide('student')}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${portalGuide === 'student'
                        ? 'bg-white text-blue-800 shadow-xs'
                        : 'text-blue-100 hover:text-white'
                      }`}
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Mag-aaral</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPortalGuide('admin')}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition cursor-pointer ${portalGuide === 'admin'
                        ? 'bg-white text-blue-800 shadow-xs'
                        : 'text-blue-100 hover:text-white'
                      }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>Admin / Guro</span>
                  </button>
                </div>

                <ul className="space-y-1.5 text-xs text-blue-100/95">
                  {portalGuide === 'student' ? (
                    <>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Random o itinalagang tanong sa Filipino</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Live Tagalog speech recognition at audio playback</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Marka at gabay na puna mula sa iyong guro</span>
                      </li>
                    </>
                  ) : (
                    <>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Pamamahala ng student accounts at mga tanong</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Direct audio playback at rubric evaluation studio</span>
                      </li>
                      <li className="flex items-center gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Analytics charts at Excel (.xlsx) / PDF exports</span>
                      </li>
                    </>
                  )}
                </ul>
              </div>
            </div>

            <div className="relative z-10 mt-6 pt-4 border-t border-white/15 flex items-center gap-2 text-xs text-blue-100/85">
              <ShieldCheck className="w-4 h-4 text-sky-300 shrink-0" />
              <span>Naka-encrypt ang session at ligtas ang lahat ng recordings.</span>
            </div>
          </div>

          {/* Right Professional Login Form */}
          <div className="lg:col-span-7 p-7 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
            <div className="w-full max-w-md mx-auto">
              {/* Segmented Auth Mode Switcher */}
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-slate-100 border border-slate-200/80 mb-7">
                <div className="py-2 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm text-center shadow-xs">
                  Log In
                </div>
                <Link
                  to="/register"
                  className="py-2 rounded-xl text-slate-500 hover:text-slate-900 font-semibold text-xs sm:text-sm text-center transition"
                >
                  Sign Up
                </Link>
              </div>

              <div className="mb-7">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  Maligayang Pagbabalik!
                </h2>
                <p className="text-sm text-slate-500 mt-1.5">
                  Ilagay ang iyong mga kredensyal upang makapasok sa Bidang-Dila portal.
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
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
                      className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label
                      htmlFor="password"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                    >
                      Password
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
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
                      className="w-full pl-10 pr-11 py-3 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 placeholder:text-slate-400 hover:border-slate-300 focus:bg-white focus:outline-none focus:border-blue-600 focus:ring-4 focus:ring-blue-500/12 transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Itago ang password' : 'Ipakita ang password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <label className="inline-flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer select-none">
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

              <div className="mt-7 pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-sm">
                <span className="text-slate-500">Wala ka pang Student account?</span>
                <Link
                  to="/register"
                  className="font-semibold text-blue-600 hover:text-blue-700 hover:underline inline-flex items-center gap-1"
                >
                  <span>Gumawa ng Account</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
