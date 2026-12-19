'use client';

import useSWR from 'swr';
import Link from 'next/link';
import { useState, useRef } from 'react';
import { fetcher, BASE, api } from '@/lib/api';
import type { Dataset, TestCase } from '@/types';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';
import { Input, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { PageSpinner } from '@/components/ui/Spinner';
import { formatDate } from '@/lib/utils';

function AddCaseModal({ datasetId, onClose, onCreated }: { datasetId: string; onClose: () => void; onCreated: () => void }) {
  const [caseId, setCaseId] = useState('');
  const [input, setInput] = useState('');
  const [expected, setExpected] = useState('');
  const [reference, setReference] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseId.trim() || !input.trim()) return;
    setLoading(true);
    await api.testCases.create(datasetId, {
      case_id: caseId.trim(),
      input: input.trim(),
      expected_output: expected || undefined,
      reference_context: reference || undefined,
    });
    onCreated();
    onClose();
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <Input label="Case ID *" value={caseId} onChange={(e) => setCaseId(e.target.value)} placeholder="e.g. tc_001" autoFocus />
      <Textarea label="Input *" value={input} onChange={(e) => setInput(e.target.value)} rows={3} placeholder="The question or prompt to send to the model" />
      <Textarea label="Expected output" value={expected} onChange={(e) => setExpected(e.target.value)} rows={2} placeholder="For exact-match evaluation (optional)" />
      <Textarea label="Reference context" value={reference} onChange={(e) => setReference(e.target.value)} rows={2} placeholder="Background context for groundedness evaluation (optional)" />
      <div className="flex gap-3">
        <Button type="submit" loading={loading}>Add Test Case</Button>
        <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  );
}

function CaseDetailModal({ tc }: { tc: TestCase }) {
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="text-xs font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Case ID</p>
        <code className="font-mono" style={{ color: 'var(--text-primary)' }}>{tc.case_id}</code>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Input</p>
        <div className="rounded-lg p-3 font-mono text-xs whitespace-pre-wrap" style={{ background: 'var(--bg-subtle)', color: 'var(--text-primary)' }}>{tc.input}</div>
      </div>
      {tc.expected_output && (
        <div>
          <p className="text-xs font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Expected output</p>
          <div className="rounded-lg p-3 font-mono text-xs whitespace-pre-wrap" style={{ background: 'rgba(34,197,94,0.08)', color: 'var(--text-primary)', border: '1px solid rgba(34,197,94,0.2)' }}>{tc.expected_output}</div>
        </div>
      )}
      {tc.reference_context && (
        <div>
          <p className="text-xs font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Reference context</p>
          <div className="rounded-lg p-3 font-mono text-xs whitespace-pre-wrap" style={{ background: 'rgba(139,92,246,0.08)', color: 'var(--text-primary)', border: '1px solid rgba(139,92,246,0.2)' }}>{tc.reference_context}</div>
        </div>
      )}
      {tc.tags && tc.tags.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase mb-1" style={{ color: 'var(--text-muted)' }}>Tags</p>
          <div className="flex flex-wrap gap-1">
            {tc.tags.map((t) => (
              <span key={t} className="text-xs px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>{t}</span>
            ))}
          </div>
        </div>
      )}
      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Updated {formatDate(tc.updated_at)}</p>
    </div>
  );
}

