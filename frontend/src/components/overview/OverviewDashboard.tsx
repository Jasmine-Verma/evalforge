'use client';

import useSWR from 'swr';
import Link from 'next/link';
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend, ReferenceLine,
} from 'recharts';
import { fetcher, BASE } from '@/lib/api';
import type { Project, Experiment } from '@/types';
import { PageSpinner } from '@/components/ui/Spinner';
import { Badge } from '@/components/ui/Badge';
import { formatDate, formatScore, formatLatency, STATUS_STYLES, scoreColor } from '@/lib/utils';

const ACCENT = {
  violet: '#8b5cf6',
  cyan: '#06b6d4',
  orange: '#f97316',
  green: '#22c55e',
  pink: '#ec4899',
};

function StatTile({
  label,
  value,
  sub,
  color,
  icon,
}: {
  label: string;
  value: string | number;
  sub?: string;
  color: string;
  icon: React.ReactNode;
}) {
  return (
    <div
      className="rounded-xl p-5 border flex flex-col gap-3"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{label}</span>
        <span
          className="h-8 w-8 rounded-lg flex items-center justify-center"
          style={{ background: `${color}18`, color }}
        >
          {icon}
        </span>
      </div>
      <div>
        <p className="text-3xl font-bold" style={{ color: 'var(--text-primary)' }}>{value}</p>
        {sub && <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{sub}</p>}
      </div>
    </div>
  );
}

