import { clock } from '../lib/format.js';

/** Bağlantı durumu rozeti: renk + şekil + metin. */
export function StatusBadge({ status, lastRecv, ageMs }) {
  if (status === 'connected') {
    return (
      <span className="np-badge np-badge--ok np-badge--live" role="status">
        <span className="np-badge__dot" />
        Düğüm Bağlı
        <span className="np-badge__sub">son paket {clock(lastRecv)}</span>
      </span>
    );
  }
  if (status === 'stale') {
    return (
      <span className="np-badge np-badge--warn" role="status">
        <span className="np-badge__dot" />
        Veri Gecikiyor
        <span className="np-badge__sub">{(ageMs / 1000).toFixed(1)} s</span>
      </span>
    );
  }
  return (
    <span className="np-badge np-badge--alert" role="status">
      <span className="np-badge__tri" />
      Bağlantı Yok
      <span className="np-badge__sub">son paket {clock(lastRecv)}</span>
    </span>
  );
}
