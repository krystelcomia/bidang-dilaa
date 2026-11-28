import { useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { DashboardLayout } from '../../components/Layout';
import { apiFetch, formatDateTime, formatDuration, getCorrectnessMeta, getResponseStatusMeta } from '../../lib/api';

interface HistoryData {
  summary: {
    total_submissions: number;
    total_duration_seconds: number;
    total_words: number;
    average_score: number | null;
  };
  categoryBreakdown: Array<{
    category_name: string;
    count: number;
    avg_score: number | null;
  }>;
  timeline: Array<{
    id: number;
    submitted_at: string;
    duration_seconds: number;
    status: string;
    question_title: string;
    category_name: string;
    score: number | null;
    is_correct?: number | null;
    rating_label: string | null;
    evaluation_status: string;
  }>;
  logs: Array<{
    id: number;
    action: string;
    entity_type: string;
    created_at: string;
  }>;
}

export function ActivityHistoryPage() {
  const [data, setData] = useState<HistoryData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<HistoryData>('/api/student/history')
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout
      pageTitle="Activity History"
      pageSubtitle="Talaan ng iyong mga aktibidad sa pagsasalita at pag-unlad"
    >
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Timeline */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
            <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
              <History className="w-5 h-5 text-blue-600" />
              <span>Kasaysayan ng mga Naisumiteng Gawain</span>
            </h2>
            <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-600">
              <span>Gawain: <strong className="text-slate-900">{loading ? '—' : data?.summary.total_submissions ?? 0}</strong></span>
              <span className="text-slate-300">•</span>
              <span>Oras: <strong className="text-slate-900">{loading ? '—' : formatDuration(data?.summary.total_duration_seconds ?? 0)}</strong></span>
              <span className="text-slate-300">•</span>
              <span>Marka: <strong className="text-blue-700">{loading ? '—' : data?.summary.average_score !== null && data?.summary.average_score !== undefined ? `${Number(data.summary.average_score).toFixed(1)}/100` : 'Wala pa'}</strong></span>
            </div>
          </div>

          {!data || data.timeline.length === 0 ? (
            <p className="text-sm text-slate-500 py-8 text-center">
              Wala pang naitalang gawain sa ngayon.
            </p>
          ) : (
            <div className="space-y-4">
              {data.timeline.map((item) => {
                const meta = getResponseStatusMeta(item.status);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{item.question_title}</div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.category_name} • {formatDateTime(item.submitted_at)} •{' '}
                        {formatDuration(item.duration_seconds)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {(item.is_correct === 1 || item.is_correct === 0) && (
                        <span
                          className={`px-2.5 py-1 rounded-full border text-xs font-bold ${
                            getCorrectnessMeta(item.is_correct).classes
                          }`}
                        >
                          {getCorrectnessMeta(item.is_correct).label}
                        </span>
                      )}
                      {item.score !== null && (
                        <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-bold">
                          {item.score}/100
                        </span>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-full border text-xs font-semibold ${meta.classes}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Category Breakdown & Account Logs */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6">
            <h3 className="font-display text-base font-bold text-slate-900 mb-3">
              Mga Kategoryang Nasagutan
            </h3>
            {!data || data.categoryBreakdown.length === 0 ? (
              <p className="text-xs text-slate-500">Wala pang datos.</p>
            ) : (
              <div className="space-y-3">
                {data.categoryBreakdown.map((cat) => (
                  <div
                    key={cat.category_name}
                    className="flex items-center justify-between text-sm border-b border-slate-100 pb-2 last:border-0"
                  >
                    <span className="font-medium text-slate-700">{cat.category_name}</span>
                    <div className="text-xs font-semibold text-blue-700">
                      {cat.count} sagot
                      {cat.avg_score !== null ? ` • Avg ${Number(cat.avg_score).toFixed(0)}%` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 p-6">
            <h3 className="font-display text-base font-bold text-slate-900 mb-3">
              Tala ng Aktibidad (Account Log)
            </h3>
            {!data || data.logs.length === 0 ? (
              <p className="text-xs text-slate-500">Wala pang log.</p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {data.logs.map((log) => (
                  <div key={log.id} className="text-xs flex items-center justify-between py-1.5 border-b border-slate-100 last:border-0">
                    <span className="font-medium text-slate-700">{log.action.replace(/_/g, ' ')}</span>
                    <span className="text-slate-400">{formatDateTime(log.created_at)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
