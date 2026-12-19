'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { fetcher, BASE, api } from '@/lib/api';
import type { Project, Dataset, Experiment, Prompt } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { PageSpinner } from '@/components/ui/Spinner';
import { formatDate, formatScore, STATUS_STYLES, scoreColor } from '@/lib/utils';

function NewDatasetModal({ projectId, onClose, onCreated }: { projectId: string; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    const dataset = await api.datasets.create({ project_id: projectId, name: name.trim(), description: desc || undefined });
    if (file) {
      try {
        const result = await api.datasets.upload(dataset.id, file);
        setUploadStatus(`✓ ${result.created} cases imported`);
      } catch {
        setUploadStatus('Dataset created but upload failed — you can upload from the dataset page.');
      }
    }
    onCreated();
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input label="Dataset name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. API Security QA v1" autoFocus />
      <Textarea label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} placeholder="Optional" />

      {/* Upload */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Import test cases (optional)</label>
        <div
          className="rounded-lg border-2 border-dashed p-4 text-center cursor-pointer transition-colors"
          style={{ borderColor: file ? '#7c3aed' : 'var(--border)', background: file ? 'rgba(124,58,237,0.06)' : 'var(--bg-subtle)' }}
          onClick={() => fileRef.current?.click()}
        >
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.json"
            className="hidden"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          />
          {file ? (
            <div className="flex items-center justify-center gap-2">
              <svg className="h-4 w-4" style={{ color: '#8b5cf6' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm font-medium" style={{ color: '#a78bfa' }}>{file.name}</span>
              <button type="button" className="text-xs" style={{ color: 'var(--text-muted)' }} onClick={(ev) => { ev.stopPropagation(); setFile(null); }}>✕</button>
            </div>
          ) : (
            <div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Click to upload CSV or JSON</p>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Columns: case_id, input, expected_output, reference_context</p>
            </div>
          )}
        </div>
      </div>

      {uploadStatus && <p className="text-xs" style={{ color: uploadStatus.startsWith('✓') ? '#22c55e' : '#f97316' }}>{uploadStatus}</p>}

      <div className="flex gap-3">
        <Button type="submit" loading={loading}>{file ? 'Create & Import' : 'Create'}</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}

function NewPromptModal({ projectId, onClose, onCreated }: { projectId: string; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [system, setSystem] = useState('');
  const [template, setTemplate] = useState('{input}');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !template.trim()) return;
    setLoading(true);
    await api.prompts.create({
      project_id: projectId,
      name: name.trim(),
      system_message: system || undefined,
      user_message_template: template,
    });
    onCreated();
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input label="Prompt name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. QA Prompt v1" autoFocus />
      <Textarea label="System message" value={system} onChange={(e) => setSystem(e.target.value)} rows={2} placeholder="Optional system/instruction message" />
      <Textarea
        label="User message template *"
        value={template}
        onChange={(e) => setTemplate(e.target.value)}
        rows={4}
        placeholder="Use {input} as the placeholder for the test case input"
      />
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
        Available variables:{' '}
        {['{input}', '{reference_context}', '{expected_output}'].map((v) => (
          <code key={v} className="mx-0.5 px-1.5 py-0.5 rounded text-xs" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>{v}</code>
        ))}
      </p>
      <div className="flex gap-3">
        <Button type="submit" loading={loading}>Create</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}

export function ProjectDetailPage({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [showDatasetModal, setShowDatasetModal] = useState(false);
  const [showPromptModal, setShowPromptModal] = useState(false);

  const { data: project, isLoading: loadingProject } = useSWR<Project>(`${BASE}/api/v1/projects/${projectId}`, fetcher);
  const { data: datasets, mutate: mutateDatasets } = useSWR<Dataset[]>(`${BASE}/api/v1/datasets/?project_id=${projectId}`, fetcher);
  const { data: experiments } = useSWR<Experiment[]>(`${BASE}/api/v1/experiments/?project_id=${projectId}`, fetcher);
  const { data: prompts, mutate: mutatePrompts } = useSWR<Prompt[]>(`${BASE}/api/v1/prompts/?project_id=${projectId}`, fetcher);

  if (loadingProject) return <PageSpinner />;
  if (!project) return (
    <div className="p-8 text-center" style={{ color: 'var(--text-secondary)' }}>
      Project not found.{' '}
      <Link href="/projects" style={{ color: '#8b5cf6' }} className="hover:underline">Back to projects</Link>
    </div>
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/projects" className="text-sm hover:underline" style={{ color: 'var(--text-muted)' }}>Projects</Link>
            <span style={{ color: 'var(--border)' }}>/</span>
            <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>{project.name}</span>
          </div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{project.name}</h1>
          {project.description && (
            <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>{project.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2">
            {project.use_case_category && (
              <span className="text-xs px-2 py-0.5 rounded-full" style={{ background: 'rgba(139,92,246,0.15)', color: '#a78bfa' }}>
                {project.use_case_category}
              </span>
            )}
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Created {formatDate(project.created_at)}</span>
          </div>
        </div>
        <Link href={`/experiments/new?project_id=${projectId}`}>
          <Button>Run Experiment</Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Datasets */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Datasets</p>
            <Button size="sm" variant="secondary" onClick={() => setShowDatasetModal(true)}>+ Add</Button>
          </CardHeader>
          {datasets?.length === 0 ? (
            <CardBody className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
              No datasets yet. Add a dataset to get started.
            </CardBody>
          ) : (
            <div>
              {datasets?.map((d) => (
                <Link
                  key={d.id}
                  href={`/projects/${projectId}/datasets/${d.id}`}
                  className="flex items-center justify-between px-5 py-3 transition-colors border-b last:border-0"
                  style={{ borderColor: 'var(--border-subtle)' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                >
                  <div>
                    <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{d.name}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{d.test_case_count} test cases</p>
                  </div>
                  <svg className="h-4 w-4" style={{ color: 'var(--text-muted)' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Prompts */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Prompts</p>
            <Button size="sm" variant="secondary" onClick={() => setShowPromptModal(true)}>+ Add</Button>
          </CardHeader>
          {prompts?.length === 0 ? (
            <CardBody className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
              No prompts yet. Add a prompt template to run experiments.
            </CardBody>
          ) : (
            <div>
              {prompts?.map((p) => (
                <div key={p.id} className="px-5 py-3 border-b last:border-0" style={{ borderColor: 'var(--border-subtle)' }}>
                  <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{p.name}</p>
                  <p className="text-xs font-mono truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>{p.user_message_template}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>v{p.version}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Experiments */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Experiments</p>
          <Link href={`/experiments/new?project_id=${projectId}`}>
            <Button size="sm" variant="secondary">+ Run</Button>
          </Link>
        </CardHeader>
        {experiments?.length === 0 ? (
          <CardBody className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
            No experiments yet. Configure a dataset and prompt, then run an experiment.
          </CardBody>
        ) : (
          <div>
            {experiments?.map((e) => (
              <Link
                key={e.id}
                href={`/experiments/${e.id}`}
                className="flex items-center justify-between px-5 py-3.5 transition-colors border-b last:border-0"
                style={{ borderColor: 'var(--border-subtle)' }}
                onMouseEnter={(el) => (el.currentTarget.style.background = 'var(--bg-subtle)')}
                onMouseLeave={(el) => (el.currentTarget.style.background = '')}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--text-primary)' }}>{e.name}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {e.provider} / {e.model} · {formatDate(e.created_at)}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-4">
                  {e.aggregate_metrics && (
                    <span className={`text-sm font-semibold ${scoreColor(e.aggregate_metrics.average_score)}`}>
                      {formatScore(e.aggregate_metrics.average_score)}
                    </span>
                  )}
                  <Badge className={STATUS_STYLES[e.status]}>{e.status.replace('_', ' ')}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </Card>

      <Modal open={showDatasetModal} onClose={() => setShowDatasetModal(false)} title="New Dataset">
        <NewDatasetModal projectId={projectId} onClose={() => setShowDatasetModal(false)} onCreated={() => mutateDatasets()} />
      </Modal>
      <Modal open={showPromptModal} onClose={() => setShowPromptModal(false)} title="New Prompt" size="lg">
        <NewPromptModal projectId={projectId} onClose={() => setShowPromptModal(false)} onCreated={() => mutatePrompts()} />
      </Modal>
    </div>
  );
}
