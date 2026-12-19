import type {
  Project,
  Dataset,
  TestCase,
  Prompt,
  Experiment,
  ExperimentResult,
  ExperimentCreate,
} from '@/types';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:8000';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    ...init,
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`${res.status} ${res.statusText}: ${body}`);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

// Projects
export const api = {
  projects: {
    list: () => request<Project[]>('/api/v1/projects/'),
    get: (id: string) => request<Project>(`/api/v1/projects/${id}`),
    create: (data: { name: string; description?: string; use_case_category?: string }) =>
      request<Project>('/api/v1/projects/', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ name: string; description: string; use_case_category: string }>) =>
      request<Project>(`/api/v1/projects/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/api/v1/projects/${id}`, { method: 'DELETE' }),
  },

  datasets: {
    list: (projectId?: string) =>
      request<Dataset[]>(`/api/v1/datasets/${projectId ? `?project_id=${projectId}` : ''}`),
    get: (id: string) => request<Dataset>(`/api/v1/datasets/${id}`),
    create: (data: { project_id: string; name: string; description?: string }) =>
      request<Dataset>('/api/v1/datasets/', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ name: string; description: string }>) =>
      request<Dataset>(`/api/v1/datasets/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/api/v1/datasets/${id}`, { method: 'DELETE' }),
    upload: (id: string, file: File) => {
      const form = new FormData();
      form.append('file', file);
      return request<{ created: number }>(`/api/v1/datasets/${id}/upload`, {
        method: 'POST',
        body: form,
        headers: {},
      });
    },
    exportUrl: (id: string) => `${BASE}/api/v1/datasets/${id}/export`,
  },

  testCases: {
    list: (datasetId: string) => request<TestCase[]>(`/api/v1/datasets/${datasetId}/cases`),
    create: (datasetId: string, data: { case_id: string; input: string; expected_output?: string; reference_context?: string; tags?: string[] }) =>
      request<TestCase>(`/api/v1/datasets/${datasetId}/cases`, { method: 'POST', body: JSON.stringify(data) }),
    update: (datasetId: string, caseId: string, data: Partial<{ case_id: string; input: string; expected_output: string; reference_context: string }>) =>
      request<TestCase>(`/api/v1/datasets/${datasetId}/cases/${caseId}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (datasetId: string, caseId: string) =>
      request<void>(`/api/v1/datasets/${datasetId}/cases/${caseId}`, { method: 'DELETE' }),
  },

  prompts: {
    list: (projectId?: string) =>
      request<Prompt[]>(`/api/v1/prompts/${projectId ? `?project_id=${projectId}` : ''}`),
    get: (id: string) => request<Prompt>(`/api/v1/prompts/${id}`),
    create: (data: { project_id: string; name: string; system_message?: string; user_message_template: string; variables?: string[] }) =>
      request<Prompt>('/api/v1/prompts/', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<{ name: string; system_message: string; user_message_template: string }>) =>
      request<Prompt>(`/api/v1/prompts/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/api/v1/prompts/${id}`, { method: 'DELETE' }),
  },

  experiments: {
    list: (projectId?: string) =>
      request<Experiment[]>(`/api/v1/experiments/${projectId ? `?project_id=${projectId}` : ''}`),
    get: (id: string) => request<Experiment>(`/api/v1/experiments/${id}`),
    create: (data: ExperimentCreate) =>
      request<Experiment>('/api/v1/experiments/', { method: 'POST', body: JSON.stringify(data) }),
    results: (id: string) => request<ExperimentResult[]>(`/api/v1/experiments/${id}/results`),
  },
};

// SWR fetcher — passes the full URL through to fetch
export const fetcher = (url: string) =>
  fetch(url).then((r) => {
    if (!r.ok) throw new Error(`${r.status}`);
    return r.json();
  });

export { BASE };
