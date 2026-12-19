'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { fetcher, BASE, api } from '@/lib/api';
import type { Project } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { PageSpinner } from '@/components/ui/Spinner';
import { formatDate } from '@/lib/utils';

export function ProjectsPage() {
  const { data: projects, isLoading, mutate } = useSWR<Project[]>(`${BASE}/api/v1/projects/`, fetcher);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete project "${name}"? This will delete all associated datasets and experiments.`)) return;
    await api.projects.delete(id);
    mutate();
  };

  if (isLoading) return <PageSpinner />;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Projects</h1>
          <p className="text-gray-500 mt-1 text-sm">{projects?.length ?? 0} projects</p>
        </div>
        <Link href="/projects/new">
          <Button>+ New Project</Button>
        </Link>
      </div>

      {projects?.length === 0 ? (
        <Card>
          <CardBody className="text-center py-16">
            <div className="h-12 w-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
              <svg className="h-6 w-6 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
            </div>
            <p className="text-gray-500 font-medium">No projects yet</p>
            <p className="text-gray-400 text-sm mt-1">Create a project to start evaluating your AI applications.</p>
            <Link href="/projects/new" className="mt-4 inline-block">
              <Button>Create your first project</Button>
            </Link>
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-3">
          {projects?.map((p) => (
            <Card key={p.id} className="hover:border-blue-200 transition-colors">
              <CardBody className="flex items-center justify-between">
                <Link href={`/projects/${p.id}`} className="flex-1 min-w-0">
                  <p className="font-semibold text-gray-900 hover:text-blue-600 transition-colors">{p.name}</p>
                  {p.description && <p className="text-sm text-gray-500 mt-0.5 truncate">{p.description}</p>}
                  <div className="flex items-center gap-3 mt-1.5">
                    {p.use_case_category && (
                      <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded">{p.use_case_category}</span>
                    )}
                    <span className="text-xs text-gray-400">Created {formatDate(p.created_at)}</span>
                  </div>
                </Link>
                <div className="flex items-center gap-2 ml-4 shrink-0">
                  <Link href={`/projects/${p.id}`}>
                    <Button variant="secondary" size="sm">Open</Button>
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-500 hover:text-red-700 hover:bg-red-50"
                    onClick={() => handleDelete(p.id, p.name)}
                  >
                    Delete
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
