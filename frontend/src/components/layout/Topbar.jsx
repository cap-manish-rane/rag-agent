import { Bell, Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function Topbar({ title }) {
  const navigate = useNavigate();
  return (
    <header className="topbar">
      <span className="topbar-title">{title}</span>
      <div className="topbar-actions">
        <button className="btn btn-primary btn-sm" onClick={() => navigate('/reports/new')}>
          <Plus size={15} /> New Report
        </button>
      </div>
    </header>
  );
}
