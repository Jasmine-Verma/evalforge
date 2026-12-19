'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Input, Textarea } from '@/components/ui/Input';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';

const CATEGORIES = ['QA', 'Customer Support', 'Code Generation', 'Summarisation', 'Classification', 'RAG', 'Other'];

export function NewProjectPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError('Project name is required'); return; }
    setLoading(true);
    try {
      const project = await api.projects.create({
        name: name.trim(),
        description: description.trim() || undefined,
        use_case_category: category || undefined,
      });
      router.push(`/projects/${project.id}`);
    } catch (err) {
      setError(String(err));
      setLoading(false);
    }
  };

  return (
    <div className="p-8 max-w-xl mx-auto">
      <div className="mb-6">
        <button onClick={() => router.back()} className="text-sm flex items-center gap-1 mb-4 transition-colors" style={{ color: 'var(--text-muted)' }}>
          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back
        </button>
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>New Project</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Projects organise your datasets, prompts, and experiments.</p>
      </div>

      <Card>
        <CardHeader>
          <p className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>Project details</p>
        </CardHeader>
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Customer Support Bot Eval"
              error={error && !name ? error : undefined}
            />
            <Textarea
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What is this project evaluating?"
              rows={3}
            />
            <div className="flex flex-col gap-1">
              <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Use case category</label>
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCategory(category === c ? '' : c)}
                    className="px-3 py-1.5 rounded-full text-xs font-medium border transition-all"
                    style={
                      category === c
                        ? { background: '#7c3aed', color: '#fff', borderColor: '#7c3aed' }
                        : { background: 'transparent', color: 'var(--text-secondary)', borderColor: 'var(--border)' }
                    }
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <div className="flex gap-3 pt-2">
              <Button type="submit" loading={loading}>Create Project</Button>
              <Button type="button" variant="secondary" onClick={() => router.back()}>Cancel</Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
