'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import type { Project, Dataset, Prompt } from '@/types';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { PROVIDER_MODELS } from '@/lib/utils';

// Evaluator presets — human-friendly options instead of raw JSON
const EVALUATOR_PRESETS = [
  {
    id: 'contains_keywords',
    label: 'Contains keywords',
    description: 'Pass if the answer includes specific words or phrases you define',
    type: 'contains',
    configTemplate: { keywords: [], require_all: true, case_sensitive: false },
    fields: [{ key: 'keywords', label: 'Keywords (comma-separated)', type: 'tags' }],
  },
  {
    id: 'exact_match',
    label: 'Exact match',
    description: 'Pass only if the answer exactly matches the expected output',
    type: 'exact_match',
    configTemplate: { case_sensitive: false },
    fields: [],
  },
  {
    id: 'json_valid',
    label: 'Valid JSON output',
    description: 'Pass if the model returns valid, parseable JSON',
    type: 'json_schema',
    configTemplate: { schema: { type: 'object' } },
    fields: [],
  },
  {
    id: 'regex_pattern',
    label: 'Matches a pattern',
    description: 'Pass if the output matches a custom regex pattern',
    type: 'regex',
    configTemplate: { pattern: '' },
    fields: [{ key: 'pattern', label: 'Pattern (e.g. \\d+ for numbers)', type: 'text' }],
  },
];

