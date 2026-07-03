import { FileText, Database, Link2, Clock, Trash2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const typeIcons = {
  file: <FileText size={16} />,
  api: <Link2 size={16} />,
  database: <Database size={16} />,
};

const typeColors = {
  file: 'var(--color-primary)',
  api: 'var(--color-success)',
  database: 'var(--color-warning)',
};

export default function SourceCard({ source, onDelete, onSelect, selected }) {
  return (
    <div
      className={`report-card${selected ? ' active' : ''}`}
      onClick={() => onSelect?.(source)}
      style={selected ? { borderColor: 'rgba(99,102,241,0.5)', background: 'rgba(99,102,241,0.08)' } : {}}
    >
      <div className="flex-between mb-2">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: typeColors[source.type] }}>{typeIcons[source.type]}</span>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: typeColors[source.type], textTransform: 'uppercase', letterSpacing: '0.05em' }}>{source.type}</span>
        </div>
        {onDelete && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={(e) => { e.stopPropagation(); onDelete(source.id); }}
            style={{ padding: '4px', color: 'var(--text-muted)' }}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
      <div className="report-card-title">{source.name}</div>
      <div className="report-card-meta">
        {source.rowCount != null && <span>{source.rowCount.toLocaleString()} rows</span>}
        {source.columns?.length && <span>{source.columns.length} columns</span>}
        <span>
          <Clock size={11} />
          {formatDistanceToNow(new Date(source.createdAt), { addSuffix: true })}
        </span>
      </div>
    </div>
  );
}
