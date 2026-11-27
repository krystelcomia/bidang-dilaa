import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  FileAudio,
  GraduationCap,
  Languages,
  LogIn,
  Menu,
  Mic,
  ShieldCheck,
  Sparkles,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { AuthModals, type AuthModalMode } from '../components/AuthModals';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const SAMPLE_PROMPTS = [
  {
    category: 'Edukasyon',
    difficulty: 'Intermediate',
    question:
      'Kung bibigyan ka ng pagkakataong baguhin ang isang bagay sa inyong paaralan, ano ito at bakit?',
    transcript:
      '“Nais kong magkaroon ng mas maraming espasyo para sa malikhaing pagsasanay sa pagsasalita upang mahasa ang kumpiyansa ng bawat mag-aaral...”',
    score: '94 / 100',
    rating: 'Napakahusay',
    breakdown: { katatasan: 24, nilalaman: 28, balarila: 23, kumpiyansa: 19 },
  },
  {
    category: 'Kalikasan',
    difficulty: 'Easy',
    question: 'Bakit mahalagang pangalagaan ang kalikasan?',
    transcript:
      '“Ang kalikasan ang nagbibigay sa atin ng malinis na hangin, tubig, at pagkain, kaya responsibilidad nating alagaan ito para sa susunod na henerasyon...”',
    score: '91 / 100',
    rating: 'Napakahusay',
    breakdown: { katatasan: 23, nilalaman: 28, balarila: 22, kumpiyansa: 18 },
  },
  {
    category: 'Kultura at Tradisyon',
    difficulty: 'Easy',
    question: 'Aling kaugalian o tradisyong Pilipino ang pinaka-ipinagmamalaki mo at bakit?',
    transcript:
      '“Pinaka-ipinagmamalaki ko ang bayanihan dahil ipinapakita nito ang pagkakaisa at taos-pusong pagtutulungan ng mga Pilipino sa oras ng pangangailangan...”',
    score: '92 / 100',
    rating: 'Napakahusay',
    breakdown: { katatasan: 23, nilalaman: 28, balarila: 23, kumpiyansa: 18 },
  },
  {
    category: 'Malikhaing Pag-iisip',
    difficulty: 'Advanced',
    question:
      'Kung ikaw ang magiging pangulo ng Pilipinas sa isang araw, ano ang una mong gagawin?',
    transcript:
      '“Unang-una kong palalakasin ang suporta sa de-kalidad na edukasyon at teknolohiya para sa mga kabataan sa bawat sulok ng bansa...”',
    score: '95 / 100',
    rating: 'Napakahusay',
    breakdown: { katatasan: 24, nilalaman: 29, balarila: 23, kumpiyansa: 19 },
  },
];

const EQ_HEIGHTS = [
  28, 52, 38, 76, 48, 92, 64, 40, 82, 56, 95, 68, 44, 78,
  50, 86, 60, 36, 72, 46, 84, 58, 42, 70, 34, 54, 30,
];

const PLATFORM_FEATURES = [
  {
    icon: Languages,
    title: 'Real-Time Tagalog Speech-to-Text',
    description:
      'Gumagamit ng wikang Filipino (fil-PH) upang isalin sa malinaw na teksto ang bawat salitang binibigkas nang real time.',
  },
  {
    icon: FileAudio,
    title: 'Synchronized Audio Recording & Playback',
    description:
      'Sinusundan ang live waveform habang nagre-record at pinapayagan ang agarang pakikinig bago at pagkatapos magsumite.',
  },
  {
    icon: BookOpenCheck,
    title: 'Smart Random & Manual Questions',
    description:
      'Nagbibigay ng iba’t ibang kategorya at antas ng mga tanong sa Filipino na hindi agad inuulit ang mga nasagutan na.',
  },
  {
    icon: ClipboardCheck,
    title: 'Configurable Rubric Evaluation',
    description:
      'Maaaring itakda ng Admin ang sariling pamantayan sa pagmamarka, kabuuang puntos, at nakasulat na puna para sa mag-aaral.',
  },
  {
    icon: BarChart3,
    title: 'Analytics, Excel & PDF Reports',
    description:
      'May mga tsart sa pakikilahok ng mag-aaral, aktibidad bawat kategorya, at ma-e-export na ulat sa Excel (.xlsx) at PDF.',
  },
  {
    icon: ShieldCheck,
    title: 'Role-Based Access & Security',
    description:
      'Magkahiwalay na portal para sa Mag-aaral at Admin, may protektadong session at ligtas na imbakan ng mga audio recording.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Gumawa ng Account o Mag-Log In',
    desc: 'Mag-Sign Up bilang mag-aaral upang makapasok agad sa Student Dashboard, o mag-Log In gamit ang iyong account.',
  },
  {
    step: '02',
    title: 'Tanggapin ang Tanong sa Tagalog',
    desc: 'Basahin ang itinalagang tanong at gamitin ang oras ng paghahanda (preparation timer) bago magsalita.',
  },
  {
    step: '03',
    title: 'Magsalita at Panoorin ang Transkripsyon',
    desc: 'I-record ang iyong boses habang awtomatikong kinikilala at isinusulat sa Tagalog (fil-PH) ang iyong sagot.',
  },
  {
    step: '04',
    title: 'Suriin, Isumite, at Tumanggap ng Puna',
    desc: 'Pakinggan muli ang iyong recording bago isumite, at basahin ang marka at payo mula sa Admin.',
  },
];

