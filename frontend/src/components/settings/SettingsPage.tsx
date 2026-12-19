'use client';

import useSWR from 'swr';
import { useState } from 'react';
import { fetcher, BASE } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Card, CardBody, CardHeader } from '@/components/ui/Card';

const ACCENT = '#8b5cf6';

interface ProviderStatus {
  available: boolean;
  configured: boolean;
  models: string[];
  note?: string;
}

const PROVIDER_META: Record<string, { label: string; free: boolean; keyless: boolean; docsUrl: string; keyName: string; color: string; setupNote?: string }> = {
  ollama: {
    label: 'Ollama (Local)',
    free: true,
    keyless: true,
    docsUrl: 'https://ollama.com',
    keyName: '',
    color: '#06b6d4',
    setupNote: 'Runs models on your Mac. No internet, no key, no cost.',
  },
  mock: {
    label: 'Mock Provider',
    free: true,
    keyless: true,
    docsUrl: '',
    keyName: '',
    color: '#8b5cf6',
  },
  anthropic: {
    label: 'Anthropic (Claude)',
    free: false,
    keyless: false,
    docsUrl: 'https://console.anthropic.com',
    keyName: 'ANTHROPIC_API_KEY',
    color: '#f97316',
  },
  openai: {
    label: 'OpenAI (GPT)',
    free: false,
    keyless: false,
    docsUrl: 'https://platform.openai.com/api-keys',
    keyName: 'OPENAI_API_KEY',
    color: '#22c55e',
  },
};

function ProviderCard({ name, status, onSave }: { name: string; status: ProviderStatus; onSave: (key: string) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const meta = PROVIDER_META[name];
  if (!meta) return null;

  const isConfigured = status.configured || saved;

  const handleSave = async () => {
    if (!value.trim()) return;
    setLoading(true);
    await onSave(value.trim());
    setLoading(false);
    setSaved(true);
    setEditing(false);
    setValue('');
    setTimeout(() => setSaved(false), 4000);
  };

  return (
    <Card style={isConfigured ? { borderColor: `${meta.color}40` } : {}}>
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
              style={{ background: `${meta.color}18`, color: meta.color }}>
              {name === 'ollama' ? '🦙' : name === 'mock' ? '🎭' : name === 'anthropic' ? 'A' : 'O'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{meta.label}</p>
                {meta.free && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(34,197,94,0.15)', color: '#22c55e' }}>FREE</span>
                )}
                {meta.keyless && (
                  <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ background: 'rgba(6,182,212,0.15)', color: '#06b6d4' }}>NO KEY</span>
                )}
              </div>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                {meta.setupNote || `${status.models.length} models`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="text-xs px-2 py-1 rounded-full font-medium"
              style={isConfigured
                ? { background: 'rgba(34,197,94,0.15)', color: '#22c55e' }
                : { background: 'rgba(249,115,22,0.15)', color: '#f97316' }}>
              {isConfigured ? '● ready' : '○ not ready'}
            </span>
            {!meta.keyless && (
              <Button size="sm" variant="secondary" onClick={() => setEditing(!editing)}>
                {isConfigured ? 'Update key' : 'Add key'}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardBody className="space-y-3">
        {/* Models */}
        <div className="flex flex-wrap gap-1.5">
          {status.models.slice(0, 6).map((m) => (
            <span key={m} className="text-xs font-mono px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>{m}</span>
          ))}
          {status.models.length > 6 && (
            <span className="text-xs px-2 py-0.5 rounded" style={{ color: 'var(--text-muted)' }}>+{status.models.length - 6} more</span>
          )}
        </div>

        {/* Ollama setup instructions */}
        {name === 'ollama' && !status.configured && (
          <div className="rounded-lg p-3 text-xs space-y-1" style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', color: 'var(--text-secondary)' }}>
            <p className="font-semibold" style={{ color: '#06b6d4' }}>Quick setup (2 minutes, free):</p>
            <p>1. Ollama is installing via Homebrew right now — wait for it</p>
            <p>2. Run: <code className="px-1 rounded" style={{ background: 'var(--bg-subtle)' }}>ollama serve</code> in a terminal</p>
            <p>3. Pull a model: <code className="px-1 rounded" style={{ background: 'var(--bg-subtle)' }}>ollama pull llama3.2</code> (~2GB)</p>
            <p>4. Reload this page</p>
          </div>
        )}

        {name === 'ollama' && status.configured && (
          <div className="rounded-lg p-3 text-xs" style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)', color: '#06b6d4' }}>
            ✓ Ollama is running. Models shown above are available to use in experiments.
          </div>
        )}

        {/* API key form */}
        {editing && (
          <div className="mt-2 space-y-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>{meta.keyName}</label>
            <div className="flex gap-2">
              <input
                type="password"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="sk-..."
                className="flex-1 px-3 py-2 text-sm rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
                style={{ background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-primary)' }}
                onKeyDown={(e) => e.key === 'Enter' && handleSave()}
              />
              <Button size="sm" onClick={handleSave} loading={loading}>Save</Button>
              <Button size="sm" variant="secondary" onClick={() => { setEditing(false); setValue(''); }}>Cancel</Button>
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Saved to <code className="px-1 rounded" style={{ background: 'var(--bg-subtle)' }}>backend/.env</code> — restart backend after saving.{' '}
              <a href={meta.docsUrl} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT }}>Get API key →</a>
            </p>
          </div>
        )}

        {saved && <p className="text-xs" style={{ color: '#22c55e' }}>✓ Key saved. Restart the backend server to apply.</p>}
      </CardBody>
    </Card>
  );
}

export function SettingsPage() {
  const { data: providers, mutate } = useSWR(`${BASE}/api/v1/settings/providers`, fetcher, { refreshInterval: 5000 });

  const saveKey = async (provider: string, key: string) => {
    await fetch(`${BASE}/api/v1/settings/keys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [`${provider}_api_key`]: key }),
    });
    mutate();
  };

  return (
    <div className="p-8 max-w-3xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Settings</h1>
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Configure AI providers. Start with Ollama — it's free and runs locally.</p>
      </div>

      <div className="space-y-4">
        {providers ? (
          ['ollama', 'mock', 'anthropic', 'openai'].map((name) =>
            providers[name] ? (
              <ProviderCard
                key={name}
                name={name}
                status={providers[name]}
                onSave={(key) => saveKey(name, key)}
              />
            ) : null
          )
        ) : (
          ['ollama', 'mock', 'anthropic', 'openai'].map((p) => (
            <div key={p} className="rounded-xl border h-28 animate-pulse" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }} />
          ))
        )}
      </div>
    </div>
  );
}
