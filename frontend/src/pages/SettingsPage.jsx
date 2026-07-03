import { useState, useEffect } from 'react';
import { Cpu, Server, Palette } from 'lucide-react';
import toast from 'react-hot-toast';
import AppShell from '../components/layout/AppShell';
import API from '../api/client';
import { useAuthStore } from '../store/authStore';

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [ollamaHealth, setOllamaHealth] = useState(null);
  const [defaultModel, setDefaultModel] = useState(localStorage.getItem('defaultModel') || 'llama3.2');

  useEffect(() => {
    API.get('/health').then(({ data }) => setOllamaHealth(data.ollama)).catch(() => {});
  }, []);

  const handleSaveModel = () => {
    localStorage.setItem('defaultModel', defaultModel);
    toast.success('Default model saved');
  };

  return (
    <AppShell title="Settings">
      <div style={{ maxWidth: 640 }}>
        <div className="page-header">
          <h1>Settings</h1>
          <p>Configure your AI Report Generator preferences</p>
        </div>

        {/* Account */}
        <div className="card mb-4">
          <h3 style={{ marginBottom: 16 }}>Account</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#8b5cf6)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', fontWeight: 700, color: 'white' }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <div style={{ fontWeight: 600 }}>{user?.name}</div>
              <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{user?.email}</div>
            </div>
          </div>
        </div>

        {/* SLM Model */}
        <div className="card mb-4">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Cpu size={18} color="var(--color-primary)" />
            <h3>Default AI Model</h3>
          </div>
          <p style={{ marginBottom: 16, fontSize: '0.875rem' }}>Choose which local SLM Ollama uses by default for report generation</p>
          <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
            {['llama3.2', 'mistral'].map((m) => (
              <button key={m}
                className={`btn btn-sm ${defaultModel === m ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setDefaultModel(m)}>
                {m === 'llama3.2' ? 'LLaMA 3.2' : 'Mistral 7B'}
              </button>
            ))}
          </div>
          <button className="btn btn-primary btn-sm" onClick={handleSaveModel}>Save Preference</button>
        </div>

        {/* Ollama Connection */}
        <div className="card mb-4">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 16 }}>
            <Server size={18} color="var(--color-success)" />
            <h3>Ollama Connection</h3>
          </div>
          {ollamaHealth === null ? (
            <div className="flex gap-2"><div className="spinner" /> <span className="text-muted">Checking...</span></div>
          ) : ollamaHealth.healthy ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--color-success)', marginBottom: 12 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-success)', display: 'block' }} />
                Connected to Ollama
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                Available models: {ollamaHealth.models?.join(', ') || 'none pulled'}
              </div>
              {!ollamaHealth.models?.some((m) => m.includes('llama') || m.includes('mistral')) && (
                <div style={{ marginTop: 12, padding: '10px 14px', background: 'var(--color-warning-bg)', borderRadius: 8, fontSize: '0.85rem', color: 'var(--color-warning)' }}>
                  ⚠️ Pull a model first: <code style={{ background: 'rgba(0,0,0,0.2)', padding: '1px 6px', borderRadius: 4 }}>ollama pull llama3.2</code> or <code style={{ background: 'rgba(0,0,0,0.2)', padding: '1px 6px', borderRadius: 4 }}>ollama pull mistral</code>
                </div>
              )}
            </>
          ) : (
            <div style={{ color: 'var(--color-danger)', fontSize: '0.875rem' }}>
              ❌ Cannot connect to Ollama. Make sure it's running: <code>ollama serve</code>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
