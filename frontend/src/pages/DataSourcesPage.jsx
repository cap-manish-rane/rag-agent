import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { Plus, Link2, Database } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import SourceCard from '../components/datasource/SourceCard';
import FileUpload from '../components/datasource/FileUpload';
import API from '../api/client';

export default function DataSourcesPage() {
  const [modal, setModal] = useState(null); // 'file' | 'api' | 'db'
  const [apiForm, setApiForm] = useState({ name: '', url: '', method: 'GET', dataPath: '' });
  const [uploading, setUploading] = useState(false);
  const qc = useQueryClient();

  const { data: sources = [], isLoading } = useQuery({
    queryKey: ['datasources'],
    queryFn: () => API.get('/datasources').then((r) => r.data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => API.delete(`/datasources/${id}`),
    onSuccess: () => { qc.invalidateQueries(['datasources']); toast.success('Source deleted'); },
    onError: () => toast.error('Failed to delete source'),
  });

  const handleFileUpload = async (file) => {
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('name', file.name);
    try {
      await API.post('/datasources/file', fd);
      qc.invalidateQueries(['datasources']);
      setModal(null);
      toast.success('File uploaded and parsed!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleApiConnect = async (e) => {
    e.preventDefault();
    try {
      await API.post('/datasources/api-source', apiForm);
      qc.invalidateQueries(['datasources']);
      setModal(null);
      setApiForm({ name: '', url: '', method: 'GET', dataPath: '' });
      toast.success('API source connected!');
    } catch (err) {
      toast.error(err.response?.data?.error || 'API connection failed');
    }
  };

  return (
    <AppShell title="Data Sources">
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h1>Data Sources</h1>
            <p>Connect files, APIs, or databases to generate reports from</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={() => setModal('api')}><Link2 size={14} /> API</button>
            <button className="btn btn-primary btn-sm" onClick={() => setModal('file')}><Plus size={14} /> Upload File</button>
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="flex-center" style={{ height: 200 }}><div className="spinner spinner-lg" /></div>
      ) : sources.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <FileUpload onUpload={handleFileUpload} uploading={uploading} />
        </div>
      ) : (
        <div className="card-grid card-grid-2">
          {sources.map((s) => (
            <SourceCard key={s.id} source={s} onDelete={(id) => deleteMutation.mutate(id)} />
          ))}
        </div>
      )}

      {/* File Upload Modal */}
      {modal === 'file' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Upload Data File</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <FileUpload onUpload={handleFileUpload} uploading={uploading} />
          </div>
        </div>
      )}

      {/* API Source Modal */}
      {modal === 'api' && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Connect REST API</h3>
              <button className="btn btn-ghost btn-sm" onClick={() => setModal(null)}>✕</button>
            </div>
            <form onSubmit={handleApiConnect}>
              <div className="form-group">
                <label className="form-label">Source Name</label>
                <input className="form-input" placeholder="e.g. Sales API" value={apiForm.name}
                  onChange={(e) => setApiForm({ ...apiForm, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Endpoint URL</label>
                <input className="form-input" placeholder="https://api.example.com/data" value={apiForm.url}
                  onChange={(e) => setApiForm({ ...apiForm, url: e.target.value })} required />
              </div>
              <div className="form-group">
                <label className="form-label">Method</label>
                <select className="form-select" value={apiForm.method} onChange={(e) => setApiForm({ ...apiForm, method: e.target.value })}>
                  <option>GET</option><option>POST</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Data Path (optional, e.g. "data.items")</label>
                <input className="form-input" placeholder="data.results" value={apiForm.dataPath}
                  onChange={(e) => setApiForm({ ...apiForm, dataPath: e.target.value })} />
              </div>
              <button type="submit" className="btn btn-primary w-full">Connect & Fetch</button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
