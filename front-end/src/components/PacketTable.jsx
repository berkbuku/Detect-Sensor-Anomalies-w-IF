import { Fragment } from 'react';
import { hitFields, explainReason } from '../lib/anomaly.js';
import { clock, num, uptime } from '../lib/format.js';
import { BUFFER_SIZE } from '../config.js';

function Cell({ hit, children }) {
  return <td className={hit ? 'is-hit' : undefined}>{children}</td>;
}

function Row({ p, isNew, onSelectAnomaly }) {
  const h = hitFields(p);
  const explained = p.is_anomaly ? explainReason(p.reason) : null;
  const rowCls = ['np-row', p.is_anomaly && 'is-alert', isNew && 'is-new'].filter(Boolean).join(' ');
  const clickable = p.is_anomaly && onSelectAnomaly;
  const openDetail = () => clickable && onSelectAnomaly(p);
  return (
    <Fragment>
      <tr className={rowCls} onClick={openDetail} style={clickable ? { cursor: 'pointer' } : undefined}>
        <td>
          {clock(p._recv)}
          <span className="np-t-up">{uptime(p.timestamp_ms)}</span>
        </td>
        <Cell hit={h.temp}>{num(p.temp_c, 1)}</Cell>
        <Cell hit={h.gas}>{num(p.gas_ppm, 1)}</Cell>
        <Cell hit={h.rms}>{num(p.accel_rms, 3)}</Cell>
        <Cell hit={h.peak}>{num(p.accel_peak, 3)}</Cell>
        <td>
          {p.is_anomaly ? (
            <span className="np-status np-status--alert"><span className="np-badge__tri" />ANOMALİ</span>
          ) : (
            <span className="np-status np-status--ok"><span className="np-badge__dot" />Normal</span>
          )}
        </td>
      </tr>
      {p.is_anomaly && (
        <tr className="np-reason" onClick={openDetail} style={clickable ? { cursor: 'pointer' } : undefined}>
          <td colSpan={6}>
            <span>neden</span>
            {explained ? explained.sentence : 'sebep belirtilmedi'}
            {explained && <i className="np-reason__method"> ({explained.method})</i>}
            {clickable && <span className="np-reason__detail-hint">Detay →</span>}
          </td>
        </tr>
      )}
    </Fragment>
  );
}

export function PacketTable({ packets, onSelectAnomaly }) {
  const anomalyCount = packets.filter((p) => p.is_anomaly).length;
  return (
    <section className="np-table-panel">
      <div className="np-table-panel__head">
        <span className="np-label">Son {BUFFER_SIZE} Paket</span>
        <span className="np-appbar__spacer" />
        <span className="np-table-panel__count">
          {packets.length} paket
          {anomalyCount > 0 && <> · <b>{anomalyCount} anomali</b></>}
        </span>
      </div>
      <div className="np-table-scroll">
        <table className="np-table">
          <thead>
            <tr>
              <th>Zaman</th>
              <th>Sıcaklık °C</th>
              <th>Gaz ppm</th>
              <th>İvme RMS g</th>
              <th>İvme Peak g</th>
              <th>Durum</th>
            </tr>
          </thead>
          <tbody>
            {packets.map((p, i) => (
              <Row key={p._id} p={p} isNew={i === 0} onSelectAnomaly={onSelectAnomaly} />
            ))}
          </tbody>
        </table>
        {packets.length === 0 && <div className="np-empty">Henüz paket alınmadı — düğüm bekleniyor…</div>}
      </div>
    </section>
  );
}
