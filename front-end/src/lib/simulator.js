// DEMO kaynağı: ESP32 yokken WebSocket'in yerine geçer.
// Aynı arayüzü sunar: onopen / onmessage / onclose, close().
// 500 ms'de bir paket, ~%8 anomali, her 35 s'de bir ~6 s'lik kopma.

const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.5;

const ANOMALIES = [
  (p) => { p.gas_ppm = 340 + Math.random() * 900; p.reason = `gas_ppm beklenenden ${(3 + Math.random() * 6).toFixed(1)} std üzerinde`; },
  (p) => { p.accel_peak = 0.3 + Math.random() * 0.8; p.accel_rms = 0.02 + Math.random() * 0.03; p.reason = `accel_peak beklenenden ${(4 + Math.random() * 5).toFixed(1)} std üzerinde`; },
  (p) => { p.temp_c = 26.5 + Math.random() * 6; p.reason = `temp_c beklenenden ${(3 + Math.random() * 3).toFixed(1)} std üzerinde`; },
  (p) => { p.accel_rms = 0.08 + Math.random() * 0.1; p.accel_peak = 0.2 + Math.random() * 0.2; p.reason = `accel_rms beklenenden ${(3.5 + Math.random() * 3).toFixed(1)} std üzerinde`; },
];

export class SimulatedSocket {
  constructor() {
    this.onopen = null;
    this.onmessage = null;
    this.onclose = null;
    this.onerror = null;
    this.uptime = 120000;
    this.tick = 0;
    this.closed = false;
    setTimeout(() => this.onopen && this.onopen(), 150);
    this.timer = setInterval(() => this.step(), 500);
  }

  step() {
    this.tick++;
    this.uptime += 500;
    const phase = this.tick % 70;
    if (phase >= 55) {
      // 55–57: veri gelmez (gecikme), 58: bağlantı kopar
      if (phase === 58 && this.onclose) this.onclose();
      return;
    }
    if (phase === 0 && this.tick > 0 && this.onopen) this.onopen();
    const p = {
      node_id: 1,
      timestamp_ms: this.uptime,
      temp_c: 24.3 + gauss() * 0.08,
      gas_ppm: 310 + gauss() * 5,
      accel_rms: 0.012 + gauss() * 0.0015,
      accel_peak: 0.045 + gauss() * 0.005,
      is_anomaly: false,
      reason: null,
    };
    if (Math.random() < 0.08) {
      p.is_anomaly = true;
      ANOMALIES[Math.floor(Math.random() * ANOMALIES.length)](p);
    }
    if (this.onmessage) this.onmessage({ data: JSON.stringify(p) });
  }

  close() {
    this.closed = true;
    clearInterval(this.timer);
  }
}
