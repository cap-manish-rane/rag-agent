import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Cpu, Sparkles } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import SourceCard from '../components/datasource/SourceCard';
import API from '../api/client';

const MODELS = [
  { id: 'llama3.2', label: 'LLaMA 3.2', desc: 'Great balance of speed & quality' },
  { id: 'mistral', label: 'Mistral 7B', desc: 'Fast, efficient reasoning' },
];

const TEMPLATES = [
  { label: 'Sales Performance', prompt: 'Focus on revenue trends, top products, regional breakdown, and growth opportunities.' },
  { label: 'KPI Dashboard', prompt: 'Extract all measurable KPIs, benchmark against targets, and highlight underperforming areas.' },
  { label: 'Financial Overview', prompt: 'Summarize income, expenses, profitability metrics, and financial health indicators.' },
  { label: 'Custom', prompt: '' },
];

export default function NewReportPage() {
  const [selectedSource, setSelectedSource] = useState(null);
  const [model, setModel] = useState('llama3.2');
  const [template, setTemplate] = useState(TEMPLATES[0]);
  const [prompt, setPrompt] = useState(TEMPLATES[0].prompt);
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: sources = [], isLoading } = useQuery({
    queryKey: ['datasources'],
    queryFn: () => API.get('/datasources').then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: (payload) => API.post('/reports', payload),
    onSuccess: ({ data }) => {
      qc.invalidateQueries(['reports']);
      toast.success('Report queued! Generating...');
      navigate(`/reports/${data.report.id}`);
    },
    onError: (err) => toast.error(err.response?.data?.error || 'Failed to create report'),
  });

  const handleGenerate = () => {
    if (!selectedSource) return toast.error('Please select a data source');
    createMutation.mutate({ sourceId: selectedSource.id, model, prompt });
  };

  const handleTemplateChange = (t) => {
    setTemplate(t);
    setPrompt(t.prompt);
  };

  return (
    <AppShell title="New Report">
      <div className="page-header">
        <h1>Generate Report</h1>
        <p>Choose a data source, model, and instructions to create your AI report</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
        {/* Left: Source selection */}
        <div>
          <div className="section-title">1. Select Data Source</div>
          {isLoading ? (
            <div className="flex-center" style={{ height: 120 }}><div className="spinner" /></div>
          ) : sources.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 32 }}>
              <p>No data sources yet.</p>
              <button className="btn btn-primary mt-3" onClick={() => navigate('/sources')}>Add Data Source</button>
            </div>
          ) : (
            <div className="card-grid card-grid-2">
              {sources.map((s) => (
                <SourceCard key={s.id} source={s} selected={selectedSource?.id === s.id} onSelect={setSelectedSource} />
              ))}
            </div>
          )}

          {/* Report Template */}
          <div className="section-title mt-4">2. Choose Template</div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
            {TEMPLATES.map((t) => (
              <button key={t.label}
                className={`btn btn-sm ${template.label === t.label ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => handleTemplateChange(t)}>
                {t.label}
              </button>
            ))}
          </div>

          <div className="form-group">
            <label className="form-label">Instructions / Prompt</label>
            <textarea className="form-textarea" rows={4} placeholder="What should the AI focus on? (e.g. 'Highlight top-performing regions and seasonal trends')"
              value={prompt} onChange={(e) => setPrompt(e.target.value)} />
          </div>
        </div>

        {/* Right: Config panel */}
        <div>
          <div className="section-title">3. Select Model</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
            {MODELS.map((m) => (
              <div key={m.id}
                className="card"
                onClick={() => setModel(m.id)}
                style={{ cursor: 'pointer', border: `1px solid ${model === m.id ? 'rgba(99,102,241,0.5)' : 'var(--border-subtle)'}`, background: model === m.id ? 'rgba(99,102,241,0.08)' : 'var(--bg-card)', padding: 16 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Cpu size={16} color="var(--color-primary)" />
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{m.label}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.desc}</div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Summary */}
          {selectedSource && (
            <div className="card mb-4" style={{ background: 'var(--color-primary-glow)', border: '1px solid rgba(99,102,241,0.2)' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 8 }}>READY TO GENERATE</div>
              <div style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: 4 }}>{selectedSource.name}</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {selectedSource.rowCount?.toLocaleString()} rows · {selectedSource.columns?.length} columns
              </div>
              <div className="divider" />
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Model: <span style={{ color: 'var(--text-primary)' }}>{model}</span></div>
            </div>
          )}

          <button
            className="btn btn-primary w-full btn-lg"
            onClick={handleGenerate}
            disabled={!selectedSource || createMutation.isPending}>
            {createMutation.isPending
              ? <><div className="spinner" /> Queuing...</>
              : <><Sparkles size={16} /> Generate Report</>}
          </button>
        </div>
      </div>
    </AppShell>
  );
}
