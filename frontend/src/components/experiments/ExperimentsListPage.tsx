'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { fetcher, BASE } from '@/lib/api';
import type { Experiment } from '@/types';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { PageSpinner } from '@/components/ui/Spinner';
import { formatDate, formatScore, STATUS_STYLES, scoreColor, formatLatency } from '@/lib/utils';

const ACCENT_VIOLET = '#8b5cf6';

export function ExperimentsListPage() {
  const { data: experiments, isLoading } = useSWR<Experiment[]>(`${BASE}/api/v1/experiments/`, fetcher, {
    refreshInterval: 5000,
  });

  if (isLoading) return <PageSpinner />;

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Experiments</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{experiments?.length ?? 0} total</p>
        </div>
        <Link href="/experiments/new"><Button>+ New Experiment</Button></Link>
      </div>

      {experiments?.length === 0 ? (
        <div className="rounded-xl border p-16 text-center" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>No experiments yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Configure a project, dataset, and prompt, then run your first experiment.</p>
          <Link href="/experiments/new" className="mt-4 inline-block"><Button>Run your first experiment</Button></Link>
        </div>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-xs uppercase tracking-wide" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                <th className="text-left px-5 py-3 font-medium">Name</th>
                <th className="text-left px-5 py-3 font-medium">Model</th>
                <th className="text-left px-5 py-3 font-medium">Cases</th>
                <th className="text-left px-5 py-3 font-medium">Score</th>
                <th className="text-left px-5 py-3 font-medium">Latency</th>
                <th className="text-left px-5 py-3 font-medium">Status</th>
                <th className="text-left px-5 py-3 font-medium">Created</th>
              </tr>
            </thead>
            <tbody>
              {experiments?.map((exp) => (
                <tr
                  key={exp.id}
                  className="border-b last:border-0 transition-colors"
                  style={{ borderColor: 'var(--border-subtle)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                >
                  <td className="px-5 py-3.5">
                    <Link href={`/experiments/${exp.id}`} className="font-medium hover:text-violet-500 transition-colors" style={{ color: 'var(--text-primary)' }}>
                      {exp.name}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="font-mono text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>
                      {exp.model}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-sm" style={{ color: 'var(--text-secondary)' }}>{exp.aggregate_metrics?.total_cases ?? '—'}</td>
                  <td className="px-5 py-3.5">
                    {exp.aggregate_metrics ? (
                      <div className="flex items-center gap-2">
                        <div className="w-14 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.round(exp.aggregate_metrics.average_score * 100)}%`,
                              background: exp.aggregate_metrics.average_score >= 0.8 ? '#22c55e' : exp.aggregate_metrics.average_score >= 0.5 ? '#f97316' : '#ef4444',
                            }}
                          />
                        </div>
                        <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                          {formatScore(exp.aggregate_metrics.average_score)}
                        </span>
                      </div>
                    ) : <span style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td className="px-5 py-3.5 text-sm" style={{ color: 'var(--text-secondary)' }}>{formatLatency(exp.aggregate_metrics?.average_latency_ms)}</td>
                  <td className="px-5 py-3.5"><Badge className={STATUS_STYLES[exp.status]}>{exp.status.replace('_', ' ')}</Badge></td>
                  <td className="px-5 py-3.5 text-xs" style={{ color: 'var(--text-muted)' }}>{formatDate(exp.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
