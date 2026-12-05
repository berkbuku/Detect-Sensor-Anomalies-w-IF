import { useEffect, useState } from 'react';
import { hitFields, explainReason } from '../lib/anomaly.js';
import { clock, num, uptime } from '../lib/format.js';

const FIELD_LABELS = {
  gas: 'Gaz · ppm',
  temp: 'Sıcaklık · °C',
  rms: 'İvme RMS · g',
  peak: 'İvme Peak · g',
};

function FieldTags({ hits }) {
  const keys = Object.keys(hits);
  if (keys.length === 0) return null;
  return (
    <span className="np-anomaly-tags">
      {keys.map((k) => <span key={k} className="np-anomaly-tag">{FIELD_LABELS[k]}</span>)}
    </span>
  );
}

function ListItem({ p, selected, onClick }) {
  const h = hitFields(p);
  const explained = explainReason(p.reason);
  return (
    <li
      className={['np-anomaly-item', selected && 'is-selected'].filter(Boolean).join(' ')}
      onClick={onClick}
    >
      <div className="np-anomaly-item__row">
        <span className="np-num">{clock(p._recv)}</span>
        <FieldTags hits={h} />
      </div>
      <div className="np-anomaly-item__reason">{explained ? explained.sentence : 'sebep belirtilmedi'}</div>
    </li>
  );
}

function DetailMetric({ label, value, unit, hit }) {
  return (
    <div className="np-anomaly-detail__metric">
      <span className="np-label">{label}</span>
      <span className={['np-anomaly-detail__value', hit && 'is-hit'].filter(Boolean).join(' ')}>
        {value}{unit && <span className="np-card__unit">{unit}</span>}
      </span>
    </div>
  );
}

function Detail({ p }) {
  if (!p) {
    return <div className="np-empty">Listeden bir anomali seç.</div>;
  }
  const h = hitFields(p);
  const explained = explainReason(p.reason);
  return (
    <div className="np-anomaly-detail">
      <div className="np-anomaly-detail__head">
        <span className="np-status np-status--alert"><span className="np-badge__tri" />ANOMALİ</span>
        <span className="np-num np-anomaly-detail__time">{clock(p._recv)}</span>
        <span className="np-anomaly-detail__uptime">{uptime(p.timestamp_ms)}</span>
      </div>
      <div className="np-anomaly-detail__reason">
        <span className="np-label">Gerekçe</span>
        <p>{explained ? explained.sentence : 'Backend tarafından bir sebep metni gönderilmedi.'}</p>
        {explained && <span className="np-anomaly-detail__method">Tespit yöntemi: {explained.method}</span>}
      </div>
      <div className="np-anomaly-detail__grid">
        <DetailMetric label="Sıcaklık" value={num(p.temp_c, 1)} unit="°C" hit={h.temp} />
        <DetailMetric label="Gaz" value={num(p.gas_ppm, 1)} unit="ppm" hit={h.gas} />
        <DetailMetric label="İvme RMS" value={num(p.accel_rms, 3)} unit="g" hit={h.rms} />
        <DetailMetric label="İvme Peak" value={num(p.accel_peak, 3)} unit="g" hit={h.peak} />
      </div>
      <div className="np-anomaly-detail__meta">node_id {p.node_id ?? '—'} · timestamp_ms {p.timestamp_ms}</div>
    </div>
  );
}

/**
 * Tüm anomalileri (30'luk tampondan bağımsız, kalıcı günlük) listeleyen ve
 * üstüne tıklanınca tam gerekçeyi + o anki tüm sensör değerlerini gösteren modal.
 */
export function AnomalyLog({ anomalies, open, onClose, selectedId, onSelect }) {
  const [internalId, setInternalId] = useState(selectedId ?? null);

  useEffect(() => {
    if (selectedId !== undefined && selectedId !== null) setInternalId(selectedId);
  }, [selectedId]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const selected = anomalies.find((p) => p._id === internalId) || anomalies[0] || null;
  const select = (p) => { setInternalId(p._id); onSelect?.(p); };

  return (
    <div className="np-modal-backdrop" onMouseDown={onClose}>
      <div className="np-modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="np-modal__head">
          <span className="np-appbar__title">Anomali Günlüğü</span>
          <span className="np-table-panel__count">{anomalies.length} anomali</span>
          <span className="np-appbar__spacer" />
          <button className="np-modal__close" onClick={onClose} aria-label="Kapat">×</button>
        </div>
        <div className="np-modal__body">
          <ul className="np-anomaly-list">
            {anomalies.length === 0 && <div className="np-empty">Henüz anomali tespit edilmedi.</div>}
            {anomalies.map((p) => (
              <ListItem key={p._id} p={p} selected={selected?._id === p._id} onClick={() => select(p)} />
            ))}
          </ul>
          <Detail p={selected} />
        </div>
      </div>
    </div>
  );
}
