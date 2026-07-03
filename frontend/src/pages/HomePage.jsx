import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { FileText, Database, TrendingUp, Plus, Cpu } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import ReportCard from '../components/report/ReportCard';
import API from '../api/client';

export default function HomePage() {
  const navigate = useNavigate();

  const { data: reports = [] } = useQuery({
    queryKey: ['reports'],
    queryFn: () => API.get('/reports').then((r) => r.data),
  });

  const { data: sources = [] } = useQuery({
    queryKey: ['datasources'],
    queryFn: () => API.get('/datasources').then((r) => r.data),
  });

  const complete = reports.filter((r) => r.status === 'complete').length;
  const processing = reports.filter((r) => r.status === 'processing' || r.status === 'queued').length;

  const stats = [
    { label: 'Total Reports', value: reports.length, icon: FileText, color: '#6366f1' },
    { label: 'Data Sources', value: sources.length, icon: Database, color: '#10b981' },
    { label: 'Completed', value: complete, icon: TrendingUp, color: '#f59e0b' },
    { label: 'Processing', value: processing, icon: Cpu, color: '#8b5cf6' },
  ];

  const recent = reports.slice(0, 6);

  return (
    <AppShell title="Dashboard">
      {/* Stats Row */}
      <div className="card-grid card-grid-4 mb-4">
        {stats.map((s) => (
          <div key={s.label} className="kpi-card slide-up">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <div className="kpi-label">{s.label}</div>
              <div style={{ width: 36, height: 36, borderRadius: 10, background: `${s.color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <s.icon size={18} color={s.color} />
              </div>
            </div>
            <div className="kpi-value" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Recent Reports */}
      <div className="flex-between mb-3">
        <div className="section-title" style={{ flex: 1 }}>Recent Reports</div>
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/reports/new')}>
          <Plus size={14} /> New Report
        </button>
      </div>

      {recent.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <h3>No reports yet</h3>
          <p>Upload a data source and generate your first AI-powered report</p>
          <button className="btn btn-primary mt-4" onClick={() => navigate('/reports/new')}>
            <Plus size={16} /> Create First Report
          </button>
        </div>
      ) : (
        <div className="card-grid card-grid-2">
          {recent.map((report) => (
            <ReportCard key={report.id} report={report} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
