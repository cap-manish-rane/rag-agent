import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Download, FileSpreadsheet, FileText as PDFIcon, Lightbulb } from 'lucide-react';
import toast from 'react-hot-toast';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import AppShell from '../components/layout/AppShell';
import KPICard from '../components/dashboard/KPICard';
import ChartWidget from '../components/dashboard/ChartWidget';
import API from '../api/client';

function StatusBanner({ status, progress }) {
  if (status === 'complete') return null;

  const msgs = {
    queued:     { text: 'Waiting in queue...', pct: 5 },
    processing: { text: progress?.message || 'AI is generating your report...', pct: progress?.percent || 40 },
    failed:     { text: 'Generation failed', pct: 100 },
  };
  const cfg = msgs[status] || msgs.queued;
  const isError = status === 'failed';

  return (
    <div className="card mb-4" style={{ background: isError ? 'var(--color-danger-bg)' : 'rgba(99,102,241,0.08)', border: `1px solid ${isError ? 'rgba(239,68,68,0.3)' : 'rgba(99,102,241,0.2)'}` }}>
      <div className="flex-between mb-2">
        <span style={{ fontSize: '0.875rem', fontWeight: 500, color: isError ? 'var(--color-danger)' : 'var(--color-primary-hover)' }}>
          {cfg.text}
        </span>
        {!isError && <div className="spinner" />}
      </div>
      {!isError && (
        <div className="progress-bar-track">
          <div className="progress-bar-fill" style={{ width: `${cfg.pct}%` }} />
        </div>
      )}
    </div>
  );
}

export default function ReportDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sseProgress, setSseProgress] = useState(null);

  const { data: report, refetch } = useQuery({
    queryKey: ['report', id],
    queryFn: () => API.get(`/reports/${id}`).then((r) => r.data),
    refetchInterval: report?.status === 'complete' || report?.status === 'failed' ? false : 5000,
  });

  // SSE: real-time progress updates
  useEffect(() => {
    if (!id || report?.status === 'complete' || report?.status === 'failed') return;
    const token = localStorage.getItem('token');
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const es = new EventSource(`${apiUrl}/reports/${id}/status?token=${token}`);
    es.onmessage = (e) => {
      const data = JSON.parse(e.data);
      setSseProgress(data.progress);
      if (data.status === 'complete' || data.status === 'failed') {
        refetch();
        es.close();
      }
    };
    return () => es.close();
  }, [id, report?.status]);

  const handleExcelExport = () => {
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    window.open(`${apiUrl}/export/${id}/excel?token=${token}`, '_blank');
  };

  const handlePDFExport = async () => {
    toast('Generating PDF...');
    const el = document.getElementById('report-content');
    const canvas = await html2canvas(el, { backgroundColor: '#080d1a', scale: 1.5 });
    const pdf = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    const imgW = 210;
    const imgH = (canvas.height * imgW) / canvas.width;
    pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, imgW, imgH);
    pdf.save(`${report?.title || 'report'}.pdf`);
    toast.success('PDF downloaded!');
  };

  if (!report) {
    return (
      <AppShell title="Report">
        <div className="flex-center" style={{ height: 300 }}><div className="spinner spinner-lg" /></div>
      </AppShell>
    );
  }

  const isComplete = report.status === 'complete';
  const kpis = report.kpis || [];
  const sections = report.narrative || [];
  const charts = report.chartSpecs || [];

  return (
    <AppShell title={report.title || 'Report'}>
      {/* Header */}
      <div className="flex-between mb-4">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => navigate('/reports')}><ArrowLeft size={16} /></button>
          <div>
            <h2 style={{ marginBottom: 4 }}>{report.title}</h2>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <span className={`badge badge-${report.status}`}>{report.status}</span>
              <span className="text-sm text-muted">{report.source?.name}</span>
              <span className="text-sm text-muted">· {report.model}</span>
            </div>
          </div>
        </div>

        {isComplete && (
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-secondary btn-sm" onClick={handlePDFExport}>
              <PDFIcon size={14} /> PDF
            </button>
            <button className="btn btn-secondary btn-sm" onClick={handleExcelExport}>
              <FileSpreadsheet size={14} /> Excel
            </button>
          </div>
        )}
      </div>

      {/* Status / Progress Banner */}
      <StatusBanner status={report.status} progress={sseProgress} />

      {isComplete && (
        <div id="report-content">
          {/* KPIs */}
          {kpis.length > 0 && (
            <>
              <div className="section-title">Key Performance Indicators</div>
              <div className="card-grid card-grid-4 mb-4">
                {kpis.map((kpi, i) => <KPICard key={i} kpi={kpi} />)}
              </div>
            </>
          )}

          {/* Charts */}
          {charts.length > 0 && (
            <>
              <div className="section-title">Visualizations</div>
              <div className="card-grid card-grid-2 mb-4">
                {charts.map((chart, i) => <ChartWidget key={i} chart={chart} />)}
              </div>
            </>
          )}

          {/* Narrative Sections */}
          {sections.length > 0 && (
            <>
              <div className="section-title">Analysis</div>
              <div className="card mb-4">
                {sections.map((s, i) => (
                  <div key={i} className="narrative-section">
                    <h4>{s.heading}</h4>
                    <div className="narrative-content">{s.content}</div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* Insights */}
          {report.kpis?.some((k) => k.description) && (
            <>
              <div className="section-title">
                <Lightbulb size={13} /> Insights & Recommendations
              </div>
              {kpis.filter((k) => k.description).map((kpi, i) => (
                <div key={i} className="insight-tag">
                  <span className="insight-number">{i + 1}</span>
                  <span>{kpi.description}</span>
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </AppShell>
  );
}
