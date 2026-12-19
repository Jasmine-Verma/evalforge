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
}

function ProviderCard({
  name,
  status,
  docsUrl,
  keyName,
  onSave,
}: {
  name: string;
  status: ProviderStatus;
  docsUrl: string;
  keyName: string;
  onSave: (key: string) => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    if (!value.trim()) return;
    setLoading(true);
    await onSave(value.trim());
    setLoading(false);
    setSaved(true);
    setEditing(false);
    setValue('');
    setTimeout(() => setSaved(false), 3000);
  };

  const isConfigured = status.configured || saved;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="h-8 w-8 rounded-lg flex items-center justify-center text-sm font-bold"
              style={{ background: isConfigured ? 'rgba(34,197,94,0.15)' : 'var(--bg-subtle)', color: isConfigured ? '#22c55e' : 'var(--text-muted)' }}
            >
              {name === 'anthropic' ? 'A' : name === 'openai' ? 'O' : 'M'}
            </div>
            <div>
              <p className="font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>{name}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{status.models.length} models available</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={isConfigured
                ? { background: 'rgba(34,197,94,0.15)', color: '#22c55e' }
                : { background: 'rgba(249,115,22,0.15)', color: '#f97316' }}
            >
              {isConfigured ? '✓ configured' : 'not configured'}
            </span>
            {name !== 'mock' && (
              <Button size="sm" variant="secondary" onClick={() => setEditing(!editing)}>
                {isConfigured ? 'Update key' : 'Add key'}
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardBody className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {status.models.map((m) => (
            <span key={m} className="text-xs font-mono px-2 py-0.5 rounded" style={{ background: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}>{m}</span>
          ))}
        </div>

        {editing && (
          <div className="mt-3 space-y-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
            <label className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
              {keyName}
            </label>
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
              Key is written to <code className="px-1 rounded" style={{ background: 'var(--bg-subtle)' }}>backend/.env</code> and never exposed to the browser.
              Restart the backend after saving.{' '}
              <a href={docsUrl} target="_blank" rel="noopener noreferrer" style={{ color: ACCENT }}>Get API key →</a>
            </p>
          </div>
        )}

        {saved && (
          <p className="text-xs" style={{ color: '#22c55e' }}>✓ Key saved. Restart the backend server to apply.</p>
        )}
      </CardBody>
    </Card>
  );
}

export function SettingsPage() {
  const { data: providers, mutate } = useSWR(`${BASE}/api/v1/settings/providers`, fetcher);

  const saveKey = async (provider: 'anthropic' | 'openai', key: string) => {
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
        <p className="text-sm mt-1" style={{ color: 'var(--text-secondary)' }}>Configure AI provider API keys to run experiments against real models.</p>
      </div>

      <div className="mb-6 rounded-xl border p-4" style={{ background: 'rgba(139,92,246,0.08)', borderColor: 'rgba(139,92,246,0.3)' }}>
        <p className="text-sm font-medium" style={{ color: '#a78bfa' }}>Getting an API key</p>
        <ul className="mt-2 space-y-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          <li>• <strong style={{ color: 'var(--text-primary)' }}>Anthropic</strong> — go to <a href="https://console.anthropic.com" target="_blank" rel="noopener noreferrer" style={{ color: ACCENT }}>console.anthropic.com</a> → API Keys → Create key. Add $5 credits to start.</li>
          <li>• <strong style={{ color: 'var(--text-primary)' }}>OpenAI</strong> — go to <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" style={{ color: ACCENT }}>platform.openai.com/api-keys</a> → Create new secret key. Add $5 credits.</li>
          <li>• <strong style={{ color: 'var(--text-primary)' }}>Mock</strong> — always available, no key needed. Good for testing your eval pipeline.</li>
        </ul>
      </div>

      <div className="space-y-4">
        {providers ? (
          <>
            <ProviderCard
              name="mock"
              status={providers.mock}
              docsUrl=""
              keyName=""
              onSave={async () => {}}
            />
            <ProviderCard
              name="anthropic"
              status={providers.anthropic}
              docsUrl="https://console.anthropic.com"
              keyName="ANTHROPIC_API_KEY"
              onSave={(key) => saveKey('anthropic', key)}
            />
            <ProviderCard
              name="openai"
              status={providers.openai}
              docsUrl="https://platform.openai.com/api-keys"
              keyName="OPENAI_API_KEY"
              onSave={(key) => saveKey('openai', key)}
            />
          </>
        ) : (
          <div className="space-y-4">
            {['mock', 'anthropic', 'openai'].map((p) => (
              <div key={p} className="rounded-xl border h-24 animate-pulse" style={{ background: 'var(--bg-card)', borderColor: 'var(--border)' }} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
