import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

export default function KPICard({ kpi }) {
  const directionIcon = {
    up: <TrendingUp size={12} />,
    down: <TrendingDown size={12} />,
    neutral: <Minus size={12} />,
  };

  return (
    <div className="kpi-card slide-up">
      <div className="kpi-label">{kpi.label}</div>
      <div className="kpi-value">{kpi.value}</div>
      {kpi.trend && (
        <span className={`kpi-trend ${kpi.direction || 'neutral'}`}>
          {directionIcon[kpi.direction] || <Minus size={12} />}
          {kpi.trend}
        </span>
      )}
      {kpi.description && <p className="kpi-description">{kpi.description}</p>}
    </div>
  );
}
