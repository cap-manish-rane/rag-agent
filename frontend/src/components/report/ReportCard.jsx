import { FileText, Clock, Trash2, ExternalLink } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { useNavigate } from 'react-router-dom';

const statusConfig = {
  queued:     { label: 'Queued',     cls: 'badge-queued' },
  processing: { label: 'Processing', cls: 'badge-processing' },
  complete:   { label: 'Complete',   cls: 'badge-complete' },
  failed:     { label: 'Failed',     cls: 'badge-failed' },
};

export default function ReportCard({ report, onDelete }) {
  const navigate = useNavigate();
  const cfg = statusConfig[report.status] || statusConfig.queued;

  return (
    <div className="report-card" onClick={() => navigate(`/reports/${report.id}`)}>
      <div className="flex-between mb-3">
        <span className={`badge ${cfg.cls}`}>{cfg.label}</span>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/reports/${report.id}`); }} style={{ padding: 4 }}>
            <ExternalLink size={13} />
          </button>
          {onDelete && (
            <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); onDelete(report.id); }} style={{ padding: 4, color: 'var(--color-danger)' }}>
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>
      <div className="report-card-title">{report.title}</div>
      <div className="report-card-meta">
        <span><FileText size={11} /> {report.source?.name || 'Unknown source'}</span>
        <span style={{ textTransform: 'capitalize' }}>{report.model}</span>
        <span><Clock size={11} />{formatDistanceToNow(new Date(report.createdAt), { addSuffix: true })}</span>
      </div>
      {report.status === 'complete' && report.kpis?.length > 0 && (
        <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {report.kpis.slice(0, 3).map((kpi, i) => (
            <div key={i} style={{ background: 'var(--bg-input)', borderRadius: 6, padding: '4px 10px', fontSize: '0.75rem' }}>
              <span style={{ color: 'var(--text-muted)' }}>{kpi.label}: </span>
              <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{kpi.value}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
