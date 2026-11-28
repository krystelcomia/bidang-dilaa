import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Award,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  History,
  Languages,
  MessageSquare,
  Mic,
  MicOff,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Square,
  XCircle,
} from 'lucide-react';
import { AudioPlayer } from '../../components/AudioPlayer';
import { DashboardLayout } from '../../components/Layout';
import { WaveformVisualizer } from '../../components/WaveformVisualizer';
import { useTagalogSpeechRecorder } from '../../hooks/useTagalogSpeechRecorder';
import {
  apiFetch,
  ApiError,
  formatDateTime,
  formatDuration,
  getCorrectnessMeta,
  getDifficultyBadgeClasses,
  getDifficultyLabel,
} from '../../lib/api';
import type {
  AssignedQuestion,
  SpeakingSessionHistoryItem,
  SpeakingSessionOverallStats,
  VoiceResponseItem,
} from '../../lib/types';

interface SpeakingSessionStartResponse {
  assignmentMode: 'random' | 'manual';
  session: SpeakingSessionHistoryItem | null;
  question: AssignedQuestion | null;
  currentResponses: VoiceResponseItem[];
  sessionsHistory: SpeakingSessionHistoryItem[];
  overallStats: SpeakingSessionOverallStats;
  settings: {
    defaultPrepSeconds: number;
    allowTranscriptEditBeforeSubmit: boolean;
  };
}

interface SpeakingHistoryRefreshResponse {
  activeSession: SpeakingSessionHistoryItem | null;
  currentResponses: VoiceResponseItem[];
  sessionsHistory: SpeakingSessionHistoryItem[];
  overallStats: SpeakingSessionOverallStats;
}

