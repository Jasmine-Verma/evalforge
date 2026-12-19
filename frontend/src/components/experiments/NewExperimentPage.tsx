'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { Project, Dataset, Prompt } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { PROVIDER_MODELS, EVALUATOR_TYPES } from '@/lib/utils';

interface EvaluatorConfigUI {
  type: string;
  config: string;
}

export function NewExperimentPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedProject = searchParams.get('project_id') ?? '';

  const [projects, setProjects] = useState<Project[]>([]);
  const [datasets, setDatasets] = useState<Dataset[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);

  const [projectId, setProjectId] = useState(preselectedProject);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [datasetId, setDatasetId] = useState('');
  const [promptId, setPromptId] = useState('');
  const [provider, setProvider] = useState('mock');
  const [model, setModel] = useState('mock-correct');
  const [temperature, setTemperature] = useState('0.7');
  const [maxTokens, setMaxTokens] = useState('1024');
  const [evaluators, setEvaluators] = useState<EvaluatorConfigUI[]>([
    { type: 'exact_match', config: '{}' },
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.projects.list().then(setProjects);
  }, []);

  useEffect(() => {
    if (!projectId) { setDatasets([]); setPrompts([]); return; }
    api.datasets.list(projectId).then(setDatasets);
    api.prompts.list(projectId).then(setPrompts);
  }, [projectId]);

  const addEvaluator = () =>
    setEvaluators((prev) => [...prev, { type: 'exact_match', config: '{}' }]);

  const removeEvaluator = (i: number) =>
    setEvaluators((prev) => prev.filter((_, idx) => idx !== i));

  const updateEvaluator = (i: number, field: keyof EvaluatorConfigUI, value: string) =>
    setEvaluators((prev) => prev.map((e, idx) => (idx === i ? { ...e, [field]: value } : e)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!projectId || !name || !datasetId || !promptId || !provider || !model) {
      setError('Please fill in all required fields.');
      return;
    }

    const parsedEvaluators = evaluators.map((ev) => {
      let config = {};
      try { config = JSON.parse(ev.config); } catch {
        setError(`Invalid JSON in evaluator config for "${ev.type}"`);
        throw new Error('invalid config');
      }
      return { type: ev.type, config };
    });

    setLoading(true);
    try {
      const experiment = await api.experiments.create({
        project_id: projectId,
        name: name.trim(),
        description: description || undefined,
        dataset_id: datasetId,
        prompt_id: promptId,
        provider,
        model,
        generation_params: {
          temperature: parseFloat(temperature),
          max_tokens: parseInt(maxTokens, 10),
        },
        evaluator_configs: parsedEvaluators,
      });
      router.push(`/experiments/${experiment.id}`);
    } catch (err) {
      if (String(err).includes('invalid config')) { /* already set */ }
      else setError(String(err));
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-2xl mx-auto">
      <div className="mb-6">
        <button onClick={() => router.back()} className="text-sm flex items-center gap-1 mb-4 transition-colors" style={{ color: 'var(--text-muted)' }}>
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>New Experiment</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Configure and run an evaluation against a dataset.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Basic info */}
        <Card>
          <CardHeader><p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>1. Basic info</p></CardHeader>
          <CardBody className="space-y-4">
            <Select
              label="Project *"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
              placeholder="Select a project"
            />
            <Input label="Experiment name *" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. GPT-4o vs exact-match baseline" />
            <Input label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional" />
          </CardBody>
        </Card>

        {/* Dataset & Prompt */}
        <Card>
          <CardHeader><p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>2. Dataset & Prompt</p></CardHeader>
          <CardBody className="space-y-4">
            {!projectId ? (
              <p className="text-sm italic" style={{ color: 'var(--text-muted)' }}>Select a project first.</p>
            ) : (
              <>
                <Select
                  label="Dataset *"
                  value={datasetId}
                  onChange={(e) => setDatasetId(e.target.value)}
                  options={datasets.map((d) => ({ value: d.id, label: `${d.name} (${d.test_case_count} cases)` }))}
                  placeholder={datasets.length === 0 ? 'No datasets — create one first' : 'Select a dataset'}
                />
                <Select
                  label="Prompt *"
                  value={promptId}
                  onChange={(e) => setPromptId(e.target.value)}
                  options={prompts.map((p) => ({ value: p.id, label: `${p.name} v${p.version}` }))}
                  placeholder={prompts.length === 0 ? 'No prompts — create one first' : 'Select a prompt'}
                />
              </>
            )}
          </CardBody>
        </Card>

        {/* Model */}
        <Card>
          <CardHeader><p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>3. Model & Provider</p></CardHeader>
          <CardBody className="space-y-4">
            <Select
              label="Provider *"
              value={provider}
              onChange={(e) => { setProvider(e.target.value); setModel(PROVIDER_MODELS[e.target.value]?.[0] ?? ''); }}
              options={Object.keys(PROVIDER_MODELS).map((p) => ({ value: p, label: p }))}
            />
            <Select
              label="Model *"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              options={(PROVIDER_MODELS[provider] ?? []).map((m) => ({ value: m, label: m }))}
            />
            {provider === 'mock' && (
              <div className="text-xs rounded-lg p-3" style={{ background: 'rgba(139,92,246,0.1)', color: '#a78bfa' }}>
                <strong>Mock provider</strong> — no API key needed. Choose <code>mock-correct</code> to simulate passing tests or <code>mock-failure</code> to test error handling.
              </div>
            )}
            {(provider === 'openai' || provider === 'anthropic') && (
              <div className="text-xs rounded-lg p-3" style={{ background: 'rgba(249,115,22,0.1)', color: '#fb923c' }}>
                Real provider — requires <code>{provider.toUpperCase()}_API_KEY</code> in backend <code>.env</code>. Phase 3 feature.
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <Input label="Temperature" type="number" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} />
              <Input label="Max tokens" type="number" min="1" max="8192" value={maxTokens} onChange={(e) => setMaxTokens(e.target.value)} />
            </div>
          </CardBody>
        </Card>

        {/* Evaluators */}
        <Card>
          <CardHeader className="flex items-center justify-between">
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>4. Evaluators</p>
            <Button type="button" size="sm" variant="secondary" onClick={addEvaluator}>+ Add</Button>
          </CardHeader>
          <CardBody className="space-y-4">
            {evaluators.map((ev, i) => (
              <div key={i} className="rounded-lg p-4 space-y-3 relative border" style={{ borderColor: 'var(--border)', background: 'var(--bg-subtle)' }}>
                {evaluators.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeEvaluator(i)}
                    className="absolute top-3 right-3 transition-colors"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                )}
                <Select
                  label="Evaluator type"
                  value={ev.type}
                  onChange={(e) => updateEvaluator(i, 'type', e.target.value)}
                  options={EVALUATOR_TYPES.map((t) => ({ value: t.value, label: `${t.label} — ${t.description}` }))}
                />
                <div>
                  <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Config (JSON)</label>
                  <textarea
                    value={ev.config}
                    onChange={(e) => updateEvaluator(i, 'config', e.target.value)}
                    rows={3}
                    className="w-full mt-1 px-3 py-2 text-xs rounded-lg font-mono focus:outline-none focus:ring-2 focus:ring-violet-500"
                    style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                    placeholder={
                      ev.type === 'contains' ? '{"keywords": ["answer"], "require_all": true}' :
                      ev.type === 'regex' ? '{"pattern": "\\\\d+"}' :
                      ev.type === 'json_schema' ? '{"schema": {"type": "object"}}' :
                      '{}'
                    }
                  />
                  <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                    {EVALUATOR_TYPES.find((t) => t.value === ev.type)?.description}
                  </p>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>

        {error && <div className="text-sm px-4 py-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{error}</div>}

        <div className="flex gap-3">
          <Button type="submit" loading={loading}>
            {loading ? 'Running…' : 'Run Experiment'}
          </Button>
          <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
