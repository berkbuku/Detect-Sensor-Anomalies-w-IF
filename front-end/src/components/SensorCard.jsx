/**
 * Tek sensör kartı.
 * metrics: [{ value: string, unit?: string, sub: string, size?: 'xl' | 'md', hit?: boolean }]
 */
export function SensorCard({ label, metrics, alert, reason, stale }) {
  const cls = ['np-card', alert && 'is-alert', stale && 'is-stale'].filter(Boolean).join(' ');
  return (
    <section className={cls} aria-live="polite">
      <div className="np-card__head">
        <span className="np-label">{label}</span>
        <span className="np-card__flag">
          <span className="np-badge__tri" />
          ANOMALİ
        </span>
      </div>
      <div className="np-card__body">
        {metrics.map((m) => (
          <div className="np-card__metric" key={m.sub}>
            <span
              className={[
                'np-card__value',
                m.size === 'md' && 'np-card__value--md',
                m.hit && 'is-hit',
              ].filter(Boolean).join(' ')}
            >
              {m.value}
              {m.unit && <span className="np-card__unit">{m.unit}</span>}
            </span>
            <span className="np-card__sub">{m.sub}</span>
          </div>
        ))}
      </div>
      <div className="np-card__reason">{alert ? reason : ''}</div>
    </section>
  );
}