function SectionHeader({ title, action }: { title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>{title}</h2>
      {action}
    </div>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="rounded-xl px-4 py-3 text-sm shadow-xl border"
      style={{ background: 'var(--bg-card)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}
    >
      <p className="font-medium mb-2 truncate max-w-[180px]" style={{ color: 'var(--text-secondary)' }}>{label}</p>
      {payload.map((entry: any) => (
        <div key={entry.name} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: entry.color }} />
          <span style={{ color: 'var(--text-secondary)' }}>{entry.name}:</span>
          <span className="font-semibold">{typeof entry.value === 'number' && entry.name === 'Score' ? `${Math.round(entry.value * 100)}%` : entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export function OverviewDashboard() {
  const { data: projects, isLoading: loadingProjects } = useSWR<Project[]>(`${BASE}/api/v1/projects/`, fetcher);
  const { data: experiments, isLoading: loadingExps } = useSWR<Experiment[]>(`${BASE}/api/v1/experiments/`, fetcher, {
    refreshInterval: 10000,
  });

  if (loadingProjects || loadingExps) return <PageSpinner />;

  const totalProjects = projects?.length ?? 0;
  const totalExps = experiments?.length ?? 0;
  const completed = experiments?.filter((e) => e.status === 'completed') ?? [];
  const running = experiments?.filter((e) => e.status === 'running' || e.status === 'pending') ?? [];
  const avgScore = completed.length
    ? completed.reduce((s, e) => s + (e.aggregate_metrics?.average_score ?? 0), 0) / completed.length
    : null;

  // Chart data: last 15 completed experiments reversed (oldest first) for trend line
  const trendData = [...completed]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
    .slice(-15)
    .map((e) => ({
      name: e.name.length > 18 ? e.name.slice(0, 16) + '…' : e.name,
      Score: e.aggregate_metrics?.average_score ?? 0,
      Latency: e.aggregate_metrics ? Math.round(e.aggregate_metrics.average_latency_ms) : 0,
    }));

  // Bar chart: pass/fail per experiment
  const passFailData = completed.slice(-8).map((e) => ({
    name: e.name.length > 14 ? e.name.slice(0, 12) + '…' : e.name,
    Passed: e.aggregate_metrics?.passed_count ?? 0,
    Failed: e.aggregate_metrics?.failed_count ?? 0,
    Errors: e.aggregate_metrics?.error_count ?? 0,
  }));

  const recent = [...(experiments ?? [])].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 6);

  const hasChartData = trendData.length >= 2;

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Dashboard</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
          Your AI evaluation platform — {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatTile
          label="Projects"
          value={totalProjects}
          sub="active workspaces"
          color={ACCENT.violet}
          icon={
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          }
        />
        <StatTile
          label="Experiments"
          value={totalExps}
          sub={`${completed.length} completed`}
          color={ACCENT.cyan}
          icon={
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
            </svg>
          }
        />
        <StatTile
          label="Avg Quality Score"
          value={avgScore != null ? formatScore(avgScore) : '—'}
          sub="across completed runs"
          color={avgScore != null && avgScore >= 0.7 ? ACCENT.green : ACCENT.orange}
          icon={
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          }
        />
        <StatTile
          label="Active Runs"
          value={running.length}
          sub={running.length > 0 ? 'running now' : 'all idle'}
          color={running.length > 0 ? ACCENT.orange : ACCENT.green}
          icon={
            <svg className={`h-4 w-4 ${running.length > 0 ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          }
        />
      </div>

      {/* Charts */}
      {hasChartData ? (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 mb-8">
          {/* Score trend */}
          <div
            className="lg:col-span-3 rounded-xl border p-5"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <SectionHeader title="Score Trend" />
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trendData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={{ fontSize: 11, fill: 'var(--text-muted)' }} domain={[0, 1]} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <ReferenceLine y={0.8} stroke={ACCENT.green} strokeDasharray="4 4" opacity={0.4} />
                <Line
                  type="monotone"
                  dataKey="Score"
                  stroke={ACCENT.violet}
                  strokeWidth={2.5}
                  dot={{ fill: ACCENT.violet, r: 3, strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: ACCENT.violet }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Pass/fail bars */}
          <div
            className="lg:col-span-2 rounded-xl border p-5"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <SectionHeader title="Pass / Fail Distribution" />
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={passFailData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-muted)' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="Passed" fill={ACCENT.green} radius={[3, 3, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Failed" fill={ACCENT.orange} radius={[3, 3, 0, 0]} maxBarSize={28} />
                <Bar dataKey="Errors" fill="#ef4444" radius={[3, 3, 0, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : (
        <div
          className="rounded-xl border mb-8 p-8 text-center"
          style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
        >
          <div className="h-12 w-12 rounded-full mx-auto mb-3 flex items-center justify-center" style={{ background: `${ACCENT.violet}18` }}>
            <svg className="h-6 w-6" style={{ color: ACCENT.violet }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
          </div>
          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>No chart data yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>
            Run at least 2 experiments to see score trends and pass/fail charts.
          </p>
          <Link
            href="/experiments/new"
            className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            style={{ background: ACCENT.violet, color: '#fff' }}
          >
            Run an experiment
          </Link>
        </div>
      )}

      {/* Recent experiments table */}
      <div>
        <SectionHeader
          title="Recent Experiments"
          action={
            <Link href="/experiments" className="text-sm transition-colors" style={{ color: ACCENT.violet }}>
              View all →
            </Link>
          }
        />
        {recent.length === 0 ? (
          <div
            className="rounded-xl border p-10 text-center"
            style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
          >
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>No experiments yet.</p>
            <Link href="/experiments/new" className="text-sm mt-2 inline-block" style={{ color: ACCENT.violet }}>
              Run your first experiment →
            </Link>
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
                {recent.map((exp, i) => (
                  <tr
                    key={exp.id}
                    className="border-b last:border-0 transition-colors"
                    style={{ borderColor: 'var(--border-subtle)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                  >
                    <td className="px-5 py-3.5">
                      <Link href={`/experiments/${exp.id}`} className="font-medium hover:underline" style={{ color: 'var(--text-primary)' }}>
                        {exp.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>
                        {exp.model}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {exp.aggregate_metrics?.total_cases ?? '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      {exp.aggregate_metrics ? (
                        <div className="flex items-center gap-2">
                          <div className="w-16 h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--border)' }}>
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${Math.round(exp.aggregate_metrics.average_score * 100)}%`,
                                background: exp.aggregate_metrics.average_score >= 0.8 ? ACCENT.green : exp.aggregate_metrics.average_score >= 0.5 ? ACCENT.orange : '#ef4444',
                              }}
                            />
                          </div>
                          <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {formatScore(exp.aggregate_metrics.average_score)}
                          </span>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)' }}>—</span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {formatLatency(exp.aggregate_metrics?.average_latency_ms)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge className={STATUS_STYLES[exp.status]}>{exp.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                      {formatDate(exp.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
