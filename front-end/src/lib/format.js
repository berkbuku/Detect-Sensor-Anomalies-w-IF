const pad = (n, w = 2) => String(n).padStart(w, '0');

/** Date → "hh:mm:ss.mmm" */
export function clock(date) {
  if (!date) return '—';
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}.${pad(date.getMilliseconds(), 3)}`;
}

/** Sayıyı sabit ondalıkla yazar; geçersizse "—". */
export function num(value, digits) {
  return typeof value === 'number' && Number.isFinite(value) ? value.toFixed(digits) : '—';
}

/** timestamp_ms (cihaz çalışma süresi) → "+123.456 s" */
export function uptime(ms) {
  return typeof ms === 'number' ? `+${(ms / 1000).toFixed(3)} s` : '';
}
