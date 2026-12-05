import { useState } from 'react';
import { useNodeStream } from './hooks/useNodeStream.js';
import { hitFields, explainReason } from './lib/anomaly.js';
import { num } from './lib/format.js';
import { AppBar } from './components/AppBar.jsx';
import { SensorCard } from './components/SensorCard.jsx';
import { PacketTable } from './components/PacketTable.jsx';
import { AnomalyLog } from './components/AnomalyLog.jsx';
import { WS_URL, DEMO } from './config.js';

export default function App() {
  const { packets, anomalies, latest, status, ageMs, lastRecv } = useNodeStream();
  const h = hitFields(latest);
  const stale = status === 'lost';
  const reason = explainReason(latest?.reason)?.full;

  const [logOpen, setLogOpen] = useState(false);
  const [selectedAnomalyId, setSelectedAnomalyId] = useState(null);

  const openAnomaly = (p) => {
    setSelectedAnomalyId(p._id);
    setLogOpen(true);
  };

  return (
    <div className="np-root np-app">
      <div className="np-screen">
        <AppBar
          nodeId={latest?.node_id}
          wsUrl={WS_URL}
          demo={DEMO}
          status={status}
          lastRecv={lastRecv}
          ageMs={ageMs}
          anomalyCount={anomalies.length}
          onOpenAnomalies={() => setLogOpen(true)}
        />
        <main className="np-main">
          <div className="np-cards">
            <SensorCard
              label="Gaz · ppm"
              alert={h.gas}
              reason={reason}
              stale={stale}
              metrics={[{ value: num(latest?.gas_ppm, 1), unit: 'ppm', sub: 'Gaz', hit: h.gas }]}
            />
            <SensorCard
              label="Sıcaklık · °C"
              alert={h.temp}
              reason={reason}
              stale={stale}
              metrics={[{ value: num(latest?.temp_c, 1), unit: '°C', sub: 'Sıcaklık', hit: h.temp }]}
            />
            <SensorCard
              label="İvme / Titreşim · g"
              alert={h.rms || h.peak}
              reason={reason}
              stale={stale}
              metrics={[
                { value: num(latest?.accel_rms, 3), sub: 'İvme (RMS)', hit: h.rms },
                { value: num(latest?.accel_peak, 3), sub: 'İvme (Tepe değer)', size: 'md', hit: h.peak },
              ]}
            />
          </div>
          <PacketTable packets={packets} onSelectAnomaly={openAnomaly} />
        </main>
      </div>
      <AnomalyLog
        anomalies={anomalies}
        open={logOpen}
        onClose={() => setLogOpen(false)}
        selectedId={selectedAnomalyId}
        onSelect={(p) => setSelectedAnomalyId(p._id)}
      />
    </div>
  );
}
