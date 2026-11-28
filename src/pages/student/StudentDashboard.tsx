import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  FileAudio,
  GraduationCap,
  ListChecks,
  Mic,
  RefreshCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { useAuth } from '../../context/AuthContext';
import {
  apiFetch,
  formatDateTime,
  formatDuration,
  getCorrectnessMeta,
  getDifficultyBadgeClasses,
  getDifficultyLabel,
  getResponseStatusMeta,
} from '../../lib/api';
import type { AssignedQuestion, VoiceResponseItem } from '../../lib/types';

interface StudentDashboardData {
  assignmentMode: 'random' | 'manual';
  defaultPrepSeconds: number;
  studentGradeLevel?: string;
  gradeTier?: string;
  gradeTierLabel?: string;
  stats: {
    totalQuestionsAnswered: number;
    completedActivities: number;
    pendingQuestions: number;
    totalSpeakingActivities: number;
  };
  assignedQuestion: AssignedQuestion | null;
  recentResponses: VoiceResponseItem[];
  unreadNotifications: number;
}

function formatGradeTierBadge(tier?: string | null): string {
  if (tier === 'JHS') return 'Junior High (Baitang 7–10)';
  if (tier === 'SHS') return 'Senior High (Baitang 11–12)';
  if (tier === 'Kolehiyo') return 'Kolehiyo';
  return 'Pangkalahatang Antas';
}

