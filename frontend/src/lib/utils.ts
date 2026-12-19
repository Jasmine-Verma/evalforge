import type { ExperimentStatus, ResultStatus } from '@/types';

export function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function formatScore(score: number | null | undefined) {
  if (score == null) return '—';
  return `${Math.round(score * 100)}%`;
}

export function formatLatency(ms: number | null | undefined) {
  if (ms == null) return '—';
  return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(1)}s`;
}

export const STATUS_STYLES: Record<ExperimentStatus, string> = {
  pending: 'bg-gray-100 text-gray-600',
  running: 'bg-blue-100 text-blue-700',
  completed: 'bg-green-100 text-green-700',
  partially_completed: 'bg-yellow-100 text-yellow-700',
  failed: 'bg-red-100 text-red-700',
};

export const RESULT_STATUS_STYLES: Record<ResultStatus, string> = {
  success: 'bg-green-100 text-green-700',
  failed: 'bg-red-100 text-red-700',
  error: 'bg-orange-100 text-orange-700',
};

export const PROVIDER_MODELS: Record<string, string[]> = {
  ollama: ['llama3.2', 'llama3.1', 'mistral', 'gemma2', 'phi3', 'qwen2.5'],
  mock: [
    'mock-correct',
    'mock-incorrect',
    'mock-json',
    'mock-malformed-json',
    'mock-delayed',
    'mock-failure',
    'mock-echo',
  ],
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  anthropic: [
    'claude-sonnet-5-5',
    'claude-opus-5-5',
    'claude-haiku-5-5',
    'claude-3-5-sonnet-20241022',
    'claude-3-5-haiku-20241022',
  ],
};

export const EVALUATOR_TYPES = [
  { value: 'exact_match', label: 'Exact Match', description: 'Exact string comparison' },
  { value: 'contains', label: 'Contains', description: 'Check for required keywords' },
  { value: 'regex', label: 'Regex', description: 'Validate against a regex pattern' },
  { value: 'json_schema', label: 'JSON Schema', description: 'Validate JSON output structure' },
];

export function scoreColor(score: number | null | undefined): string {
  if (score == null) return 'text-gray-400';
  if (score >= 0.8) return 'text-green-600';
  if (score >= 0.5) return 'text-yellow-600';
  return 'text-red-600';
}
