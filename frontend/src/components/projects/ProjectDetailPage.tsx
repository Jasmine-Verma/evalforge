'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { useState } from 'react';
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
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    await api.datasets.create({ project_id: projectId, name: name.trim(), description: desc || undefined });
    onCreated();
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input label="Dataset name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. QA Pairs v1" autoFocus />
      <Textarea label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} rows={2} placeholder="Optional" />
      <div className="flex gap-3">
        <Button type="submit" loading={loading}>Create</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}

function NewPromptModal({ projectId, onClose, onCreated }: { projectId: string; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [system, setSystem] = useState('');
  const [template, setTemplate] = useState('{{input}}');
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
      <p className="text-xs text-gray-400">Use <code className="bg-gray-100 px-1 rounded">{'{input}'}</code> to insert the test case input into the prompt.</p>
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
    <div className="p-8 text-center text-gray-400">Project not found. <Link href="/projects" className="text-blue-600 hover:underline">Back to projects</Link></div>
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link href="/projects" className="text-sm text-gray-400 hover:text-gray-600">Projects</Link>
            <span className="text-gray-300">/</span>
            <span className="text-sm text-gray-700">{project.name}</span>
          </div>
          <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
          {project.description && <p className="text-gray-500 mt-1">{project.description}</p>}
          <div className="flex items-center gap-2 mt-2">
            {project.use_case_category && (
              <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">{project.use_case_category}</span>
            )}
            <span className="text-xs text-gray-400">Created {formatDate(project.created_at)}</span>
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
            <p className="font-semibold text-gray-800">Datasets</p>
            <Button size="sm" variant="secondary" onClick={() => setShowDatasetModal(true)}>+ Add</Button>
          </CardHeader>
          {datasets?.length === 0 ? (
            <CardBody className="text-center py-8 text-gray-400 text-sm">
              No datasets yet. Add a dataset to get started.
            </CardBody>
          ) : (
            <div className="divide-y divide-gray-100">
              {datasets?.map((d) => (
                <Link key={d.id} href={`/projects/${projectId}/datasets/${d.id}`} className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors">
                  <div>
                    <p className="text-sm font-medium text-gray-900">{d.name}</p>
                    <p className="text-xs text-gray-400">{d.test_case_count} test cases</p>
                  </div>
                  <svg className="h-4 w-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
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
            <p className="font-semibold text-gray-800">Prompts</p>
            <Button size="sm" variant="secondary" onClick={() => setShowPromptModal(true)}>+ Add</Button>
          </CardHeader>
          {prompts?.length === 0 ? (
            <CardBody className="text-center py-8 text-gray-400 text-sm">
              No prompts yet. Add a prompt template to run experiments.
            </CardBody>
          ) : (
            <div className="divide-y divide-gray-100">
              {prompts?.map((p) => (
                <div key={p.id} className="px-5 py-3">
                  <p className="text-sm font-medium text-gray-900">{p.name}</p>
                  <p className="text-xs text-gray-400 font-mono truncate mt-0.5">{p.user_message_template}</p>
                  <p className="text-xs text-gray-400 mt-0.5">v{p.version}</p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Experiments */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <p className="font-semibold text-gray-800">Experiments</p>
          <Link href={`/experiments/new?project_id=${projectId}`}>
            <Button size="sm" variant="secondary">+ Run</Button>
          </Link>
        </CardHeader>
        {experiments?.length === 0 ? (
          <CardBody className="text-center py-8 text-gray-400 text-sm">
            No experiments yet. Configure a dataset and prompt, then run an experiment.
          </CardBody>
        ) : (
          <div className="divide-y divide-gray-100">
            {experiments?.map((e) => (
              <Link key={e.id} href={`/experiments/${e.id}`} className="flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{e.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{e.provider} / {e.model} · {formatDate(e.created_at)}</p>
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
