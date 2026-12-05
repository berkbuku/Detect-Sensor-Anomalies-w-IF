// Gelen JSON'u doğrular; bozuk paketleri sessizce atmak yerine null döner (çağıran loglar).
const NUM_FIELDS = ['timestamp_ms', 'temp_c', 'gas_ppm', 'accel_rms', 'accel_peak'];

export function parsePacket(raw) {
  let p;
  try {
    p = typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return null;
  }
  if (!p || typeof p !== 'object') return null;
  for (const f of NUM_FIELDS) {
    if (typeof p[f] !== 'number') return null;
  }
  return {
    node_id: p.node_id ?? null,
    timestamp_ms: p.timestamp_ms,
    temp_c: p.temp_c,
    gas_ppm: p.gas_ppm,
    accel_rms: p.accel_rms,
    accel_peak: p.accel_peak,
    is_anomaly: p.is_anomaly === true,
    reason: p.is_anomaly === true && typeof p.reason === 'string' ? p.reason : null,
  };
}