export function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [swapping, setSwapping] = useState(false);

  const loadDashboard = async () => {
    try {
      const res = await apiFetch<StudentDashboardData>('/api/student/dashboard');
      setData(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const handleGetAnotherQuestion = async () => {
    if (!data?.assignedQuestion) return;
    setSwapping(true);
    try {
      const res = await apiFetch<{ assignedQuestion: AssignedQuestion | null }>(
        '/api/student/questions/next-random',
        {
          method: 'POST',
          body: JSON.stringify({ excludeQuestionId: data.assignedQuestion.id }),
        }
      );
      setData((prev) => (prev ? { ...prev, assignedQuestion: res.assignedQuestion } : prev));
    } finally {
      setSwapping(false);
    }
  };

  const answeredCount = data?.stats.totalQuestionsAnswered ?? 0;
  const completedCount = data?.stats.completedActivities ?? 0;
  const pendingCount = data?.stats.pendingQuestions ?? 0;
  const totalCount = data?.stats.totalSpeakingActivities ?? 0;
  const progressPct = totalCount > 0 ? Math.min(100, Math.round((answeredCount / totalCount) * 100)) : 0;

  // Radial gauge metrics (r = 26 -> circumference ≈ 163.36)
  const ringRadius = 26;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (progressPct / 100) * ringCircumference;

  const studentGrade = data?.studentGradeLevel || user?.gradeLevel || '';
  const questionTierLabel = formatGradeTierBadge(
    data?.assignedQuestion?.target_grade_level || data?.gradeTier
  );
  const studentTierLabel = data?.gradeTierLabel || formatGradeTierBadge(data?.gradeTier);

  return (
    <DashboardLayout
      pageTitle="Panel ng Mag-aaral"
      pageSubtitle="Husay sa Pagsasalita, Lakas sa Pagpapahayag."
      unreadNotifications={data?.unreadNotifications ?? 0}
    >
      {/* Hero Workspace Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-blue-800 via-blue-700 to-sky-600 text-white p-5 sm:p-7 shadow-lg shadow-blue-900/15 mb-6">
        {/* Decorative architectural backdrop grid & glows */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
        >
          <defs>
            <pattern id="hero-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="1.2" fill="white" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-grid)" />
        </svg>
        <div className="absolute -right-14 -top-16 w-72 h-72 rounded-full bg-sky-300/25 blur-3xl pointer-events-none" />
        <div className="absolute -left-16 -bottom-20 w-64 h-64 rounded-full bg-indigo-400/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 border border-white/20 text-[11px] font-semibold text-sky-100 mb-3">
              <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
              <Sparkles className="w-3.5 h-3.5 text-sky-200" />
              <span>Sentro ng Kasanayan sa Wikang Filipino</span>
            </div>

            <h2 className="font-display text-[22px] sm:text-[26px] font-extrabold tracking-tight leading-tight">
              Kumusta, {user?.fullName}!
            </h2>

            <p className="text-blue-50/90 text-[12.5px] sm:text-[13.5px] mt-1.5 leading-relaxed">
              Handa ka na bang ipakita ang iyong kahusayan sa pagsasalita ng wikang Filipino? Ang
              bawat paksa ay nakahanay sa iyong karanasan sa paaralan at napiling antas.
            </p>

            <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-medium text-blue-50">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/15">
                <span className="text-sky-200">ID ng Mag-aaral:</span>
                <strong className="text-white">{user?.studentIdNumber || '—'}</strong>
              </span>
              {studentGrade && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/15">
                  <GraduationCap className="w-3.5 h-3.5 text-sky-200" />
                  <span className="text-sky-200">Antas:</span>
                  <strong className="text-white">
                    {studentGrade}
                    {data?.gradeTier && data.gradeTier !== 'Pangkalahatan'
                      ? ` (${data.gradeTier})`
                      : ''}
                  </strong>
                </span>
              )}
              {user?.section && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/15">
                  <span className="text-sky-200">Seksyon:</span>
                  <strong className="text-white">{user.section}</strong>
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/12 border border-white/15">
                <span className="text-sky-200">E-mail:</span>
                <strong className="text-white">{user?.email}</strong>
              </span>
            </div>
          </div>

          {/* Interactive Progress & Quick Launch Widget */}
          <div className="shrink-0 w-full lg:w-auto lg:min-w-[265px] rounded-2xl bg-slate-950/20 backdrop-blur-md border border-white/20 p-4 flex flex-col gap-3.5">
            <div className="flex items-center gap-3.5">
              <div className="relative w-15 h-15 shrink-0 flex items-center justify-center">
                <svg className="w-15 h-15 -rotate-90" viewBox="0 0 64 64">
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="rgba(255,255,255,0.2)"
                    strokeWidth="5.5"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r={ringRadius}
                    fill="none"
                    stroke="#7dd3fc"
                    strokeWidth="5.5"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <span className="absolute text-[12px] font-extrabold text-white">
                  {loading ? '—' : `${progressPct}%`}
                </span>
              </div>

              <div className="min-w-0">
                <div className="text-[10.5px] uppercase tracking-wider font-semibold text-sky-200">
                  Katayuan ng Progreso
                </div>
                <div className="text-[14.5px] font-bold text-white leading-snug">
                  {loading ? 'Kinakarga...' : `${answeredCount} sa ${totalCount} Tanong`}
                </div>
                <div className="text-[11px] text-blue-100 mt-0.5 truncate">
                  {pendingCount > 0
                    ? `${pendingCount} pang paksa ang naghihintay`
                    : 'Lahat ng tanong ay natapos na'}
                </div>
              </div>
            </div>

            <Link
              to="/student/speak"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white text-blue-700 font-bold text-[12.5px] shadow-md hover:bg-blue-50 transition"
            >
              <Mic className="w-4 h-4" />
              <span>Simulan ang Pagsasalita</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4 Elevated Stat Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-blue-600 to-sky-400" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Nasagutang Tanong
            </span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-[25px] font-extrabold text-slate-900 tabular-nums leading-none">
            {loading ? '—' : answeredCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">Mga natapos na natatanging tanong</p>
          <div className="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-600 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-emerald-500 to-teal-400" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Naisumiteng Tugon
            </span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <FileAudio className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-[25px] font-extrabold text-slate-900 tabular-nums leading-none">
            {loading ? '—' : completedCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">Kabuuang tugong boses na naipasa</p>
          <div className="mt-3 flex items-center gap-1.5 text-[10.5px] font-semibold text-emerald-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            <span>Naitalang rekording ng boses</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-amber-500 to-orange-400" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Nakabinbing Tanong
            </span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-[25px] font-extrabold text-slate-900 tabular-nums leading-none">
            {loading ? '—' : pendingCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">Mga paksang naghihintay ng sagot</p>
          <div className="mt-3 h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-500 transition-all duration-500"
              style={{
                width: `${totalCount > 0 ? Math.min(100, Math.round((pendingCount / totalCount) * 100)) : 0}%`,
              }}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs hover:shadow-md transition relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-sky-500 to-indigo-500" />
          <div className="flex items-center justify-between mb-2">
            <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
              Kabuuang Gawain
            </span>
            <div className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <ListChecks className="w-4 h-4" />
            </div>
          </div>
          <div className="font-display text-[25px] font-extrabold text-slate-900 tabular-nums leading-none">
            {loading ? '—' : totalCount}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            Paraan: {data?.assignmentMode === 'manual' ? 'Itinalaga ng Guro' : 'Kusang Pagpili'}
          </p>
          <div className="mt-3 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 text-[10.5px] font-semibold">
            <GraduationCap className="w-3 h-3" />
            <span className="truncate">{studentTierLabel}</span>
          </div>
        </div>
      </section>

      {/* Main Workspace Grid: Featured School Prompt + Recent Responses & Speaking Rubric */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Featured Question Card */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-blue-100 shadow-sm p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-[11px] font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                <span>
                  {data?.assignmentMode === 'manual'
                    ? 'Nakatalagang Tanong Pampaaralan'
                    : 'Itinalagang Tanong Pampaaralan (Tagalog)'}
                </span>
              </span>

              {data?.assignmentMode === 'random' && data.assignedQuestion && (
                <button
                  type="button"
                  onClick={handleGetAnotherQuestion}
                  disabled={swapping}
                  className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-blue-600 hover:text-blue-800 px-3 py-1.5 rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-50 transition cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${swapping ? 'animate-spin' : ''}`} />
                  <span>Kumuha ng Ibang Tanong</span>
                </button>
              )}
            </div>

            {loading ? (
              <div className="py-12 text-center text-[13px] text-slate-400">
                Kinukuha ang iyong tanong na akma sa iyong antas...
              </div>
            ) : data?.assignedQuestion ? (
              <div className="rounded-2xl bg-gradient-to-br from-slate-50 via-blue-50/60 to-sky-50/80 dark:from-slate-800/95 dark:via-slate-800/90 dark:to-blue-950/85 border border-blue-100 dark:border-blue-500/30 p-5 sm:p-6 relative overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 mb-3.5">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[10.5px] font-semibold shadow-xs">
                    <GraduationCap className="w-3 h-3" />
                    <span>Angkop sa Antas: {questionTierLabel}</span>
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-white border border-blue-200 text-[10.5px] font-semibold text-blue-700">
                    {data.assignedQuestion.category_name}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full border text-[10.5px] font-semibold ${getDifficultyBadgeClasses(
                      data.assignedQuestion.difficulty
                    )}`}
                  >
                    {getDifficultyLabel(data.assignedQuestion.difficulty)}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10.5px] font-semibold text-slate-600">
                    <Clock className="w-3 h-3 text-slate-400" />
                    <span>Paghahanda: {data.assignedQuestion.prep_seconds} seg.</span>
                  </span>
                </div>

                <div className="text-[11px] font-bold text-blue-700/80 uppercase tracking-wider mb-1.5">
                  {data.assignedQuestion.title}
                </div>
                <blockquote className="font-display text-[17.5px] sm:text-[20.5px] font-bold text-slate-900 leading-snug">
                  “{data.assignedQuestion.content}”
                </blockquote>

                <div className="mt-4 pt-3 border-t border-blue-100/80 flex items-center gap-2 text-[11px] text-slate-600">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                  <span>
                    Ang tanong na ito ay sadyang pinili para sa antas na{' '}
                    <strong className="text-slate-800">{questionTierLabel}</strong> at nakatuon sa
                    buhay-paaralan.
                  </span>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 text-center">
                <CheckCircle2 className="w-9 h-9 text-emerald-500 mx-auto mb-2" />
                <h3 className="font-display text-[15px] font-bold text-slate-900">
                  {data?.assignmentMode === 'manual'
                    ? 'Wala pang nakatalagang tanong sa iyo ngayon.'
                    : 'Nasagutan mo na ang lahat ng aktibong tanong!'}
                </h3>
                <p className="text-[12.5px] text-slate-500 mt-1">
                  {data?.assignmentMode === 'manual'
                    ? 'Maghintay ng bagong tanong mula sa iyong guro o tagapangasiwa.'
                    : 'Napakahusay! Maaari mong balikan ang iyong mga nakaraang tugon o maghintay ng bagong tanong.'}
                </p>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
            <Link
              to="/student/questions"
              className="text-[12.5px] font-semibold text-slate-600 hover:text-blue-700 transition"
            >
              Tingnan lahat ng tanong →
            </Link>
            {data?.assignedQuestion && (
              <button
                type="button"
                onClick={() => navigate(`/student/speak/${data.assignedQuestion!.id}`)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white font-semibold text-[12.5px] shadow-md shadow-blue-600/20 hover:opacity-95 transition cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>Simulan ang Pagsagot</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Stack: Recent Responses + Speaking Guide */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 flex flex-col">
            <div className="flex items-center justify-between mb-3.5">
              <h3 className="font-display text-[15.5px] font-bold text-slate-900">
                Mga Kamakailang Tugon
              </h3>
              <Link
                to="/student/responses"
                className="text-[11.5px] font-semibold text-blue-600 hover:underline"
              >
                Tingnan lahat
              </Link>
            </div>

            {!data || data.recentResponses.length === 0 ? (
              <div className="flex flex-col items-center justify-center text-center py-7 px-3 rounded-2xl bg-slate-50/80 border border-dashed border-slate-200">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-2.5">
                  <FileAudio className="w-5 h-5" />
                </div>
                <p className="text-[13px] font-semibold text-slate-800">
                  Wala ka pang naisumiteng tugon
                </p>
                <p className="text-[11px] text-slate-500 mt-1 max-w-xs">
                  Pindutin ang “Simulan ang Pagsagot” upang i-record ang iyong unang sagot sa
                  Tagalog.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {data.recentResponses.map((resp) => {
                  const statusMeta = getResponseStatusMeta(resp.status);
                  return (
                    <Link
                      key={resp.id}
                      to="/student/responses"
                      className="block rounded-2xl border border-slate-200/80 p-3 hover:border-blue-300 hover:bg-blue-50/30 transition"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold text-slate-900 truncate">
                            {resp.question_title}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {formatDateTime(resp.submitted_at)} •{' '}
                            {formatDuration(resp.duration_seconds)}
                          </div>
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border shrink-0 ${
                            resp.is_correct === 1 || resp.is_correct === 0
                              ? getCorrectnessMeta(resp.is_correct).classes
                              : statusMeta.classes
                          }`}
                        >
                          {resp.is_correct === 1 || resp.is_correct === 0
                            ? getCorrectnessMeta(resp.is_correct).label
                            : statusMeta.label}
                        </span>
                      </div>
                      {resp.score !== null && (
                        <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-blue-700 bg-blue-50/80 rounded-lg px-2.5 py-1">
                          <span>Marka: {resp.score}/100</span>
                          <span>{resp.rating_label}</span>
                        </div>
                      )}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Academic Speaking Rubric Quick Tips */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Award className="w-4 h-4" />
              </div>
              <h3 className="font-display text-[15px] font-bold text-slate-900">
                Gabay sa Mahusay na Pagbigkas
              </h3>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50/90 border border-slate-100 p-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[12px] font-semibold text-slate-800">
                    Malinaw na Panimula at Halimbawa
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Ihayag agad ang iyong pananaw at magbigay ng kongkretong halimbawang pampaaralan.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5 rounded-xl bg-slate-50/90 border border-slate-100 p-2.5">
                <Volume2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <div className="text-[12px] font-semibold text-slate-800">
                    Wastong Bigkas at Katatagan ng Boses
                  </div>
                  <p className="text-[11px] text-slate-500 leading-snug">
                    Magsalita nang katamtaman ang bilis upang malinaw na maitala ng sistema ang
                    iyong tugon.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
