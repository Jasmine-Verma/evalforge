'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { fetcher, BASE, api } from '@/lib/api';
import type { Project } from '@/types';
import { Button } from '@/components/ui/Button';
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
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Projects</h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>{projects?.length ?? 0} projects</p>
        </div>
        <Link href="/projects/new">
          <Button>+ New Project</Button>
        </Link>
      </div>

      {projects?.length === 0 ? (
        <div className="rounded-xl border p-16 text-center" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}>
          <div className="h-12 w-12 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: 'rgba(139,92,246,0.15)' }}>
            <svg className="h-6 w-6" style={{ color: '#8b5cf6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
            </svg>
          </div>
          <p className="font-medium" style={{ color: 'var(--text-primary)' }}>No projects yet</p>
          <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Create a project to start evaluating your AI applications.</p>
          <Link href="/projects/new" className="mt-4 inline-block"><Button>Create your first project</Button></Link>
        </div>
      ) : (
        <div className="space-y-3">
          {projects?.map((p) => (
            <div
              key={p.id}
              className="rounded-xl border p-5 flex items-center justify-between transition-colors"
              style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'rgba(139,92,246,0.4)')}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--border)')}
            >
              <Link href={`/projects/${p.id}`} className="flex-1 min-w-0">
                <p className="font-semibold hover:text-violet-500 transition-colors" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                {p.description && <p className="text-sm mt-0.5 truncate" style={{ color: 'var(--text-secondary)' }}>{p.description}</p>}
                <div className="flex items-center gap-2 mt-2">
                  {p.use_case_category && (
                    <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}>{p.use_case_category}</span>
                  )}
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Created {formatDate(p.created_at)}</span>
                </div>
              </Link>
              <div className="flex items-center gap-2 ml-4 shrink-0">
                <Link href={`/projects/${p.id}`}><Button variant="secondary" size="sm">Open</Button></Link>
                <Button variant="ghost" size="sm" style={{ color: '#ef4444' }} onClick={() => handleDelete(p.id, p.name)}>Delete</Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
