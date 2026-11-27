import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  Languages,
  Lock,
  Mic,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { useAuth } from '../../context/AuthContext';
import { ApiError } from '../../lib/api';

const HERO_SAMPLES = [
  {
    category: 'Edukasyon',
    difficulty: 'Intermediate',
    question:
      'Kung bibigyan ka ng pagkakataong baguhin ang isang bagay sa inyong paaralan, ano ito at bakit?',
    snippet:
      '“Nais kong palawakin ang mga espasyo para sa malikhaing pagsasanay sa pagsasalita upang mas maging tiwala ang bawat mag-aaral...”',
  },
  {
    category: 'Kalikasan',
    difficulty: 'Easy',
    question: 'Bakit mahalagang pangalagaan ang kalikasan?',
    snippet:
      '“Ang kalikasan ang pinagmumulan ng ating buhay at kinabukasan, kaya tungkulin nating panatilihing malinis at luntian ito...”',
  },
  {
    category: 'Kultura at Tradisyon',
    difficulty: 'Easy',
    question: 'Aling kaugalian o tradisyong Pilipino ang pinaka-ipinagmamalaki mo at bakit?',
    snippet:
      '“Pinaka-ipinagmamalaki ko ang bayanihan dahil ipinapakita nito ang pagkakaisa at malasakit ng mga Pilipino sa isa’t isa...”',
  },
];

