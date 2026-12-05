import { useEffect, useRef, useState } from 'react';
import { parsePacket } from '../lib/parsePacket.js';
import { SimulatedSocket } from '../lib/simulator.js';
import {
  WS_URL, DEMO, BUFFER_SIZE, STALE_WARN_MS, STALE_LOST_MS, RECONNECT_MS, AGE_TICK_MS,
} from '../config.js';

// Son-30 tamponundan taşsalar bile anomalileri kalıcı tutmak için ayrı bir günlük.
const ANOMALY_LOG_SIZE = 200;

/**
 * ESP32 düğümünden gelen paket akışını yönetir.
 * Döndürür:
 *   packets     – en yenisi başta, en fazla BUFFER_SIZE paket (her biri _recv: Date taşır)
 *   anomalies   – en yenisi başta, en fazla ANOMALY_LOG_SIZE anomali paketi (30'luk tampondan bağımsız)
 *   latest      – son paket ya da null
 *   status      – 'connected' | 'stale' | 'lost'
 *   ageMs       – son paketten beri geçen süre
 *   lastRecv    – son paketin alındığı an (Date) ya da null
 */
export function useNodeStream() {
  const [packets, setPackets] = useState([]);
  const [anomalies, setAnomalies] = useState([]);
  const [socketOpen, setSocketOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const socketRef = useRef(null);
  const retryRef = useRef(null);

  // Bağlantı + otomatik yeniden bağlanma
  useEffect(() => {
    let disposed = false;

    const connect = () => {
      if (disposed) return;
      let ws;
      try {
        ws = DEMO ? new SimulatedSocket() : new WebSocket(WS_URL);
      } catch (err) {
        console.error('WebSocket açılamadı:', err);
        retryRef.current = setTimeout(connect, RECONNECT_MS);
        return;
      }
      socketRef.current = ws;

      ws.onopen = () => setSocketOpen(true);
      ws.onmessage = (event) => {
        const packet = parsePacket(event.data);
        if (!packet) {
          console.warn('Geçersiz paket atlandı:', event.data);
          return;
        }
        packet._recv = new Date();
        packet._id = `${packet.timestamp_ms}-${packet._recv.getTime()}`;
        setPackets((prev) => [packet, ...prev].slice(0, BUFFER_SIZE));
        if (packet.is_anomaly) {
          setAnomalies((prev) => [packet, ...prev].slice(0, ANOMALY_LOG_SIZE));
        }
      };
      ws.onerror = () => { /* onclose zaten tetiklenecek */ };
      ws.onclose = () => {
        setSocketOpen(false);
        if (DEMO) return; // simülatör kendi döngüsünde yeniden "bağlanır"
        if (!disposed) retryRef.current = setTimeout(connect, RECONNECT_MS);
      };
    };

    connect();
    return () => {
      disposed = true;
      clearTimeout(retryRef.current);
      if (socketRef.current) socketRef.current.close();
    };
  }, []);

  // Paket gelmese de yaşı güncel tut: kopmayı ancak böyle fark ederiz.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), AGE_TICK_MS);
    return () => clearInterval(id);
  }, []);

  const latest = packets[0] || null;
  const lastRecv = latest ? latest._recv : null;
  const ageMs = lastRecv ? Math.max(0, now - lastRecv.getTime()) : Infinity;

  let status;
  if (socketOpen && ageMs < STALE_WARN_MS) status = 'connected';
  else if (socketOpen && ageMs < STALE_LOST_MS) status = 'stale';
  else status = 'lost';

  return { packets, anomalies, latest, status, ageMs, lastRecv };
}