export function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [authModal, setAuthModal] = useState<AuthModalMode>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePromptIdx, setActivePromptIdx] = useState(0);

  useEffect(() => {
    const authParam = searchParams.get('auth');
    if (authParam === 'login' || authParam === 'signup') {
      setAuthModal(authParam);
    }
  }, [searchParams]);

  const openAuthModal = (mode: 'login' | 'signup') => {
    setMobileMenuOpen(false);
    setAuthModal(mode);
  };

  const closeAuthModal = () => {
    setAuthModal(null);
    if (searchParams.has('auth')) {
      const next = new URLSearchParams(searchParams);
      next.delete('auth');
      setSearchParams(next, { replace: true });
    }
  };

  const activeSample = SAMPLE_PROMPTS[activePromptIdx];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
          <a href="#hero" className="shrink-0">
            <BrandLogo size="sm" showTagline />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-slate-600">
            <a href="#hero" className="hover:text-blue-700 transition">
              Home
            </a>
            <a href="#samples" className="hover:text-blue-700 transition">
              Halimbawang Tanong
            </a>
            <a href="#features" className="hover:text-blue-700 transition">
              Mga Tampok
            </a>
            <a href="#how-it-works" className="hover:text-blue-700 transition">
              Paano Gumagana
            </a>
          </nav>

          {/* Header Auth Actions */}
          <div className="hidden md:flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    navigate(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard')
                  }
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition cursor-pointer"
                >
                  <span>Pumunta sa Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  Log Out
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-blue-200 bg-white text-sm font-semibold text-blue-700 hover:bg-blue-50 transition cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>Log In</span>
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-sm shadow-blue-600/20 hover:opacity-95 transition cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Sign Up</span>
                </button>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Isara ang menu' : 'Buksan ang menu'}
            className="md:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-4 py-4 space-y-3 animate-fade-up">
            <div className="flex flex-col space-y-2 text-sm font-semibold text-slate-700">
              <a
                href="#hero"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Home
              </a>
              <a
                href="#samples"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Halimbawang Tanong
              </a>
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Mga Tampok
              </a>
              <a
                href="#how-it-works"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-blue-700"
              >
                Paano Gumagana
              </a>
            </div>
            <div className="pt-3 border-t border-slate-100 flex gap-2.5">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard');
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold"
                >
                  Pumunta sa Dashboard
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="flex-1 py-2.5 rounded-xl border border-blue-200 text-blue-700 text-sm font-semibold"
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup')}
                    className="flex-1 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold"
                  >
                    Sign Up
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section
        id="hero"
        className="relative bg-hero-mesh text-white overflow-hidden py-14 sm:py-20 lg:py-24"
      >
        <div className="absolute inset-0 bg-dot-grid opacity-50 pointer-events-none" />
        <div className="absolute -right-24 -top-24 w-[28rem] h-[28rem] rounded-full bg-sky-400/20 blur-3xl pointer-events-none" />
        <div className="absolute -left-24 bottom-0 w-96 h-96 rounded-full bg-indigo-500/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          {/* Hero Copy */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-md text-xs font-semibold text-sky-100">
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              <span>Filipino Voice Response &amp; Speaking Assessment Platform</span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-extrabold leading-[1.1] tracking-tight">
              Husay sa Pagsasalita,{' '}
              <span className="bg-gradient-to-r from-sky-200 via-cyan-200 to-blue-100 bg-clip-text text-transparent">
                Lakas sa Pagpapahayag.
              </span>
            </h1>

            <p className="text-blue-100/95 text-base sm:text-lg leading-relaxed max-w-xl">
              Isang makabagong platform para sa mga mag-aaral at guro: sumagot ng mga tanong sa
              wikang Filipino gamit ang sariling boses, makita ang real-time Tagalog transcription
              (fil-PH), at makatanggap ng detalyadong pagsusuri.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              {user ? (
                <button
                  type="button"
                  onClick={() =>
                    navigate(user.role === 'admin' ? '/admin/dashboard' : '/student/dashboard')
                  }
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-blue-800 font-bold text-sm shadow-xl hover:bg-blue-50 transition cursor-pointer"
                >
                  <span>Buksan ang Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white text-blue-800 font-bold text-sm shadow-xl hover:bg-blue-50 transition cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4" />
                    <span>Magsimula Bilang Mag-aaral</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuthModal('login')}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-white/10 border border-white/25 text-white font-semibold text-sm backdrop-blur-sm hover:bg-white/20 transition cursor-pointer"
                  >
                    <LogIn className="w-4 h-4" />
                    <span>Log In</span>
                  </button>
                </>
              )}
            </div>

            <div className="pt-2 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-sky-100/90">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Tagalog Speech Recognition (fil-PH)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Audio Recording &amp; Playback
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                Rubric Evaluation &amp; Reports
              </span>
            </div>
          </div>

          {/* Hero Visual Showcase Card featuring the Student Illustration */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl p-2.5 bg-white/10 border border-white/20 backdrop-blur-xl shadow-2xl shadow-blue-950/50">
              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900">
                <img
                  src="/images/login-bg.jpg"
                  alt="Mag-aaral na sumasagot sa Bidang-Dila gamit ang boses"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-slate-950/15" />

                {/* Floating Live Status Badge */}
                <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/65 backdrop-blur-md border border-white/20 text-xs font-semibold text-white">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                  </span>
                  <span>Tagalog STT • fil-PH Active</span>
                </div>

                {/* Bottom Overlay Bar with Animated Equalizer */}
                <div className="absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl bg-slate-950/75 backdrop-blur-md border border-white/15 p-3.5 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand-gradient flex items-center justify-center shrink-0">
                    <Mic className="w-5 h-5 text-white" />
                  </div>
                  <div
                    className="flex items-center justify-between gap-1 h-7 flex-1 min-w-0 overflow-hidden"
                    aria-hidden="true"
                  >
                    {EQ_HEIGHTS.map((h, i) => (
                      <span
                        key={i}
                        className="w-1 rounded-full bg-gradient-to-t from-blue-400 to-sky-200 animate-eq-bar shrink-0"
                        style={{
                          height: `${h}%`,
                          animationDelay: `${i * 0.06}s`,
                        }}
                      />
                    ))}
                  </div>
                  <span className="hidden sm:inline-block text-xs font-semibold text-sky-200 shrink-0">
                    Real-time Capture
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Tagalog Speaking Demo Showcase */}
      <section id="samples" className="py-16 sm:py-20 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-3">
              <Mic className="w-3.5 h-3.5" />
              <span>Interaktibong Halimbawa</span>
            </span>
            <h2 className="font-display text-3xl font-extrabold text-slate-900">
              Subukan ang Daloy ng Pagsusulit sa Tagalog
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Pumili ng kategorya upang makita kung paano lumalabas ang mga tanong, live
              transcription, at pagtatasa sa Bidang-Dila.
            </p>
          </div>

          <div className="rounded-3xl bg-brand-soft border border-blue-100 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-blue-100">
              <div className="flex flex-wrap gap-2">
                {SAMPLE_PROMPTS.map((item, idx) => {
                  const selected = idx === activePromptIdx;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      onClick={() => setActivePromptIdx(idx)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                        selected
                          ? 'bg-brand-gradient text-white shadow-sm'
                          : 'bg-white text-slate-700 border border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      {item.category}
                    </button>
                  );
                })}
              </div>

              <span className="px-3 py-1 rounded-full bg-white border border-blue-200 text-xs font-bold text-blue-700">
                Antas: {activeSample.difficulty}
              </span>
            </div>

            <div className="grid lg:grid-cols-12 gap-6 mt-6 items-center">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-blue-700">
                  Itinalagang Tanong ({activeSample.category})
                </div>
                <blockquote className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                  “{activeSample.question}”
                </blockquote>
                <div className="rounded-2xl bg-white border border-blue-100 p-4 shadow-xs">
                  <div className="text-xs font-bold text-slate-500 mb-1">
                    Halimbawang Real-Time Transcription (fil-PH):
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{activeSample.transcript}</p>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-blue-100 p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase">
                    Resulta ng Pagtatasa
                  </span>
                  <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    {activeSample.rating}
                  </span>
                </div>
                <div className="font-display text-4xl font-extrabold text-blue-700">
                  {activeSample.score}
                </div>
                <div className="space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Katatasan at Bigkas</span>
                    <strong className="text-slate-900">
                      {activeSample.breakdown.katatasan} / 25
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Nilalaman at Kaugnayan</span>
                    <strong className="text-slate-900">
                      {activeSample.breakdown.nilalaman} / 30
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Wastong Balarila at Bokabularyo</span>
                    <strong className="text-slate-900">
                      {activeSample.breakdown.balarila} / 25
                    </strong>
                  </div>
                  <div className="flex justify-between">
                    <span>Kumpiyansa at Linaw ng Boses</span>
                    <strong className="text-slate-900">
                      {activeSample.breakdown.kumpiyansa} / 20
                    </strong>
                  </div>
                </div>
                {!user && (
                  <button
                    type="button"
                    onClick={() => openAuthModal('signup')}
                    className="w-full py-2.5 rounded-xl bg-brand-gradient text-white text-xs font-bold hover:opacity-95 transition cursor-pointer"
                  >
                    Subukan Gamit ang Iyong Boses →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Features */}
      <section id="features" className="py-16 sm:py-20 bg-slate-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold mb-3">
              <Award className="w-3.5 h-3.5" />
              <span>Mga Pangunahing Tampok</span>
            </span>
            <h2 className="font-display text-3xl font-extrabold text-slate-900">
              Idinisenyo Para sa Mas Epektibong Pagtatasa
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Pinagsasama ng Bidang-Dila ang makabagong speech recognition at maayos na sistema ng
              pamamahala para sa paaralan.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {PLATFORM_FEATURES.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md hover:border-blue-200 transition"
                >
                  <div className="w-11 h-11 rounded-2xl bg-brand-gradient text-white flex items-center justify-center mb-4 shadow-sm shadow-blue-600/20">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-slate-900">{feat.title}</h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{feat.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 sm:py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl font-extrabold text-slate-900">
              Paano Gumagana ang BIDANG-DILA?
            </h2>
            <p className="text-sm sm:text-base text-slate-600 mt-2">
              Apat na simpleng hakbang mula sa pagpaparehistro hanggang sa pagtanggap ng marka at
              puna.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-3xl bg-slate-50 border border-slate-200/80 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="font-display text-3xl font-extrabold text-blue-600 mb-3">
                    {item.step}
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900">{item.title}</h3>
                  <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Dual Role Cards */}
          <div className="grid md:grid-cols-2 gap-6 mt-12">
            <div className="rounded-3xl bg-brand-soft border border-blue-200 p-7 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white flex items-center justify-center mb-4">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  Para sa mga Mag-aaral
                </h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  <li>• Sagutin ang mga random o itinalagang tanong gamit ang mikropono</li>
                  <li>• Panoorin ang iyong binibigkas na Tagalog na nagiging teksto</li>
                  <li>• Balikan ang lahat ng recording, marka, at puna ng Admin</li>
                </ul>
              </div>
              {!user && (
                <button
                  type="button"
                  onClick={() => openAuthModal('signup')}
                  className="mt-6 self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold shadow-sm cursor-pointer"
                >
                  <span>Gumawa ng Student Account</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="rounded-3xl bg-slate-900 text-white p-7 flex flex-col justify-between">
              <div>
                <div className="w-11 h-11 rounded-2xl bg-sky-500 text-white flex items-center justify-center mb-4">
                  <Users className="w-5 h-5" />
                </div>
                <h3 className="font-display text-xl font-bold">Para sa mga Guro / Admin</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-300">
                  <li>• Lumikha, mag-publish, at magtalaga ng mga tanong sa Filipino</li>
                  <li>• Pakinggan ang boses ng bawat mag-aaral at ihambing sa transkripsyon</li>
                  <li>• Magbigay ng marka gamit ang rubric at mag-export ng Excel/PDF</li>
                </ul>
              </div>
              {!user && (
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="mt-6 self-start inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-900 text-sm font-semibold hover:bg-blue-50 transition cursor-pointer"
                >
                  <span>Mag-Log In sa Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-950 text-slate-300 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <BrandLogo inverted size="sm" showTagline />
          <div className="text-xs text-slate-400 text-center sm:text-right">
            <div>© {new Date().getFullYear()} BIDANG-DILA • Filipino Speaking Assessment Platform</div>
            <div className="mt-1">Husay sa Pagsasalita, Lakas sa Pagpapahayag.</div>
          </div>
        </div>
      </footer>

      {/* Header-Triggered Log In & Sign Up Modals */}
      <AuthModals
        mode={authModal}
        onClose={closeAuthModal}
        onSwitchMode={(next) => setAuthModal(next)}
      />
    </div>
  );
}