export function DatasetWorkspacePage({ projectId, datasetId }: { projectId: string; datasetId: string }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCase, setSelectedCase] = useState<TestCase | null>(null);
  const [uploadStatus, setUploadStatus] = useState('');
  const [search, setSearch] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const { data: dataset, isLoading } = useSWR<Dataset>(`${BASE}/api/v1/datasets/${datasetId}`, fetcher);
  const { data: cases, mutate } = useSWR<TestCase[]>(`${BASE}/api/v1/datasets/${datasetId}/cases`, fetcher);

  const handleDelete = async (tc: TestCase) => {
    if (!confirm(`Delete test case "${tc.case_id}"?`)) return;
    await api.testCases.delete(datasetId, tc.id);
    mutate();
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadStatus('Uploading…');
    try {
      const result = await api.datasets.upload(datasetId, file);
      setUploadStatus(`✓ ${result.created} cases imported`);
      mutate();
    } catch (err) {
      setUploadStatus(`Error: ${err}`);
    }
    e.target.value = '';
  };

  if (isLoading) return <PageSpinner />;
  if (!dataset) return <div className="p-8" style={{ color: 'var(--text-muted)' }}>Dataset not found.</div>;

  const filtered = (cases ?? []).filter(
    (tc) => search === '' || tc.case_id.toLowerCase().includes(search.toLowerCase()) || tc.input.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <div className="flex items-center gap-2 mb-1 text-sm" style={{ color: 'var(--text-muted)' }}>
        <Link href="/projects" className="hover:underline">Projects</Link>
        <span>/</span>
        <Link href={`/projects/${projectId}`} className="hover:underline">Project</Link>
        <span>/</span>
        <span style={{ color: 'var(--text-secondary)' }}>{dataset.name}</span>
      </div>

      <div className="flex items-start justify-between mb-6 mt-2">
        <div>
          <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>{dataset.name}</h1>
          {dataset.description && <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>{dataset.description}</p>}
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>{cases?.length ?? 0} test cases</p>
        </div>
        <div className="flex items-center gap-2">
          <input ref={fileRef} type="file" accept=".csv,.json" className="hidden" onChange={handleUpload} />
          <Button variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>Upload CSV/JSON</Button>
          <a href={api.datasets.exportUrl(datasetId)} download>
            <Button variant="secondary" size="sm">Export CSV</Button>
          </a>
          <Button size="sm" onClick={() => setShowAddModal(true)}>+ Add Case</Button>
        </div>
      </div>

      {uploadStatus && (
        <div
          className="mb-4 px-4 py-2.5 rounded-lg text-sm"
          style={uploadStatus.startsWith('✓')
            ? { background: 'rgba(34,197,94,0.1)', color: '#22c55e' }
            : { background: 'rgba(239,68,68,0.1)', color: '#ef4444' }}
        >
          {uploadStatus}
        </div>
      )}

      <Card>
        <CardHeader>
          <input
            type="text"
            placeholder="Search cases…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3 py-1.5 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
            style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
          />
        </CardHeader>

        {filtered.length === 0 ? (
          <CardBody className="text-center py-12 text-sm" style={{ color: 'var(--text-muted)' }}>
            {cases?.length === 0
              ? 'No test cases yet. Add cases manually or upload a CSV/JSON file.'
              : 'No cases match your search.'}
          </CardBody>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-xs uppercase tracking-wide" style={{ borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
                  <th className="text-left px-5 py-3 font-medium">Case ID</th>
                  <th className="text-left px-5 py-3 font-medium">Input</th>
                  <th className="text-left px-5 py-3 font-medium">Expected output</th>
                  <th className="px-5 py-3 w-24"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tc) => (
                  <tr
                    key={tc.id}
                    className="border-b last:border-0 transition-colors"
                    style={{ borderColor: 'var(--border-subtle)' }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--bg-subtle)')}
                    onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                  >
                    <td className="px-5 py-3 font-mono text-xs whitespace-nowrap" style={{ color: 'var(--text-secondary)' }}>{tc.case_id}</td>
                    <td className="px-5 py-3 max-w-xs">
                      <p className="truncate text-xs" style={{ color: 'var(--text-primary)' }}>{tc.input}</p>
                    </td>
                    <td className="px-5 py-3 max-w-xs">
                      {tc.expected_output
                        ? <p className="truncate text-xs" style={{ color: 'var(--text-secondary)' }}>{tc.expected_output}</p>
                        : <span className="text-xs italic" style={{ color: 'var(--text-muted)' }}>—</span>}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <button className="text-xs" style={{ color: '#8b5cf6' }} onClick={() => setSelectedCase(tc)}>View</button>
                        <button className="text-xs" style={{ color: '#ef4444' }} onClick={() => handleDelete(tc)}>Delete</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={showAddModal} onClose={() => setShowAddModal(false)} title="Add Test Case" size="lg">
        <AddCaseModal datasetId={datasetId} onClose={() => setShowAddModal(false)} onCreated={() => mutate()} />
      </Modal>
      <Modal open={!!selectedCase} onClose={() => setSelectedCase(null)} title={`Test Case: ${selectedCase?.case_id}`} size="lg">
        {selectedCase && <CaseDetailModal tc={selectedCase} />}
      </Modal>
    </div>
  );
}
