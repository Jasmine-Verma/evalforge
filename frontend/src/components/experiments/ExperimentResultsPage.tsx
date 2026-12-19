'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { useState } from 'react';
import { fetcher, BASE } from '@/lib/api';
import type { Experiment, ExperimentResult, EvaluatorResult } from '@/types';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { PageSpinner } from '@/components/ui/Spinner';
import { formatDate, formatScore, formatLatency, STATUS_STYLES, RESULT_STATUS_STYLES, scoreColor } from '@/lib/utils';

function ScoreBar({ score }: { score: number | null | undefined }) {
  if (score == null) return <span className="text-sm" style={{ color: 'var(--text-muted)' }}>—</span>;
  const pct = Math.round(score * 100);
  const barColor = score >= 0.8 ? '#22c55e' : score >= 0.5 ? '#f97316' : '#ef4444';
  return (
    <div className="flex items-center gap-2">
      <div className="w-20 h-2 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: barColor }} />
      </div>
      <span className={`text-sm font-semibold ${scoreColor(score)}`}>{pct}%</span>
    </div>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-lg px-4 py-3" style={{ background: 'var(--bg-subtle)' }}>
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{label}</p>
      <p className="text-xl font-bold mt-0.5" style={{ color: 'var(--text-primary)' }}>{value}</p>
      {sub && <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
    </div>
  );
}

function ResultDetailModal({ result }: { result: ExperimentResult }) {
  return (
    <div className="space-y-5 text-sm">
      <div className="flex items-center gap-2">
        <Badge className={RESULT_STATUS_STYLES[result.status]}>{result.status}</Badge>
        {result.overall_score != null && (
          <span className={`font-semibold ${scoreColor(result.overall_score)}`}>
            Score: {formatScore(result.overall_score)}
          </span>
        )}
        <span className="ml-auto text-xs" style={{ color: 'var(--text-muted)' }}>{formatLatency(result.latency_ms)}</span>
      </div>

      <div className="grid grid-cols-2 gap-4 text-xs" style={{ color: 'var(--text-secondary)' }}>
        <div>Input tokens: <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{result.input_tokens ?? '—'}</span></div>
        <div>Output tokens: <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{result.output_tokens ?? '—'}</span></div>
      </div>

      <div>
        <p className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--text-muted)' }}>Input</p>
        <div className="rounded-lg p-3 font-mono text-xs whitespace-pre-wrap max-h-40 overflow-y-auto" style={{ background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}>{result.input}</div>
      </div>

      {result.expected_output && (
        <div>
          <p className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--text-muted)' }}>Expected output</p>
          <div className="rounded-lg p-3 font-mono text-xs whitespace-pre-wrap max-h-40 overflow-y-auto" style={{ background: 'rgba(34,197,94,0.08)', color: 'var(--text-primary)', border: '1px solid rgba(34,197,94,0.2)' }}>{result.expected_output}</div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--text-muted)' }}>Actual output</p>
        {result.actual_output ? (
          <div className="rounded-lg p-3 font-mono text-xs whitespace-pre-wrap max-h-40 overflow-y-auto" style={{ background: 'rgba(139,92,246,0.08)', color: 'var(--text-primary)', border: '1px solid rgba(139,92,246,0.2)' }}>{result.actual_output}</div>
        ) : (
          <p className="italic" style={{ color: 'var(--text-muted)' }}>No output — provider error</p>
        )}
      </div>

      {result.error_message && (
        <div>
          <p className="text-xs font-semibold uppercase mb-2 text-red-500">Error</p>
          <div className="rounded-lg p-3 font-mono text-xs" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{result.error_message}</div>
        </div>
      )}

      {result.evaluator_results && result.evaluator_results.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase mb-2" style={{ color: 'var(--text-muted)' }}>Evaluator results</p>
          <div className="space-y-2">
            {result.evaluator_results.map((ev: EvaluatorResult, i: number) => (
              <div key={i} className="rounded-lg p-3 border" style={{ borderColor: 'var(--border)', background: 'var(--bg-subtle)' }}>
                <div className="flex items-center justify-between mb-1">
                  <span className="font-medium" style={{ color: 'var(--text-primary)' }}>{ev.evaluator_type}</span>
                  <div className="flex items-center gap-2">
                    <span className={`font-semibold ${scoreColor(ev.score)}`}>{formatScore(ev.score)}</span>
                    <Badge className={ev.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}>
                      {ev.passed ? 'pass' : 'fail'}
                    </Badge>
                  </div>
                </div>
                {ev.reasoning && <p className="text-xs mt-1" style={{ color: 'var(--text-secondary)' }}>{ev.reasoning}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function ExperimentResultsPage({ experimentId }: { experimentId: string }) {
  const [selectedResult, setSelectedResult] = useState<ExperimentResult | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const isActive = (status: string) => status === 'pending' || status === 'running';

  const { data: experiment, isLoading } = useSWR<Experiment>(
    `${BASE}/api/v1/experiments/${experimentId}`,
    fetcher,
    { refreshInterval: (data) => (data && isActive(data.status) ? 2000 : 0) }
  );

  const { data: results } = useSWR<ExperimentResult[]>(
    experiment && !isActive(experiment.status) ? `${BASE}/api/v1/experiments/${experimentId}/results` : null,
    fetcher
  );

  if (isLoading) return <PageSpinner />;
  if (!experiment) return <div className="p-8" style={{ color: 'var(--text-muted)' }}>Experiment not found.</div>;

  const m = experiment.aggregate_metrics;
  const filteredResults = (results ?? []).filter((r) => statusFilter === 'all' || r.status === statusFilter);

  return (
    <div className="p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-1 text-sm" style={{ color: 'var(--text-muted)' }}>
          <Link href="/experiments" className="hover:underline">Experiments</Link>
          <span>/</span>
          <span style={{ color: 'var(--text-secondary)' }}>{experiment.name}</span>
        </div>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{experiment.name}</h1>
            <p className="text-sm mt-1 font-mono" style={{ color: 'var(--text-muted)' }}>{experiment.provider} / {experiment.model}</p>
          </div>
          <div className="text-right">
            <Badge className={`${STATUS_STYLES[experiment.status]} text-sm px-3 py-1`}>
              {isActive(experiment.status) && (
                <svg className="animate-spin h-3 w-3 mr-1.5 inline" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
              )}
              {experiment.status.replace('_', ' ')}
            </Badge>
            {experiment.status === 'completed' && m && (
              <p className="text-xs mt-1" style={{ color: m.average_score > 0 ? '#22c55e' : '#f97316' }}>
                {m.average_score > 0 ? `${Math.round(m.average_score * 100)}% quality score` : 'pipeline OK · evaluator needs review'}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Running state */}
      {isActive(experiment.status) && (
        <div className="mb-6 rounded-xl border p-4 flex items-center gap-3" style={{ background: 'rgba(139,92,246,0.08)', borderColor: 'rgba(139,92,246,0.3)' }}>
          <svg className="animate-spin h-5 w-5" style={{ color: '#8b5cf6' }} fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <p className="text-sm" style={{ color: '#a78bfa' }}>Experiment is running — this page will update automatically.</p>
        </div>
      )}

      {/* Smart diagnostics — shown when completed but score is 0 or very low */}
      {experiment.status === 'completed' && m && m.average_score === 0 && (
        <div className="mb-6 rounded-xl border p-4 space-y-2" style={{ background: 'rgba(249,115,22,0.08)', borderColor: 'rgba(249,115,22,0.3)' }}>
          <div className="flex items-center gap-2">
            <svg className="h-4 w-4 shrink-0" style={{ color: '#f97316' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            <p className="text-sm font-semibold" style={{ color: '#f97316' }}>Pipeline ran fine — but the evaluator found no matches</p>
          </div>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            All {m.total_cases} cases ran successfully (the backend is working). The 0% score means the evaluator's criteria weren't met. Common reasons:
          </p>
          <ul className="text-sm space-y-1 ml-4" style={{ color: 'var(--text-secondary)' }}>
            {experiment.evaluator_configs?.some((e) => e.type === 'contains') && (
              <li>• <strong style={{ color: 'var(--text-primary)' }}>Contains evaluator:</strong> No keywords were configured, or the model's output didn't include them. Run again with specific keywords.</li>
            )}
            {experiment.evaluator_configs?.some((e) => e.type === 'exact_match') && (
              <li>• <strong style={{ color: 'var(--text-primary)' }}>Exact match evaluator:</strong> The model's output must match the expected output word-for-word. The mock provider doesn't produce real answers.</li>
            )}
            {experiment.provider === 'mock' && (
              <li>• <strong style={{ color: 'var(--text-primary)' }}>Mock provider:</strong> Mock doesn't generate real AI answers — it just simulates the pipeline. Switch to Ollama or another real model to get actual responses.</li>
            )}
          </ul>
        </div>
      )}

      {/* Metrics */}
      {m && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mb-6">
          <MetricCard label="Total cases" value={m.total_cases} />
          <MetricCard label="Passed" value={m.passed_count} sub={`${Math.round(m.passed_count / m.total_cases * 100)}% pass rate`} />
          <MetricCard label="Failed" value={m.failed_count} />
          <MetricCard label="Errors" value={m.error_count} />
          <MetricCard label="Avg score" value={formatScore(m.average_score)} />
          <MetricCard label="Avg latency" value={formatLatency(m.average_latency_ms)} />
          <MetricCard label="Total tokens" value={m.total_tokens.toLocaleString()} />
        </div>
      )}

      {/* Config summary */}
      <Card className="mb-6">
        <CardHeader><p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Configuration</p></CardHeader>
        <CardBody>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            {[
              { label: 'Provider', value: experiment.provider },
              { label: 'Model', value: experiment.model },
              { label: 'Started', value: experiment.started_at ? formatDate(experiment.started_at) : '—' },
            ].map(({ label, value }) => (
              <div key={label}>
                <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>{label}</p>
                <p className="font-mono font-medium" style={{ color: 'var(--text-primary)' }}>{value}</p>
              </div>
            ))}
            <div>
              <p className="text-xs mb-1" style={{ color: 'var(--text-muted)' }}>Evaluators</p>
              <div className="flex flex-wrap gap-1">
                {experiment.evaluator_configs?.map((ec, i) => (
                  <span key={i} className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>{ec.type}</span>
                )) ?? <span style={{ color: 'var(--text-muted)' }}>none</span>}
              </div>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Results table */}
      {results && results.length > 0 && (
        <Card>
          <CardHeader className="flex items-center justify-between">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Results ({results.length} cases)</p>
            <div className="flex gap-2">
              {(['all', 'success', 'failed', 'error'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className="text-xs px-3 py-1.5 rounded-full font-medium transition-all"
                  style={statusFilter === s
                    ? { background: '#7c3aed', color: '#fff' }
                    : { background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                >
                  {s} {s === 'all' ? `(${results.length})` : `(${results.filter((r) => r.status === s).length})`}
                </button>
              ))}
            </div>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wide" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                  <th className="text-left px-5 py-3 font-medium">Case</th>
                  <th className="text-left px-5 py-3 font-medium">Input</th>
                  <th className="text-left px-5 py-3 font-medium">Output</th>
                  <th className="text-left px-5 py-3 font-medium">Score</th>
                  <th className="text-left px-5 py-3 font-medium">Latency</th>
                  <th className="text-left px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {filteredResults.map((r) => {
                  const caseId = (r.case_snapshot as any)?.case_id ?? r.test_case_id?.slice(0, 8) ?? '—';
                  return (
                    <tr
                      key={r.id}
                      className="border-b last:border-0 transition-colors"
                      style={{ borderColor: 'var(--border-subtle)' }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                      onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                    >
                      <td className="px-5 py-3.5 font-mono text-xs whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{caseId}</td>
                      <td className="px-5 py-3.5 max-w-[200px]">
                        <p className="truncate text-xs" style={{ color: 'var(--text-primary)' }}>{r.input}</p>
                      </td>
                      <td className="px-5 py-3.5 max-w-[200px]">
                        {r.actual_output
                          ? <p className="truncate text-xs" style={{ color: 'var(--text-secondary)' }}>{r.actual_output}</p>
                          : <span className="text-xs italic text-red-400">{r.error_message}</span>}
                      </td>
                      <td className="px-5 py-3.5">
                        <ScoreBar score={r.overall_score} />
                      </td>
                      <td className="px-5 py-3.5 text-xs" style={{ color: 'var(--text-muted)' }}>{formatLatency(r.latency_ms)}</td>
                      <td className="px-5 py-3.5">
                        <Badge className={RESULT_STATUS_STYLES[r.status]}>{r.status}</Badge>
                      </td>
                      <td className="px-5 py-3.5">
                        <button className="text-xs" style={{ color: '#8b5cf6' }} onClick={() => setSelectedResult(r)}>
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={!!selectedResult}
        onClose={() => setSelectedResult(null)}
        title={`Result: ${selectedResult ? ((selectedResult.case_snapshot as any)?.case_id ?? 'case') : ''}`}
        size="xl"
      >
        {selectedResult && <ResultDetailModal result={selectedResult} />}
      </Modal>
    </div>
  );
}
