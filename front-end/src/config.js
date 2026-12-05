// Tüm ayarlar tek yerde.
// URL ile ezilebilir: index.html?ws=ws://192.168.1.50:81  veya  index.html?demo=1
const params = new URLSearchParams(window.location.search);

export const WS_URL = params.get('ws') || import.meta.env.VITE_WS_URL || 'ws://192.168.4.1:81';
export const DEMO = params.has('demo') ? params.get('demo') !== '0' : import.meta.env.VITE_DEMO === '1';

export const BUFFER_SIZE = 30;        // tabloda tutulacak paket sayısı
export const STALE_WARN_MS = 1500;    // bu süreden eski son paket → "Veri Gecikiyor"
export const STALE_LOST_MS = 5000;    // bu süreden eski son paket → "Bağlantı Yok"
export const RECONNECT_MS = 2000;     // bağlantı koparsa yeniden deneme aralığı
export const AGE_TICK_MS = 250;       // paket gelmese de durumu yeniden hesaplama aralığı
