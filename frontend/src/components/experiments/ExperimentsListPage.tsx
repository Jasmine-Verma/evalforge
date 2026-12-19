'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { fetcher, BASE } from '@/lib/api';
import type { Experiment } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { PageSpinner } from '@/components/ui/Spinner';
import { formatDate, formatScore, STATUS_STYLES, scoreColor, formatLatency } from '@/lib/utils';

export function ExperimentsListPage() {
  const { data: experiments, isLoading } = useSWR<Experiment[]>(`${BASE}/api/v1/experiments/`, fetcher, {
    refreshInterval: 5000,
  });

  if (isLoading) return <PageSpinner />;

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Experiments</h1>
          <p className="text-gray-500 mt-1 text-sm">{experiments?.length ?? 0} experiments</p>
        </div>
        <Link href="/experiments/new">
          <Button>+ New Experiment</Button>
        </Link>
      </div>

      {experiments?.length === 0 ? (
        <Card>
          <CardBody className="text-center py-16">
            <p className="text-gray-500 font-medium">No experiments yet</p>
            <p className="text-gray-400 text-sm mt-1">Configure a project, dataset, and prompt, then run your first experiment.</p>
            <Link href="/experiments/new" className="mt-4 inline-block">
              <Button>Run your first experiment</Button>
            </Link>
          </CardBody>
        </Card>
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase">
                  <th className="text-left px-5 py-3 font-medium">Name</th>
                  <th className="text-left px-5 py-3 font-medium">Provider / Model</th>
                  <th className="text-left px-5 py-3 font-medium">Cases</th>
                  <th className="text-left px-5 py-3 font-medium">Score</th>
                  <th className="text-left px-5 py-3 font-medium">Latency</th>
                  <th className="text-left px-5 py-3 font-medium">Status</th>
                  <th className="text-left px-5 py-3 font-medium">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {experiments?.map((exp) => (
                  <tr key={exp.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link href={`/experiments/${exp.id}`} className="font-medium text-gray-900 hover:text-blue-600">
                        {exp.name}
                      </Link>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500 font-mono text-xs">{exp.provider} / {exp.model}</td>
                    <td className="px-5 py-3.5 text-gray-600">{exp.aggregate_metrics?.total_cases ?? '—'}</td>
                    <td className="px-5 py-3.5">
                      <span className={`font-semibold ${scoreColor(exp.aggregate_metrics?.average_score)}`}>
                        {formatScore(exp.aggregate_metrics?.average_score)}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-gray-500">{formatLatency(exp.aggregate_metrics?.average_latency_ms)}</td>
                    <td className="px-5 py-3.5">
                      <Badge className={STATUS_STYLES[exp.status]}>{exp.status.replace('_', ' ')}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-gray-400 text-xs">{formatDate(exp.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
