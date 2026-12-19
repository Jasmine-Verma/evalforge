'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { fetcher, BASE } from '@/lib/api';
import type { Project, Experiment } from '@/types';
import { Badge } from '@/components/ui/Badge';
import { Card, CardBody } from '@/components/ui/Card';
import { PageSpinner } from '@/components/ui/Spinner';
import { formatDate, formatScore, STATUS_STYLES, scoreColor } from '@/lib/utils';

function StatTile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <Card>
      <CardBody>
        <p className="text-sm text-gray-500">{label}</p>
        <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
      </CardBody>
    </Card>
  );
}

export function OverviewDashboard() {
  const { data: projects, isLoading: loadingProjects } = useSWR<Project[]>(
    `${BASE}/api/v1/projects/`, fetcher
  );
  const { data: experiments, isLoading: loadingExps } = useSWR<Experiment[]>(
    `${BASE}/api/v1/experiments/`, fetcher
  );

  if (loadingProjects || loadingExps) return <PageSpinner />;

  const totalProjects = projects?.length ?? 0;
  const totalExps = experiments?.length ?? 0;
  const completed = experiments?.filter((e) => e.status === 'completed') ?? [];
  const avgScore = completed.length
    ? completed.reduce((sum, e) => sum + (e.aggregate_metrics?.average_score ?? 0), 0) / completed.length
    : null;
  const recent = experiments?.slice(0, 8) ?? [];

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Overview</h1>
        <p className="text-gray-500 mt-1">Your AI evaluation workspace</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatTile label="Projects" value={totalProjects} />
        <StatTile label="Experiments" value={totalExps} />
        <StatTile label="Completed" value={completed.length} />
        <StatTile
          label="Avg Quality Score"
          value={avgScore != null ? formatScore(avgScore) : '—'}
          sub="across completed experiments"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Recent Experiments</h2>
            <Link href="/experiments" className="text-sm text-blue-600 hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <Card>
              <CardBody className="text-center py-12">
                <p className="text-gray-400 text-sm">No experiments yet.</p>
                <Link href="/experiments/new" className="text-blue-600 text-sm mt-2 inline-block hover:underline">
                  Run your first experiment →
                </Link>
              </CardBody>
            </Card>
          ) : (
            <Card>
              <div className="divide-y divide-gray-100">
                {recent.map((exp) => (
                  <Link
                    key={exp.id}
                    href={`/experiments/${exp.id}`}
                    className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{exp.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{formatDate(exp.created_at)}</p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0 ml-4">
                      {exp.aggregate_metrics && (
                        <span className={`text-sm font-semibold ${scoreColor(exp.aggregate_metrics.average_score)}`}>
                          {formatScore(exp.aggregate_metrics.average_score)}
                        </span>
                      )}
                      <Badge className={STATUS_STYLES[exp.status]}>
                        {exp.status.replace('_', ' ')}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Projects</h2>
            <Link href="/projects" className="text-sm text-blue-600 hover:underline">View all</Link>
          </div>
          {totalProjects === 0 ? (
            <Card>
              <CardBody className="text-center py-12">
                <p className="text-gray-400 text-sm">No projects yet.</p>
                <Link href="/projects/new" className="text-blue-600 text-sm mt-2 inline-block hover:underline">
                  Create a project →
                </Link>
              </CardBody>
            </Card>
          ) : (
            <Card>
              <div className="divide-y divide-gray-100">
                {(projects ?? []).slice(0, 6).map((p) => (
                  <Link
                    key={p.id}
                    href={`/projects/${p.id}`}
                    className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{p.name}</p>
                      {p.use_case_category && (
                        <p className="text-xs text-gray-400 mt-0.5">{p.use_case_category}</p>
                      )}
                    </div>
                    <svg className="h-4 w-4 text-gray-300 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
