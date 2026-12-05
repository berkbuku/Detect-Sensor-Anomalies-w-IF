import { StatusBadge } from './StatusBadge.jsx';

export function AppBar({ nodeId, wsUrl, demo, status, lastRecv, ageMs, anomalyCount, onOpenAnomalies }) {
  return (
    <header className="np-appbar">
      <span className="np-appbar__title">Sensör Verilerinde Anomali Tespiti — Grup 9</span>
      {demo && <span className="np-demo-tag">DEMO VERİ</span>}
      <span className="np-appbar__spacer" />
      <button
        className={['np-anomaly-btn', anomalyCount > 0 && 'has-alerts'].filter(Boolean).join(' ')}
        onClick={onOpenAnomalies}
      >
        <span className="np-badge__tri" />
        Anomali Günlüğü
        <span className="np-anomaly-btn__count">{anomalyCount}</span>
      </button>
      <span className="np-appbar__meta">
        node_id {nodeId ?? '—'} · {demo ? 'simülatör' : wsUrl}
      </span>
      <StatusBadge status={status} lastRecv={lastRecv} ageMs={ageMs} />
    </header>
  );
}
