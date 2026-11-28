import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  FileAudio,
  MessageSquare,
  Search,
  XCircle,
} from 'lucide-react';
import { AudioPlayer } from '../../components/AudioPlayer';
import { DashboardLayout } from '../../components/Layout';
import {
  apiFetch,
  ApiError,
  formatDateTime,
  formatDuration,
  getCorrectnessMeta,
  getDifficultyBadgeClasses,
  getDifficultyLabel,
  getResponseStatusMeta,
} from '../../lib/api';
import type { QuestionDifficulty, QuestionStatus, VoiceResponseItem } from '../../lib/types';

interface QuestionDetail {
  id: number;
  title: string;
  content: string;
  category_id: number;
  category_name: string;
  difficulty: QuestionDifficulty;
  status: QuestionStatus;
  is_published: number;
  prep_seconds: number;
  created_at: string;
  response_count: number;
  unique_students_count: number;
}

type VerdictFilter = 'all' | 'pending' | 'correct' | 'incorrect';

export function AdminQuestionResponsesPage() {
  const { id } = useParams();
  const [question, setQuestion] = useState<QuestionDetail | null>(null);
  const [responses, setResponses] = useState<VoiceResponseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [verdictFilter, setVerdictFilter] = useState<VerdictFilter>('all');
  const [savingId, setSavingId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const loadQuestionResponses = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{
        question: QuestionDetail;
        responses: VoiceResponseItem[];
      }>(`/api/admin/questions/${id}`);
      setQuestion(res.question);
      setResponses(res.responses);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Hindi ma-load ang mga tugon para sa tanong na ito.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadQuestionResponses();
  }, [loadQuestionResponses]);

  const counts = useMemo(() => {
    let correct = 0;
    let incorrect = 0;
    let pending = 0;
    for (const r of responses) {
      if (r.is_correct === 1) correct += 1;
      else if (r.is_correct === 0) incorrect += 1;
      else pending += 1;
    }
    return {
      total: responses.length,
      correct,
      incorrect,
      pending,
    };
  }, [responses]);

  const filteredResponses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return responses.filter((r) => {
      if (verdictFilter === 'correct' && r.is_correct !== 1) return false;
      if (verdictFilter === 'incorrect' && r.is_correct !== 0) return false;
      if (verdictFilter === 'pending' && (r.is_correct === 1 || r.is_correct === 0)) return false;

      if (term) {
        const hay = `${r.student_name ?? ''} ${r.student_id_number ?? ''} ${r.student_email ?? ''} ${r.final_transcript ?? ''}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [responses, verdictFilter, search]);

  const handleQuickVerdict = async (resp: VoiceResponseItem, isCorrect: boolean) => {
    setSavingId(resp.id);
    setToast(null);
    try {
      let criteriaScores: Record<string, number> = {};
      try {
        criteriaScores = JSON.parse(resp.criteria_scores_json || '{}');
      } catch {
        criteriaScores = {};
      }
      const nextEvalStatus =
        resp.evaluation_status === 'needs_revision' ? 'needs_revision' : 'evaluated';

      await apiFetch(`/api/admin/responses/${resp.id}/evaluate`, {
        method: 'PUT',
        body: JSON.stringify({
          score: resp.score !== null && resp.score !== undefined ? resp.score : null,
          isCorrect,
          criteriaScores,
          ratingLabel: resp.rating_label || '',
          status: nextEvalStatus,
          feedbackText: resp.feedback_text || '',
          allowResubmit: Number(resp.allow_resubmit || 0) === 1,
        }),
      });

      setResponses((prev) =>
        prev.map((item) =>
          item.id === resp.id
            ? {
                ...item,
                is_correct: isCorrect ? 1 : 0,
                evaluation_status: nextEvalStatus,
                status: nextEvalStatus === 'needs_revision' ? 'needs_revision' : 'evaluated',
              }
            : item
        )
      );
      setToast(
        `Naipadala na sa mag-aaral ang hatol (${isCorrect ? 'Tama (Correct)' : 'Mali (Incorrect)'}).`
      );
    } catch (err) {
      setToast(err instanceof ApiError ? err.message : 'Hindi ma-save ang hatol.');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <DashboardLayout pageTitle="Mga Tugon sa Tanong">
      {toast && (
        <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm text-emerald-800 flex items-center justify-between gap-3">
          <span>{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="text-xs font-bold underline cursor-pointer shrink-0"
          >
            Isara
          </button>
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-400">
          Nilo-load ang mga tugon para sa tanong...
        </div>
      ) : error || !question ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-4">
          <div className="font-semibold text-slate-800">
            {error || 'Hindi nahanap ang hinahanap na tanong.'}
          </div>
          <Link
            to="/admin/questions"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Bumalik sa Pamamahala ng Tanong</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Question Context Card */}
          <div className="bg-white rounded-3xl border border-blue-100 p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                  {question.category_name}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${getDifficultyBadgeClasses(
                    question.difficulty
                  )}`}
                >
                  {getDifficultyLabel(question.difficulty)}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                    question.status === 'active'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : question.status === 'archived'
                        ? 'bg-slate-100 text-slate-600 border-slate-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {question.status.toUpperCase()}
                </span>
                <span className="text-xs text-slate-500">
                  Oras ng Paghahanda: <strong>{question.prep_seconds}s</strong>
                </span>
              </div>

              <Link
                to="/admin/questions"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:text-blue-700 hover:border-blue-300"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Pamamahala ng Tanong</span>
              </Link>
            </div>

            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                {question.title}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 mt-1">
                “{question.content}”
              </h2>
            </div>

            {/* Inline summary strip & filters (no dashboard stat boxes) */}
            <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                <span>
                  Mag-aaral: <strong className="text-slate-900">{question.unique_students_count}</strong>
                </span>
                <span className="text-slate-300">•</span>
                <span>
                  Kabuuang Tugon: <strong className="text-blue-700">{counts.total}</strong>
                </span>
                <span className="text-slate-300">•</span>
                <span>
                  Tama: <strong className="text-emerald-700">{counts.correct}</strong>
                </span>
                <span className="text-slate-300">•</span>
                <span>
                  Mali: <strong className="text-rose-700">{counts.incorrect}</strong>
                </span>
                <span className="text-slate-300">•</span>
                <span>
                  Nakabinbin: <strong className="text-amber-700">{counts.pending}</strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[240px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="question-responses-search"
                    name="search"
                    type="text"
                    aria-label="Maghanap ng mag-aaral o sagot"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Maghanap ng mag-aaral o sagot..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                {(
                  [
                    { key: 'all', label: `Lahat (${counts.total})` },
                    { key: 'pending', label: `Nakabinbin (${counts.pending})` },
                    { key: 'correct', label: `Tama (${counts.correct})` },
                    { key: 'incorrect', label: `Mali (${counts.incorrect})` },
                  ] as Array<{ key: VerdictFilter; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setVerdictFilter(tab.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                      verdictFilter === tab.key
                        ? 'bg-brand-gradient text-white shadow-xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-blue-50/70 hover:text-blue-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* All Student Responses for This Question */}
          {responses.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
              <FileAudio className="w-10 h-10 text-slate-300 mx-auto" />
              <div className="font-semibold text-slate-700">
                Wala pang mag-aaral na sumasagot sa tanong na ito
              </div>
              <p className="text-xs text-slate-500">
                Lilitaw dito ang lahat ng voice recording at transkripsyon sa sandaling magsumite ang
                mga mag-aaral.
              </p>
            </div>
          ) : filteredResponses.length === 0 ? (
            <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center space-y-2">
              <MessageSquare className="w-9 h-9 text-slate-300 mx-auto" />
              <div className="font-semibold text-slate-700">
                Walang tugon na tumugma sa iyong filter
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {filteredResponses.map((r) => {
                const statusMeta = getResponseStatusMeta(r.status);
                const correctnessMeta = getCorrectnessMeta(r.is_correct);
                const isSaving = savingId === r.id;

                return (
                  <div
                    key={r.id}
                    className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4"
                  >
                    {/* Student & Status Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-slate-900">
                            {r.student_name}
                          </h3>
                          {r.student_id_number && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-mono text-[11px] font-semibold">
                              {r.student_id_number}
                            </span>
                          )}
                          {(r.grade_level || r.section) && (
                            <span className="text-xs text-slate-500">
                              {[r.grade_level, r.section].filter(Boolean).join(' • ')}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-1">
                          Attempt #{r.attempt_number} • {formatDateTime(r.submitted_at)} •{' '}
                          {formatDuration(r.duration_seconds)} • {r.word_count} salita
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs font-bold ${correctnessMeta.classes}`}
                        >
                          {correctnessMeta.state === 'correct' ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : correctnessMeta.state === 'incorrect' ? (
                            <XCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>{correctnessMeta.label}</span>
                        </span>

                        {(r.is_correct === 1 || r.is_correct === 0 || r.status === 'needs_revision') && (
                          <span
                            className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${statusMeta.classes}`}
                          >
                            {statusMeta.label}
                          </span>
                        )}

                        {r.score !== null && r.score !== undefined && (
                          <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white text-xs font-extrabold">
                            {r.score}/100
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Audio + Full Transcript */}
                    <div className="grid lg:grid-cols-12 gap-4 items-start">
                      <div className="lg:col-span-5">
                        <AudioPlayer
                          src={`/api/responses/${r.id}/audio`}
                          knownDurationSeconds={r.duration_seconds}
                          title={`Sagot na Boses (${formatDuration(r.duration_seconds)})`}
                        />
                      </div>

                      <div className="lg:col-span-7 rounded-2xl bg-slate-50 border border-slate-200 p-4 text-sm leading-relaxed text-slate-800 min-h-[96px]">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                          Transkripsyon ng Sagot
                        </div>
                        {r.final_transcript ? (
                          <p className="whitespace-pre-wrap">{r.final_transcript}</p>
                        ) : (
                          <span className="italic text-slate-400">
                            (Walang naitalang tekstong transkripsyon para sa recording na ito.)
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Feedback summary when present */}
                    {(r.feedback_text || r.rating_label) && (
                      <div className="rounded-2xl bg-brand-soft border border-blue-200/80 p-3.5 text-xs text-slate-700 flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <Award className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold text-slate-900">Puna ng Admin: </span>
                            <span className="whitespace-pre-wrap">
                              {r.feedback_text || 'Walang karagdagang komento.'}
                            </span>
                          </div>
                        </div>
                        {r.rating_label && (
                          <span className="font-bold text-blue-700">{r.rating_label}</span>
                        )}
                      </div>
                    )}

                    {/* Quick Verdict + Full Studio Link */}
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-500 mr-1">
                          Mabilisang Hatol:
                        </span>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleQuickVerdict(r, true)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-60 ${
                            r.is_correct === 1
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Tama</span>
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void handleQuickVerdict(r, false)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer disabled:opacity-60 ${
                            r.is_correct === 0
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Mali</span>
                        </button>
                      </div>

                      <Link
                        to={`/admin/responses/${r.id}`}
                        state={{
                          backTo: `/admin/questions/${question.id}/responses`,
                          backLabel: 'Bumalik sa Mga Tugon sa Tanong',
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-gradient text-white text-xs font-semibold shadow-xs hover:opacity-95"
                      >
                        <span>Pakinggan & Suriin</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}