function autoName(projectName: string) {
  const now = new Date();
  const stamp = now.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  return `${projectName} — ${stamp}`;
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
  const [datasetId, setDatasetId] = useState('');
  const [promptId, setPromptId] = useState('');
  const [provider, setProvider] = useState('mock');
  const [model, setModel] = useState('mock-correct');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [temperature, setTemperature] = useState('0.3');
  const [maxTokens, setMaxTokens] = useState('1024');

  // Evaluator state — simple preset-based
  const [presetId, setPresetId] = useState('contains_keywords');
  const [keywords, setKeywords] = useState('');
  const [regexPattern, setRegexPattern] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.projects.list().then((ps) => {
      setProjects(ps);
      if (preselectedProject) {
        const project = ps.find((p) => p.id === preselectedProject);
        if (project) setName(autoName(project.name));
      }
    });
  }, [preselectedProject]);

  useEffect(() => {
    if (!projectId) { setDatasets([]); setPrompts([]); return; }
    const project = projects.find((p) => p.id === projectId);
    if (project && !name) setName(autoName(project.name));
    api.datasets.list(projectId).then((ds) => { setDatasets(ds); if (ds.length === 1) setDatasetId(ds[0].id); });
    api.prompts.list(projectId).then((ps) => { setPrompts(ps); if (ps.length === 1) setPromptId(ps[0].id); });
  }, [projectId, projects]);

  const selectedPreset = EVALUATOR_PRESETS.find((p) => p.id === presetId)!;

  const buildEvaluatorConfig = () => {
    if (presetId === 'contains_keywords') {
      const kws = keywords.split(',').map((k) => k.trim()).filter(Boolean);
      return [{ type: 'contains', config: { keywords: kws, require_all: true, case_sensitive: false } }];
    }
    if (presetId === 'exact_match') {
      return [{ type: 'exact_match', config: { case_sensitive: false } }];
    }
    if (presetId === 'json_valid') {
      return [{ type: 'json_schema', config: { schema: { type: 'object' } } }];
    }
    if (presetId === 'regex_pattern') {
      return [{ type: 'regex', config: { pattern: regexPattern } }];
    }
    return [];
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!projectId || !datasetId || !promptId) {
      setError('Please select a project, dataset, and prompt.');
      return;
    }
    if (presetId === 'regex_pattern' && !regexPattern.trim()) {
      setError('Enter a regex pattern.');
      return;
    }
    setLoading(true);
    try {
      const experiment = await api.experiments.create({
        project_id: projectId,
        name: name.trim() || autoName(projects.find((p) => p.id === projectId)?.name ?? 'Experiment'),
        dataset_id: datasetId,
        prompt_id: promptId,
        provider,
        model,
        generation_params: { temperature: parseFloat(temperature), max_tokens: parseInt(maxTokens, 10) },
        evaluator_configs: buildEvaluatorConfig(),
      });
      router.push(`/experiments/${experiment.id}`);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-xl mx-auto">
      <div className="mb-6">
        <button onClick={() => router.back()} className="text-sm flex items-center gap-1 mb-4" style={{ color: 'var(--text-muted)' }}>
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Run Experiment</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Evaluate your AI against a dataset.</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Project + name */}
        <Card>
          <CardBody className="space-y-4">
            <Select
              label="Project"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              options={projects.map((p) => ({ value: p.id, label: p.name }))}
              placeholder="Select a project"
            />
            <Input
              label="Experiment name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Auto-generated if left blank"
            />
          </CardBody>
        </Card>

        {/* Dataset & Prompt */}
        <Card>
          <CardBody className="space-y-4">
            {!projectId ? (
              <p className="text-sm italic" style={{ color: 'var(--text-muted)' }}>Select a project first.</p>
            ) : (
              <>
                <Select
                  label="Dataset"
                  value={datasetId}
                  onChange={(e) => setDatasetId(e.target.value)}
                  options={datasets.map((d) => ({ value: d.id, label: `${d.name} (${d.test_case_count} cases)` }))}
                  placeholder={datasets.length === 0 ? 'No datasets — create one first' : 'Select a dataset'}
                />
                <Select
                  label="Prompt"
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
          <CardBody className="space-y-4">
            <Select
              label="Provider"
              value={provider}
              onChange={(e) => { setProvider(e.target.value); setModel(PROVIDER_MODELS[e.target.value]?.[0] ?? ''); }}
              options={Object.keys(PROVIDER_MODELS).map((p) => ({ value: p, label: p === 'mock' ? 'Mock (testing)' : p === 'ollama' ? 'Ollama (free, local)' : p }))}
            />
            <Select
              label="Model"
              value={model}
              onChange={(e) => setModel(e.target.value)}
              options={(PROVIDER_MODELS[provider] ?? []).map((m) => ({ value: m, label: m }))}
            />
            {provider === 'mock' && (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                Mock runs instantly with no AI. Use <strong>mock-correct</strong> to test your pipeline, then switch to a real model.
              </p>
            )}
            {provider === 'ollama' && (
              <p className="text-xs" style={{ color: '#06b6d4' }}>
                Free local AI. Make sure Ollama is running: <code className="px-1 rounded" style={{ background: 'var(--bg-subtle)' }}>ollama serve</code>
              </p>
            )}

            {/* Advanced toggle */}
            <button
              type="button"
              className="text-xs flex items-center gap-1 transition-colors"
              style={{ color: 'var(--text-muted)' }}
              onClick={() => setShowAdvanced(!showAdvanced)}
            >
              <svg className={`h-3 w-3 transition-transform ${showAdvanced ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              Advanced settings
            </button>
            {showAdvanced && (
              <div className="grid grid-cols-2 gap-4">
                <Input label="Temperature (0–1)" type="number" min="0" max="2" step="0.1" value={temperature} onChange={(e) => setTemperature(e.target.value)} />
                <Input label="Max tokens" type="number" min="1" max="8192" value={maxTokens} onChange={(e) => setMaxTokens(e.target.value)} />
              </div>
            )}
          </CardBody>
        </Card>

        {/* Evaluator — simplified */}
        <Card>
          <CardHeader>
            <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>How to score responses</p>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="grid grid-cols-1 gap-2">
              {EVALUATOR_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPresetId(preset.id)}
                  className="text-left p-3 rounded-lg border transition-all"
                  style={presetId === preset.id
                    ? { borderColor: '#7c3aed', background: 'rgba(124,58,237,0.1)' }
                    : { borderColor: 'var(--border)', background: 'var(--bg-subtle)' }}
                >
                  <p className="text-sm font-medium" style={{ color: presetId === preset.id ? '#a78bfa' : 'var(--text-primary)' }}>{preset.label}</p>
                  <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{preset.description}</p>
                </button>
              ))}
            </div>

            {/* Keyword input for contains */}
            {presetId === 'contains_keywords' && (
              <div>
                <Input
                  label="Keywords to check for (comma-separated)"
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="e.g. BOLA, shadow API, rate limit"
                />
                <p className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
                  Response passes if it contains ALL of these words/phrases.
                </p>
              </div>
            )}

            {presetId === 'regex_pattern' && (
              <Input
                label="Regex pattern"
                value={regexPattern}
                onChange={(e) => setRegexPattern(e.target.value)}
                placeholder="e.g. \d{3}-\d{4} for phone numbers"
              />
            )}

            {presetId === 'exact_match' && (
              <p className="text-xs p-3 rounded-lg" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>
                Each test case must have an <strong>Expected output</strong> set. The model's response must match it exactly (case-insensitive).
              </p>
            )}

            {presetId === 'json_valid' && (
              <p className="text-xs p-3 rounded-lg" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>
                Passes if the model returns valid, parseable JSON. Good for structured extraction tasks.
              </p>
            )}
          </CardBody>
        </Card>

        {error && (
          <div className="text-sm px-4 py-3 rounded-lg" style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}>{error}</div>
        )}

        <div className="flex gap-3">
          <Button type="submit" loading={loading} className="flex-1">
            {loading ? 'Starting…' : 'Run Experiment'}
          </Button>
          <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
        </div>
      </form>
    </div>
  );
}