const EQ_HEIGHTS = [
  28, 52, 38, 76, 48, 92, 64, 40, 82, 56, 95, 68, 44, 78,
  50, 86, 60, 36, 72, 46, 84, 58, 42, 70, 34, 54, 30,
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSampleIdx, setActiveSampleIdx] = useState(0);

  const activeSample = HERO_SAMPLES[activeSampleIdx];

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
    <div className="min-h-screen grid lg:grid-cols-12 bg-slate-950">
      {/* Left Creative Blue Hero Panel */}
      <div className="lg:col-span-6 xl:col-span-7 bg-hero-mesh text-white p-6 sm:p-8 lg:p-9 xl:p-11 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 bg-dot-grid opacity-55 pointer-events-none" />
        <div className="absolute -right-28 -top-28 w-[28rem] h-[28rem] rounded-full bg-sky-400/15 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 bottom-12 w-80 h-80 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none" />
        <svg
          viewBox="0 0 500 500"
          className="absolute -right-24 bottom-[-8rem] w-[30rem] h-[30rem] text-sky-300/10 pointer-events-none"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="250" cy="250" r="95" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="250" cy="250" r="145" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
          <circle cx="250" cy="250" r="195" stroke="currentColor" strokeWidth="1" />
          <circle cx="250" cy="250" r="240" stroke="currentColor" strokeWidth="0.8" strokeDasharray="4 8" />
        </svg>

        {/* Top Header */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
          <Link to="/" title="Bumalik sa Home Page">
            <BrandLogo inverted size="lg" showTagline />
          </Link>
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-xs font-semibold text-sky-100 shadow-xs">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
            </span>
            <Languages className="w-3.5 h-3.5 text-sky-300" />
            <span>Tagalog STT • fil-PH</span>
          </div>
        </div>

        {/* Main Hero Copy + Interactive Studio Preview */}
        <div className="relative z-10 my-6 lg:my-4 max-w-2xl space-y-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-400/15 border border-sky-300/30 text-xs font-semibold text-sky-100 mb-3 backdrop-blur-sm">
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>Filipino Voice Response &amp; Speaking Assessment Platform</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl xl:text-[2.6rem] font-extrabold leading-[1.12] tracking-tight">
              Hasain ang galing sa{' '}
              <span className="bg-gradient-to-r from-sky-200 via-cyan-200 to-blue-100 bg-clip-text text-transparent">
                pagsasalita ng wikang Filipino.
              </span>
            </h1>

            <p className="mt-2.5 text-blue-100/90 text-sm sm:text-[15px] leading-relaxed max-w-xl">
              Sagutin ang mga nakatalagang tanong gamit ang iyong boses, makita ang real-time na
              transkripsyon sa Tagalog, at tumanggap ng masusing pagtatasa mula sa iyong guro o
              tagapangasiwa.
            </p>
          </div>

          {/* Interactive Voice Studio Preview Card */}
          <div className="rounded-3xl bg-white/[0.09] border border-white/20 backdrop-blur-xl p-4 sm:p-5 shadow-2xl shadow-blue-950/35">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/15">
              <div className="flex flex-wrap items-center gap-1.5">
                {HERO_SAMPLES.map((sample, idx) => {
                  const selected = idx === activeSampleIdx;
                  return (
                    <button
                      key={sample.category}
                      type="button"
                      onClick={() => setActiveSampleIdx(idx)}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                        selected
                          ? 'bg-white text-blue-800 shadow-sm'
                          : 'bg-white/10 text-blue-100 hover:bg-white/20'
                      }`}
                    >
                      {sample.category}
                    </button>
                  );
                })}
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-sky-400/20 border border-sky-300/30 text-[11px] font-semibold text-sky-100">
                {activeSample.difficulty}
              </span>
            </div>

            <div className="mt-3.5 space-y-3">
              <p className="font-display text-sm sm:text-base font-bold text-white leading-snug">
                “{activeSample.question}”
              </p>

              <div className="flex items-center gap-3.5 rounded-2xl bg-slate-950/30 border border-white/10 px-4 py-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center shrink-0 shadow-md shadow-sky-500/30">
                  <Mic className="w-4 h-4 text-white" />
                </div>

                <div
                  className="flex items-center justify-between gap-1 h-7 flex-1 min-w-0 overflow-hidden"
                  aria-hidden="true"
                >
                  {EQ_HEIGHTS.map((h, i) => (
                    <span
                      key={i}
                      className="w-1 sm:w-1.5 rounded-full bg-gradient-to-t from-blue-400 to-sky-200 animate-eq-bar shrink-0"
                      style={{
                        height: `${h}%`,
                        animationDelay: `${i * 0.06}s`,
                      }}
                    />
                  ))}
                </div>

                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-300 shrink-0">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>fil-PH Ready</span>
                </span>
              </div>

              <div className="rounded-xl bg-white/[0.06] border border-white/10 px-3.5 py-2 text-xs text-sky-100/95 leading-relaxed">
                <span className="font-semibold text-sky-300 mr-1.5">Live Transcript:</span>
                {activeSample.snippet}
              </div>
            </div>
          </div>

          {/* 3-Column Bento Feature Highlights */}
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="group rounded-2xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/15 p-3.5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5">
              <div className="w-7 h-7 rounded-lg bg-sky-400/20 border border-sky-300/25 text-sky-200 flex items-center justify-center mb-2">
                <Mic className="w-3.5 h-3.5" />
              </div>
              <div className="font-display font-bold text-sm text-white">Real-time Tagalog STT</div>
              <p className="text-xs text-blue-100/85 mt-0.5 leading-relaxed">
                Agarang pagkilala ng binibigkas na salitang Filipino (fil-PH).
              </p>
            </div>

            <div className="group rounded-2xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/15 p-3.5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5">
              <div className="w-7 h-7 rounded-lg bg-sky-400/20 border border-sky-300/25 text-sky-200 flex items-center justify-center mb-2">
                <Award className="w-3.5 h-3.5" />
              </div>
              <div className="font-display font-bold text-sm text-white">Gabay sa Pagkatuto</div>
              <p className="text-xs text-blue-100/85 mt-0.5 leading-relaxed">
                Pakinggan muli ang sariling boses at basahin ang puna ng Admin.
              </p>
            </div>

            <div className="group rounded-2xl bg-white/[0.09] hover:bg-white/[0.14] border border-white/15 p-3.5 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5">
              <div className="w-7 h-7 rounded-lg bg-sky-400/20 border border-sky-300/25 text-sky-200 flex items-center justify-center mb-2">
                <ShieldCheck className="w-3.5 h-3.5" />
              </div>
              <div className="font-display font-bold text-sm text-white">Ligtas at Organisado</div>
              <p className="text-xs text-blue-100/85 mt-0.5 leading-relaxed">
                Naka-imbak nang maayos ang bawat recording at transkripsyon.
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 pt-3 border-t border-white/15 text-xs text-blue-200/85 flex flex-wrap items-center justify-between gap-2">
          <span>© {new Date().getFullYear()} BIDANG-DILA Educational Platform</span>
          <span>Wikang Filipino • Pagsasalita at Pagpapahayag</span>
        </div>
      </div>

      {/* Right Login Card with Student Illustration Background */}
      <div
        className="lg:col-span-6 xl:col-span-5 relative flex items-center justify-center p-6 sm:p-10 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/images/login-bg.jpg')" }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-slate-950/35 via-blue-950/20 to-slate-900/40 backdrop-blur-[1.5px] pointer-events-none" />

        <div className="relative z-10 w-full max-w-md bg-white/95 backdrop-blur-md rounded-3xl shadow-2xl shadow-blue-950/30 border border-white/80 p-7 sm:p-9 animate-fade-up">
          <div className="mb-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Bumalik sa Home</span>
            </Link>
          </div>

          <div className="mb-7">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Maligayang Pagbabalik!
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Mag-login sa iyong Bidang-Dila Student o Admin account.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-5 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label
                htmlFor="identifier"
                className="block text-sm font-semibold text-slate-700 mb-1.5"
              >
                Email Address o Username
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="identifier"
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="username o email@school.edu.ph"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-semibold text-slate-700"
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
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Ilagay ang iyong password"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Itago ang password' : 'Ipakita ang password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-sm text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Remember Me (Tandaan ako)</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-md shadow-blue-600/25 hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              <span>{submitting ? 'Pumapasok...' : 'Log In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-7 pt-6 border-t border-slate-100 text-center">
            <p className="text-sm text-slate-600">
              Wala pang Student account?{' '}
              <Link
                to="/register"
                className="font-semibold text-blue-600 hover:text-blue-700 hover:underline"
              >
                Sign Up
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
