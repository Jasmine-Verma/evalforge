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

function CaseDetailModal({ tc, onClose }: { tc: TestCase; onClose: () => void }) {
  return (
    <div className="space-y-4 text-sm">
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Case ID</p>
        <code className="text-gray-800 font-mono">{tc.case_id}</code>
      </div>
      <div>
        <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Input</p>
        <div className="bg-gray-50 rounded-md p-3 font-mono text-gray-800 whitespace-pre-wrap">{tc.input}</div>
      </div>
      {tc.expected_output && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Expected output</p>
          <div className="bg-green-50 rounded-md p-3 font-mono text-gray-800 whitespace-pre-wrap">{tc.expected_output}</div>
        </div>
      )}
      {tc.reference_context && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Reference context</p>
          <div className="bg-blue-50 rounded-md p-3 font-mono text-gray-800 whitespace-pre-wrap">{tc.reference_context}</div>
        </div>
      )}
      {tc.tags && tc.tags.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Tags</p>
          <div className="flex flex-wrap gap-1">
            {tc.tags.map((t) => (
              <span key={t} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded">{t}</span>
            ))}
          </div>
        </div>
      )}
      <p className="text-xs text-gray-400">Updated {formatDate(tc.updated_at)}</p>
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
  if (!dataset) return <div className="p-8 text-gray-400">Dataset not found.</div>;

  const filtered = (cases ?? []).filter(
    (tc) =>
      search === '' ||
      tc.case_id.toLowerCase().includes(search.toLowerCase()) ||
      tc.input.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 max-w-5xl mx-auto">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 mb-1 text-sm text-gray-400">
        <Link href="/projects" className="hover:text-gray-600">Projects</Link>
        <span>/</span>
        <Link href={`/projects/${projectId}`} className="hover:text-gray-600">Project</Link>
        <span>/</span>
        <span className="text-gray-700">{dataset.name}</span>
      </div>

      <div className="flex items-start justify-between mb-6 mt-2">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{dataset.name}</h1>
          {dataset.description && <p className="text-gray-500 mt-1 text-sm">{dataset.description}</p>}
          <p className="text-sm text-gray-400 mt-1">{cases?.length ?? 0} test cases</p>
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
        <div className={`mb-4 px-4 py-2.5 rounded-md text-sm ${uploadStatus.startsWith('✓') ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
          {uploadStatus}
        </div>
      )}

      <Card>
        <CardHeader className="flex items-center gap-3">
          <input
            type="text"
            placeholder="Search cases…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </CardHeader>

        {filtered.length === 0 ? (
          <CardBody className="text-center py-12 text-gray-400 text-sm">
            {cases?.length === 0
              ? 'No test cases yet. Add cases manually or upload a CSV/JSON file.'
              : 'No cases match your search.'}
          </CardBody>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-xs text-gray-500 uppercase">
                  <th className="text-left px-5 py-3 font-medium">Case ID</th>
                  <th className="text-left px-5 py-3 font-medium">Input</th>
                  <th className="text-left px-5 py-3 font-medium">Expected output</th>
                  <th className="text-left px-5 py-3 font-medium w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map((tc) => (
                  <tr key={tc.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-5 py-3 font-mono text-xs text-gray-600 whitespace-nowrap">{tc.case_id}</td>
                    <td className="px-5 py-3 text-gray-800 max-w-xs">
                      <p className="truncate">{tc.input}</p>
                    </td>
                    <td className="px-5 py-3 text-gray-500 max-w-xs">
                      <p className="truncate">{tc.expected_output ?? <span className="text-gray-300 italic">—</span>}</p>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          className="text-blue-500 hover:text-blue-700 text-xs"
                          onClick={() => setSelectedCase(tc)}
                        >
                          View
                        </button>
                        <button
                          className="text-red-400 hover:text-red-600 text-xs"
                          onClick={() => handleDelete(tc)}
                        >
                          Delete
                        </button>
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
        {selectedCase && <CaseDetailModal tc={selectedCase} onClose={() => setSelectedCase(null)} />}
      </Modal>
    </div>
  );
}