function ResponseCard({
  resp,
  indexNumber,
}: {
  resp: VoiceResponseItem;
  indexNumber?: number;
}) {
  const correctness = getCorrectnessMeta(resp.is_correct);

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 sm:p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="space-y-1 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            {indexNumber !== undefined && (
              <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-bold">
                #{indexNumber}
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
              {resp.category_name}
            </span>
            <span
              className={`px-2.5 py-0.5 rounded-full border font-semibold ${getDifficultyBadgeClasses(
                resp.difficulty
              )}`}
            >
              {getDifficultyLabel(resp.difficulty)}
            </span>
            <span className="text-slate-500">
              {formatDateTime(resp.submitted_at)} • {formatDuration(resp.duration_seconds)}
            </span>
          </div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 pt-0.5">
            {resp.question_title}
          </div>
          <div className="font-display text-[14.5px] sm:text-[15.5px] font-bold text-slate-900 leading-snug">
            “{resp.question_content}”
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-bold ${correctness.classes}`}
          >
            {correctness.state === 'correct' ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : correctness.state === 'incorrect' ? (
              <XCircle className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            <span>{correctness.label}</span>
          </span>
          {resp.score !== null && resp.score !== undefined && (
            <span className="px-2.5 py-1 rounded-full bg-blue-600 text-white text-[11px] font-extrabold">
              {resp.score}/100
            </span>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-3.5 items-start">
        <div className="lg:col-span-5">
          <AudioPlayer
            src={`/api/responses/${resp.id}/audio`}
            knownDurationSeconds={resp.duration_seconds}
            title={`Sagot na Boses (${formatDuration(resp.duration_seconds)})`}
          />
        </div>
        <div className="lg:col-span-7 rounded-xl bg-white border border-slate-200 p-3.5 text-[13px] text-slate-800 leading-relaxed min-h-[76px]">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Iyong Sagot (Transkripsyon)
          </div>
          {resp.final_transcript ? (
            <p className="whitespace-pre-wrap">{resp.final_transcript}</p>
          ) : (
            <span className="italic text-slate-400">
              (Audio recording lamang — walang tekstong transkripsyon.)
            </span>
          )}
        </div>
      </div>

      {(resp.evaluation_status !== 'pending' ||
        resp.is_correct === 1 ||
        resp.is_correct === 0 ||
        resp.feedback_text) && (
        <div
          className={`rounded-xl border p-3.5 text-[12.5px] space-y-1.5 ${
            resp.is_correct === 1
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-950'
              : resp.is_correct === 0
                ? 'bg-rose-50/70 border-rose-200 text-rose-950'
                : 'bg-blue-50/70 border-blue-200 text-slate-800'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
            <span className="inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 shrink-0" />
              <span>Puna mula sa Admin</span>
            </span>
            {resp.rating_label && <span className="text-[11px]">{resp.rating_label}</span>}
          </div>
          {resp.feedback_text ? (
            <div className="flex items-start gap-2">
              <MessageSquare className="w-3.5 h-3.5 shrink-0 mt-0.5 opacity-80" />
              <p className="whitespace-pre-wrap">{resp.feedback_text}</p>
            </div>
          ) : (
            <p className="text-[11.5px] opacity-80">
              Minarkahan ng Admin ang sagot na ito bilang <strong>{correctness.label}</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function SpeakingActivityPage() {
  const { questionId } = useParams();
  const navigate = useNavigate();

  const [assignmentMode, setAssignmentMode] = useState<'random' | 'manual'>('random');
  const [session, setSession] = useState<SpeakingSessionHistoryItem | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<AssignedQuestion | null>(null);
  const [allowTranscriptEdit, setAllowTranscriptEdit] = useState(true);
  const [currentResponses, setCurrentResponses] = useState<VoiceResponseItem[]>([]);
  const [sessionsHistory, setSessionsHistory] = useState<SpeakingSessionHistoryItem[]>([]);
  const [overallStats, setOverallStats] = useState<SpeakingSessionOverallStats>({
    totalSessions: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    totalIncorrect: 0,
    totalPending: 0,
  });

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [swapping, setSwapping] = useState(false);
  const [refreshingHistory, setRefreshingHistory] = useState(false);
  const [finishingSession, setFinishingSession] = useState(false);
  const [expandedSessionIds, setExpandedSessionIds] = useState<Record<number, boolean>>({});

  const [isReviewStep, setIsReviewStep] = useState(false);
  const [isEditingTranscript, setIsEditingTranscript] = useState(false);
  const [wasTranscriptEdited, setWasTranscriptEdited] = useState(false);
  const [initialCapturedTranscript, setInitialCapturedTranscript] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitNotice, setSubmitNotice] = useState<string | null>(null);

  const sessionIdRef = useRef<number | null>(null);
  const skipNextRouteStartRef = useRef(false);

  const recorder = useTagalogSpeechRecorder();
  const resetRecorder = recorder.resetRecording;

  const applySessionStartPayload = useCallback((data: SpeakingSessionStartResponse) => {
    setAssignmentMode(data.assignmentMode);
    setSession(data.session);
    sessionIdRef.current = data.session?.id ?? null;
    setCurrentQuestion(data.question);
    setAllowTranscriptEdit(data.settings.allowTranscriptEditBeforeSubmit);
    setCurrentResponses(data.currentResponses);
    setSessionsHistory(data.sessionsHistory);
    setOverallStats(data.overallStats);
    if (data.sessionsHistory.length > 0) {
      setExpandedSessionIds((prev) => ({
        ...prev,
        [data.sessionsHistory[0].id]: true,
      }));
    }
  }, []);

  useEffect(() => {
    if (skipNextRouteStartRef.current) {
      skipNextRouteStartRef.current = false;
      return;
    }

    let cancelled = false;
    async function startSession() {
      setLoading(true);
      setLoadError(null);
      setSubmitNotice(null);
      setSubmitError(null);
      setIsReviewStep(false);
      setIsEditingTranscript(false);
      setWasTranscriptEdited(false);
      setInitialCapturedTranscript('');
      resetRecorder();

      try {
        const requestedQid = Number(questionId);
        const res = await apiFetch<SpeakingSessionStartResponse>(
          '/api/student/speaking-sessions/start',
          {
            method: 'POST',
            body: JSON.stringify(
              Number.isInteger(requestedQid) && requestedQid > 0
                ? { initialQuestionId: requestedQid }
                : {}
            ),
          }
        );
        if (!cancelled) {
          applySessionStartPayload(res);
          if (!res.question) {
            setLoadError(
              res.assignmentMode === 'manual'
                ? 'Wala pang nakatalagang tanong sa iyo mula sa Admin ngayon.'
                : 'Wala pang aktibong tanong sa sistema ngayon.'
            );
          }
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(
            err instanceof ApiError
              ? err.message
              : 'Hindi ma-load ang gawain sa pagsasalita.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void startSession();
    return () => {
      cancelled = true;
    };
  }, [questionId, applySessionStartPayload, resetRecorder]);

  const refreshHistoryFromServer = useCallback(async () => {
    setRefreshingHistory(true);
    try {
      const sid = sessionIdRef.current;
      const url = sid
        ? `/api/student/speaking-sessions/history?sessionId=${sid}`
        : '/api/student/speaking-sessions/history';
      const data = await apiFetch<SpeakingHistoryRefreshResponse>(url);
      if (data.activeSession) {
        setSession(data.activeSession);
      }
      setCurrentResponses(data.currentResponses);
      setSessionsHistory(data.sessionsHistory);
      setOverallStats(data.overallStats);
    } catch {
      // ignore transient refresh failure
    } finally {
      setRefreshingHistory(false);
    }
  }, []);

  // Automatically sync Admin feedback when the student returns focus to this tab
  useEffect(() => {
    const onFocusOrVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshHistoryFromServer();
      }
    };
    window.addEventListener('focus', onFocusOrVisible);
    document.addEventListener('visibilitychange', onFocusOrVisible);
    return () => {
      window.removeEventListener('focus', onFocusOrVisible);
      document.removeEventListener('visibilitychange', onFocusOrVisible);
    };
  }, [refreshHistoryFromServer]);

  // Transition into Review Step once recording stops and audioBlob is ready
  useEffect(() => {
    if (recorder.recorderStatus === 'stopped' && recorder.audioBlob && !isReviewStep) {
      setInitialCapturedTranscript(recorder.finalTranscript);
      setIsReviewStep(true);
    }
  }, [recorder.recorderStatus, recorder.audioBlob, recorder.finalTranscript, isReviewStep]);

  const handleSwapQuestion = async () => {
    if (!currentQuestion || swapping) return;
    setSwapping(true);
    setSubmitNotice(null);
    setSubmitError(null);
    try {
      const res = await apiFetch<{ assignedQuestion: AssignedQuestion | null }>(
        '/api/student/questions/next-random',
        {
          method: 'POST',
          body: JSON.stringify({
            excludeQuestionId: currentQuestion.id,
            continuous: true,
          }),
        }
      );
      if (res.assignedQuestion) {
        setCurrentQuestion(res.assignedQuestion);
        setIsReviewStep(false);
        setIsEditingTranscript(false);
        setWasTranscriptEdited(false);
        setInitialCapturedTranscript('');
        recorder.resetRecording();
      }
    } finally {
      setSwapping(false);
    }
  };

  const handleRetry = () => {
    setIsReviewStep(false);
    setIsEditingTranscript(false);
    setWasTranscriptEdited(false);
    setSubmitError(null);
    recorder.resetRecording();
  };

  const handleSubmit = async () => {
    if (!currentQuestion || !recorder.audioBlob) return;
    setSubmitError(null);
    setSubmitNotice(null);
    setSubmitting(true);

    try {
      const formData = new FormData();
      const ext = recorder.audioBlob.type.includes('mp4')
        ? 'm4a'
        : recorder.audioBlob.type.includes('ogg')
          ? 'ogg'
          : 'webm';
      formData.append('audio', recorder.audioBlob, `voice-response.${ext}`);
      formData.append('questionId', String(currentQuestion.id));
      if (currentQuestion.assignment_id) {
        formData.append('assignmentId', String(currentQuestion.assignment_id));
      }
      if (sessionIdRef.current) {
        formData.append('speakingSessionId', String(sessionIdRef.current));
      }
      formData.append('continuous', 'true');
      formData.append('durationSeconds', String(recorder.elapsedSeconds));
      formData.append('rawTranscript', initialCapturedTranscript || recorder.finalTranscript);
      formData.append('finalTranscript', recorder.finalTranscript);
      formData.append('languageCode', 'fil-PH');
      formData.append(
        'recognitionMethod',
        recorder.speechSupported
          ? recorder.speechState === 'error'
            ? 'mixed'
            : 'web_speech_fil_ph'
          : 'unavailable_manual_fallback'
      );
      formData.append('wasEdited', String(wasTranscriptEdited));

      const res = await apiFetch<{
        id: number;
        message: string;
        response: VoiceResponseItem | null;
        nextQuestion: AssignedQuestion | null;
      }>('/api/student/responses', {
        method: 'POST',
        body: formData,
      });

      const submittedItem = res.response;
      const nextCount = currentResponses.length + (submittedItem ? 1 : 0);
      if (submittedItem) {
        setCurrentResponses((prev) => [submittedItem, ...prev]);
        setOverallStats((prev) => ({
          ...prev,
          totalSessions:
            currentResponses.length === 0 ? prev.totalSessions + 1 : prev.totalSessions,
          totalAnswered: prev.totalAnswered + 1,
          totalPending: prev.totalPending + 1,
        }));
      }

      // Immediately prepare the next question so the session continues seamlessly
      setIsReviewStep(false);
      setIsEditingTranscript(false);
      setWasTranscriptEdited(false);
      setInitialCapturedTranscript('');
      recorder.resetRecording();

      if (res.nextQuestion) {
        setCurrentQuestion(res.nextQuestion);
      }
      if (questionId) {
        skipNextRouteStartRef.current = true;
        navigate('/student/speak', { replace: true });
      }

      setSubmitNotice(
        `Naisumite at naipadala sa Admin ang sagot #${nextCount}! Nakahanda na ang susunod na tanong — maaari kang magpatuloy hanggang kailan mo nais.`
      );
    } catch (err) {
      setSubmitError(
        err instanceof ApiError
          ? err.message
          : 'Nabigo ang pagsusumite ng iyong sagot. Pakisubukan muli.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleFinishSession = async () => {
    if (!sessionIdRef.current || finishingSession || currentResponses.length === 0) return;
    setFinishingSession(true);
    setSubmitNotice(null);
    try {
      const res = await apiFetch<SpeakingSessionStartResponse>(
        `/api/student/speaking-sessions/${sessionIdRef.current}/finish`,
        { method: 'POST' }
      );
      applySessionStartPayload(res);
      setIsReviewStep(false);
      setIsEditingTranscript(false);
      setWasTranscriptEdited(false);
      setInitialCapturedTranscript('');
      recorder.resetRecording();
      setSubmitNotice(
        'Nai-save ang natapos na sesyon sa iyong kasaysayan sa ibaba. Nakahanda na ang panibagong sesyon!'
      );
    } finally {
      setFinishingSession(false);
    }
  };

  const toggleSessionExpanded = (sid: number) => {
    setExpandedSessionIds((prev) => ({
      ...prev,
      [sid]: !prev[sid],
    }));
  };

  const speechStatusBadge = () => {
    if (!recorder.speechSupported) {
      return {
        label: 'Hindi Sinusuportahan sa Browser ang fil-PH STT',
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
      };
    }
    if (recorder.speechState === 'listening') {
      return {
        label: 'Aktibo: Nakikinig sa Tagalog (fil-PH)',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
    if (recorder.speechState === 'reconnecting') {
      return {
        label: 'Ipinagpapatuloy ang pagkilala sa Tagalog...',
        cls: 'bg-sky-50 text-sky-700 border-sky-200',
      };
    }
    if (recorder.speechState === 'paused') {
      return {
        label: 'Naka-pause ang Speech Recognition',
        cls: 'bg-amber-50 text-amber-700 border-amber-200',
      };
    }
    if (recorder.speechState === 'error') {
      return {
        label: 'Nadiskonekta ang Speech Service (Nire-record pa rin ang Audio)',
        cls: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    }
    return {
      label: 'Handa: Filipino / Tagalog (fil-PH)',
      cls: 'bg-blue-50 text-blue-700 border-blue-200',
    };
  };

  const micStatusBadge = () => {
    if (recorder.micPermission === 'granted') {
      return {
        label: 'Pinahintulutan ang Mikropono',
        cls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    }
    if (recorder.micPermission === 'denied') {
      return {
        label: 'Tinanggihan ang Mikropono',
        cls: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    }
    if (recorder.micPermission === 'unavailable') {
      return {
        label: 'Walang Mikropono',
        cls: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    }
    return {
      label: 'Naghihintay ng Pahintulot sa Mikropono',
      cls: 'bg-slate-100 text-slate-700 border-slate-200',
    };
  };

  const sttBadge = speechStatusBadge();
  const micBadge = micStatusBadge();

  return (
    <DashboardLayout
      pageTitle="Simulan ang Pagsasalita"
      pageSubtitle="Tuloy-tuloy na sesyon sa pagsasalita ng wikang Filipino"
    >
      <div className="space-y-6">
        {loading ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center text-slate-500">
            Inihahanda ang iyong gawain sa pagsasalita...
          </div>
        ) : loadError || !currentQuestion ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-10 text-center max-w-xl mx-auto">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto mb-3" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              Walang Magagamit na Tanong
            </h2>
            <p className="text-sm text-slate-600 mt-1 mb-5">
              {loadError || 'Wala pang magagamit na tanong sa ngayon.'}
            </p>
            <Link
              to="/student/questions"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-gradient text-white text-sm font-semibold"
            >
              Pumunta sa Mga Tanong Ko
            </Link>
          </div>
        ) : (
          <div className="space-y-5">
            {submitNotice && (
              <div
                role="status"
                className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-[13px] font-medium text-emerald-800 flex items-center justify-between gap-3 animate-fade-up"
              >
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{submitNotice}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSubmitNotice(null)}
                  className="text-xs font-bold underline cursor-pointer shrink-0"
                >
                  Isara
                </button>
              </div>
            )}

            {/* Question Card — starts immediately */}
            <div className="bg-white rounded-3xl border border-blue-100 shadow-xs p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full bg-blue-600 text-white text-xs font-bold">
                    Sesyon Ngayon • Nasagot: {currentResponses.length}
                  </span>
                  <span className="px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-bold">
                    {currentQuestion.category_name}
                  </span>
                  <span
                    className={`px-3 py-1 rounded-full border text-xs font-bold ${getDifficultyBadgeClasses(
                      currentQuestion.difficulty
                    )}`}
                  >
                    {getDifficultyLabel(currentQuestion.difficulty)}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-semibold text-slate-500">
                    {currentQuestion.title}
                  </span>
                  {assignmentMode === 'random' && (
                    <button
                      type="button"
                      onClick={() => void handleSwapQuestion()}
                      disabled={swapping || recorder.recorderStatus === 'recording'}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 px-3 py-1.5 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 disabled:opacity-50 transition cursor-pointer"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${swapping ? 'animate-spin' : ''}`} />
                      <span>Palitan ang Tanong</span>
                    </button>
                  )}
                </div>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                “{currentQuestion.content}”
              </h2>
            </div>

            {/* Immediate Recording & Live Tagalog Recognition Studio */}
            {!isReviewStep ? (
              <div className="grid lg:grid-cols-12 gap-5 animate-fade-up">
                {/* Left: Mic Controls + Visualizer */}
                <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col items-center justify-between text-center">
                  <div className="w-full flex flex-wrap items-center justify-center gap-2 mb-4">
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-semibold ${micBadge.cls}`}
                    >
                      {micBadge.label}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-semibold flex items-center gap-1.5 ${sttBadge.cls}`}
                    >
                      <Languages className="w-3.5 h-3.5" />
                      <span>{sttBadge.label}</span>
                    </span>
                  </div>

                  {recorder.micError && (
                    <div className="w-full mb-4 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-left text-xs text-rose-800 flex items-start gap-2.5">
                      <ShieldAlert className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-bold">Hindi Magamit ang Mikropono</div>
                        <p className="mt-1">{recorder.micError}</p>
                      </div>
                    </div>
                  )}

                  {/* Microphone Button */}
                  <div className="my-3 flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => {
                        if (recorder.recorderStatus === 'idle') void recorder.startRecording();
                        else if (recorder.recorderStatus === 'recording') recorder.stopRecording();
                        else if (recorder.recorderStatus === 'paused') recorder.resumeRecording();
                      }}
                      disabled={recorder.recorderStatus === 'requesting_mic'}
                      aria-label="Mikropono"
                      className={`w-24 h-24 rounded-full flex items-center justify-center text-white shadow-xl transition cursor-pointer ${
                        recorder.recorderStatus === 'recording'
                          ? 'bg-rose-600 animate-mic-pulse shadow-rose-500/35'
                          : recorder.recorderStatus === 'paused'
                            ? 'bg-amber-500 shadow-amber-500/30'
                            : 'bg-brand-gradient shadow-blue-600/30 hover:scale-105'
                      }`}
                    >
                      {recorder.recorderStatus === 'recording' ? (
                        <Mic className="w-10 h-10" />
                      ) : recorder.micPermission === 'denied' ? (
                        <MicOff className="w-10 h-10" />
                      ) : (
                        <Mic className="w-10 h-10" />
                      )}
                    </button>

                    <div className="mt-3.5 flex items-center gap-2 font-display text-3xl font-extrabold text-slate-900">
                      <Clock className="w-5 h-5 text-blue-600" />
                      <span>{formatDuration(recorder.elapsedSeconds)}</span>
                    </div>
                    <p className="text-xs font-medium text-slate-500 mt-1">
                      {recorder.recorderStatus === 'idle' &&
                        'Pindutin ang mikropono o “Start Recording” upang sagutin agad'}
                      {recorder.recorderStatus === 'requesting_mic' &&
                        'Hinihingi ang pahintulot sa mikropono...'}
                      {recorder.recorderStatus === 'recording' &&
                        'Aktibong nakikinig at nagre-record ng boses (Tagalog fil-PH)...'}
                      {recorder.recorderStatus === 'paused' && 'Naka-pause ang pag-record'}
                    </p>
                  </div>

                  <WaveformVisualizer
                    analyser={recorder.analyserNode}
                    active={recorder.recorderStatus === 'recording'}
                    paused={recorder.recorderStatus === 'paused'}
                  />

                  {/* Action Buttons */}
                  <div className="w-full mt-5 flex flex-wrap items-center justify-center gap-2.5">
                    {recorder.recorderStatus === 'idle' && (
                      <button
                        type="button"
                        onClick={() => void recorder.startRecording()}
                        className="flex-1 min-w-[160px] py-3 px-4 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-sm hover:opacity-95 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play className="w-4 h-4" />
                        <span>Start Recording</span>
                      </button>
                    )}

                    {(recorder.recorderStatus === 'recording' ||
                      recorder.recorderStatus === 'paused') && (
                      <>
                        {recorder.canPause && (
                          <button
                            type="button"
                            onClick={
                              recorder.recorderStatus === 'recording'
                                ? recorder.pauseRecording
                                : recorder.resumeRecording
                            }
                            className="py-2.5 px-4 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 font-semibold text-sm hover:bg-amber-100 flex items-center gap-2 cursor-pointer"
                          >
                            {recorder.recorderStatus === 'recording' ? (
                              <>
                                <Pause className="w-4 h-4" />
                                <span>Pause Recording</span>
                              </>
                            ) : (
                              <>
                                <Play className="w-4 h-4" />
                                <span>Resume</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={recorder.stopRecording}
                          className="py-2.5 px-5 rounded-xl bg-rose-600 text-white font-semibold text-sm hover:bg-rose-700 flex items-center gap-2 shadow-sm cursor-pointer"
                        >
                          <Square className="w-4 h-4" />
                          <span>Stop Recording</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Right: Real-Time Tagalog Speech Transcription */}
                <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900">
                        Real-Time Tagalog Transcription (fil-PH)
                      </h3>
                      <p className="text-xs text-slate-500">
                        Lumalabas dito ang mga binibigkas mong salitang Filipino habang nagsasalita.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                      {recorder.finalTranscript
                        ? `${recorder.finalTranscript.split(/\s+/).filter(Boolean).length} salita`
                        : '0 salita'}
                    </span>
                  </div>

                  {recorder.speechNotice && (
                    <div className="mb-3 rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>{recorder.speechNotice}</span>
                    </div>
                  )}

                  <div className="flex-1 min-h-[240px] rounded-2xl bg-slate-50 border border-slate-200 p-5 text-base leading-relaxed text-slate-800 overflow-y-auto">
                    {!recorder.finalTranscript && !recorder.interimTranscript ? (
                      <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 py-8">
                        <Languages className="w-8 h-8 mb-2 opacity-60" />
                        <p className="text-sm font-medium text-slate-500">
                          {recorder.speechSupported
                            ? 'Magsimulang magsalita sa wikang Tagalog upang lumabas ang transkripsyon...'
                            : 'Hindi available ang awtomatikong speech recognition sa browser na ito — nire-record pa rin ang iyong boses.'}
                        </p>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">
                        <span>{recorder.finalTranscript}</span>
                        {recorder.interimTranscript && (
                          <span className="text-blue-600 italic">
                            {recorder.finalTranscript ? ' ' : ''}
                            {recorder.interimTranscript}
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <div className="mt-3 text-xs text-slate-500 flex items-center justify-between">
                    <span>Wika ng Pagkilala: Filipino / Tagalog (fil-PH)</span>
                    <span>Awtomatikong sine-save sa database pagkatapos isumite</span>
                  </div>
                </div>
              </div>
            ) : (
              /* Review & Submit Step */
              <div className="bg-white rounded-3xl border border-blue-100 shadow-sm p-6 sm:p-7 space-y-5 animate-fade-up">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="font-display text-xl font-bold text-slate-900">
                      Suriin ang Iyong Sagot Bago Isumite
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Pagkatapos isumite, lalabas sa ibaba ang iyong sagot at magpapatuloy sa
                      susunod na tanong.
                    </p>
                  </div>
                  <span className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold">
                    Tagal ng Recording: {formatDuration(recorder.elapsedSeconds)}
                  </span>
                </div>

                {submitError && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700 font-medium">
                    {submitError}
                  </div>
                )}

                {recorder.audioUrl && (
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 mb-2">
                      Pakinggan ang Iyong Voice Recording
                    </label>
                    <AudioPlayer
                      src={recorder.audioUrl}
                      knownDurationSeconds={recorder.elapsedSeconds}
                      title="Recorded Voice Response"
                    />
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <label className="block text-sm font-semibold text-slate-800">
                      {recorder.speechSupported
                        ? 'Natukoy na Transkripsyon (Tagalog)'
                        : 'Manwal na Transkripsyon (Fallback — Hindi sinusuportahan ng browser ang STT)'}
                    </label>
                    {allowTranscriptEdit && recorder.speechSupported && (
                      <button
                        type="button"
                        onClick={() => setIsEditingTranscript((prev) => !prev)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{isEditingTranscript ? 'Tapusin ang Pag-edit' : 'I-edit ang Teksto'}</span>
                      </button>
                    )}
                  </div>

                  {!recorder.speechSupported && (
                    <div className="mb-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-900">
                      Paalala: Hindi sinusuportahan ng kasalukuyang browser ang awtomatikong Tagalog
                      Speech Recognition. Maaari mong ilagay nang manwal ang sinabi mo sa ibaba o
                      isumite nang direkta ang voice recording.
                    </div>
                  )}

                  {isEditingTranscript ||
                  !recorder.speechSupported ||
                  recorder.speechState === 'error' ? (
                    <textarea
                      rows={4}
                      value={recorder.finalTranscript}
                      onChange={(e) => {
                        recorder.setFinalTranscript(e.target.value);
                        setWasTranscriptEdited(true);
                      }}
                      placeholder={
                        recorder.speechSupported
                          ? 'Maaari mong iwasto ang mga salita dito kung kinakailangan...'
                          : 'Isulat dito ang buod o eksaktong sinabi sa voice recording (opsyonal)...'
                      }
                      className="w-full rounded-2xl border border-slate-300 p-4 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-600"
                    />
                  ) : (
                    <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-sm sm:text-base leading-relaxed text-slate-800 min-h-[110px]">
                      {recorder.finalTranscript || (
                        <span className="text-slate-400 italic">
                          Walang natukoy na salita mula sa speech recognition. Maaari mong ulitin
                          ang recording o i-edit ang teksto kung nais.
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleRetry}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 bg-white text-slate-700 font-semibold text-sm hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Ulitin (Retry)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-7 py-3 rounded-xl bg-brand-gradient text-white font-semibold text-sm shadow-md shadow-blue-600/25 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>{submitting ? 'Isinusumite...' : 'Isumite ang Sagot at Magpatuloy'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Current Session Answers Section — updates immediately on every submission */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Mic className="w-4 h-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-[16px] font-bold text-slate-900">
                    Mga Sagot sa Sesyong Ito
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-600 text-white text-[11px] font-bold">
                    {currentResponses.length} Tanong na Nasagutan
                  </span>
                </div>
                <p className="text-[11.5px] text-slate-500 mt-0.5">
                  {session?.started_at
                    ? `Petsa at Oras ng Sesyon: ${formatDateTime(session.started_at)} • Ipinapadala agad sa Admin ang bawat sagot`
                    : 'Ang bawat sagot na isusumite ay lalabas dito at maipapadala agad sa Admin.'}
                </p>
              </div>
            </div>

            {currentResponses.length > 0 && (
              <button
                type="button"
                onClick={() => void handleFinishSession()}
                disabled={finishingSession}
                className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 text-xs font-semibold hover:bg-blue-50 hover:text-blue-700 hover:border-blue-200 transition cursor-pointer"
              >
                {finishingSession ? 'Sine-save...' : 'Tapusin at I-save sa Kasaysayan'}
              </button>
            )}
          </div>

          {currentResponses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-7 px-4 text-center">
              <p className="text-[13px] font-semibold text-slate-700">
                Wala pang naisumiteng sagot sa kasalukuyang sesyon
              </p>
              <p className="text-[11.5px] text-slate-500 mt-1">
                Mag-record sa itaas at isumite ang iyong unang sagot — agad itong lalabas dito
                kasama ang bilang ng nasagot at kung anong mga tanong ang mga iyon.
              </p>
            </div>
          ) : (
            <>
              {/* Quick list of what questions were answered in this session */}
              <div className="rounded-2xl bg-blue-50/60 border border-blue-100 p-3.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-800 mb-2">
                  Mga Tanong na Nasagutan ({currentResponses.length}):
                </div>
                <div className="flex flex-wrap gap-2">
                  {[...currentResponses].reverse().map((resp, idx) => (
                    <span
                      key={resp.id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-blue-200 text-[11.5px] font-medium text-slate-800"
                    >
                      <strong className="text-blue-700">#{idx + 1}</strong>
                      <span className="truncate max-w-[260px]">{resp.question_title}</span>
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-3.5">
                {currentResponses.map((resp, idx) => (
                  <ResponseCard
                    key={resp.id}
                    resp={resp}
                    indexNumber={currentResponses.length - idx}
                  />
                ))}
              </div>
            </>
          )}
        </section>

        {/* Persisted Speaking History Section — accessible upon returning to Start Speaking */}
        <section className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                <History className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-display text-[16px] font-bold text-slate-900">
                  Kasaysayan ng Pagsasalita at Hatol ng Admin
                </h3>
                <p className="text-[11.5px] text-slate-500">
                  Nananatiling naka-save ang iyong mga nakaraang sesyon, petsa at oras, bilang ng
                  tanong, at kung tama o mali ang hatol ng Admin.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void refreshHistoryFromServer()}
              disabled={refreshingHistory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100 cursor-pointer"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${refreshingHistory ? 'animate-spin' : ''}`}
              />
              <span>I-refresh ang Feedback</span>
            </button>
          </div>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-500">
                Kabuuang Sesyon
              </div>
              <div className="font-display text-2xl font-extrabold text-slate-900 mt-1">
                {overallStats.totalSessions}
              </div>
            </div>
            <div className="rounded-2xl bg-blue-50/70 border border-blue-200/80 p-3.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-700">
                Tanong na Nasagot
              </div>
              <div className="font-display text-2xl font-extrabold text-blue-800 mt-1">
                {overallStats.totalAnswered}
              </div>
            </div>
            <div className="rounded-2xl bg-emerald-50/70 border border-emerald-200/80 p-3.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                Tamang Sagot (Correct)
              </div>
              <div className="font-display text-2xl font-extrabold text-emerald-700 mt-1">
                {overallStats.totalCorrect}
              </div>
            </div>
            <div className="rounded-2xl bg-rose-50/60 border border-rose-200/80 p-3.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-rose-700">
                Mali / Naghihintay
              </div>
              <div className="font-display text-lg font-extrabold text-slate-900 mt-1.5">
                <span className="text-rose-700">{overallStats.totalIncorrect} Mali</span>
                <span className="text-slate-400 mx-1.5">•</span>
                <span className="text-blue-700">{overallStats.totalPending} Nakabinbin</span>
              </div>
            </div>
          </div>

          {sessionsHistory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-8 px-4 text-center">
              <p className="text-[13px] font-semibold text-slate-700">
                Wala pang nakaraang sesyon sa kasaysayan
              </p>
              <p className="text-[11.5px] text-slate-500 mt-1">
                Kapag nakapagsumite ka na at bumalik sa pahinang ito, makikita rito ang bawat
                sesyon kasama ang petsa, oras, dami ng tanong, at tamang sagot.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {sessionsHistory.map((histSession) => {
                const isExpanded = Boolean(expandedSessionIds[histSession.id]);
                return (
                  <div
                    key={histSession.id}
                    className="rounded-2xl border border-slate-200 overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSessionExpanded(histSession.id)}
                      className="w-full px-4 py-3.5 bg-slate-50/80 hover:bg-blue-50/40 transition flex flex-wrap items-center justify-between gap-3 text-left cursor-pointer"
                    >
                      <div className="flex flex-wrap items-center gap-3">
                        <div className="inline-flex items-center gap-1.5 text-[13px] font-bold text-slate-900">
                          <CalendarClock className="w-4 h-4 text-blue-600 shrink-0" />
                          <span>{formatDateTime(histSession.started_at)}</span>
                        </div>
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                          {histSession.answered_count} Tanong na Nasagot
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold">
                          {histSession.correct_count} Tamang Sagot
                        </span>
                        {histSession.incorrect_count > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-bold">
                            {histSession.incorrect_count} Mali
                          </span>
                        )}
                        {histSession.pending_count > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                            {histSession.pending_count} Naghihintay
                          </span>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                        <span>{isExpanded ? 'Itago ang Detalye' : 'Tingnan ang Mga Sagot'}</span>
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </span>
                    </button>

                    {isExpanded && (
                      <div className="p-4 bg-white border-t border-slate-100 space-y-3">
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Mga Tanong sa Sesyong Ito:
                        </div>
                        <div className="flex flex-wrap gap-1.5 pb-1">
                          {[...histSession.responses].reverse().map((r, rIdx) => (
                            <span
                              key={r.id}
                              className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium"
                            >
                              #{rIdx + 1}: {r.question_title}
                            </span>
                          ))}
                        </div>
                        {histSession.responses.map((resp, idx) => (
                          <ResponseCard
                            key={resp.id}
                            resp={resp}
                            indexNumber={histSession.responses.length - idx}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
