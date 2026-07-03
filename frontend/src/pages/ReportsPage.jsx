import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Plus } from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import ReportCard from '../components/report/ReportCard';
import API from '../api/client';

export default function ReportsPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const { data: reports = [], isLoading } = useQuery({
    queryKey: ['reports'],
    queryFn: () => API.get('/reports').then((r) => r.data),
    refetchInterval: 10000, // auto-refresh every 10s for live statuses
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => API.delete(`/reports/${id}`),
    onSuccess: () => { qc.invalidateQueries(['reports']); toast.success('Report deleted'); },
    onError: () => toast.error('Delete failed'),
  });

  return (
    <AppShell title="Reports">
      <div className="page-header">
        <div className="flex-between">
          <div>
            <h1>All Reports</h1>
            <p>{reports.length} report{reports.length !== 1 ? 's' : ''} total</p>
          </div>
          <button className="btn btn-primary" onClick={() => navigate('/reports/new')}>
            <Plus size={15} /> New Report
          </button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex-center" style={{ height: 200 }}><div className="spinner spinner-lg" /></div>
      ) : reports.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">📋</div>
          <h3>No reports yet</h3>
          <p>Generate your first AI-powered business report</p>
          <button className="btn btn-primary mt-4" onClick={() => navigate('/reports/new')}>
            <Plus size={16} /> Create Report
          </button>
        </div>
      ) : (
        <div className="card-grid card-grid-2">
          {reports.map((report) => (
            <ReportCard key={report.id} report={report} onDelete={(id) => deleteMutation.mutate(id)} />
          ))}
        </div>
      )}
    </AppShell>
  );
}
