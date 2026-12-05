# Sensör Verilerinde Anomali Tespiti — Grup 9

ESP32 düğümünden WebSocket ile gelen paketleri gösteren React arayüzü; PyWebView penceresinde masaüstü uygulaması olarak çalışır.

## Kurulum

```bash
npm install
```

## Geliştirme (tarayıcıda)

```bash
npm run dev:demo     # simülatör verisiyle, ESP32 gerekmez
npm run dev          # gerçek ESP32'ye bağlanır (.env içindeki VITE_WS_URL)
```

Tarayıcıda URL ile de ayarlanabilir: `?demo=1` veya `?ws=ws://192.168.1.50:81`.

## Masaüstü (PyWebView)

```bash
npm run build                        # dist/index.html (tek dosya, fontlar gömülü, internet gerekmez)
pip install -r python/requirements.txt
python python/main.py                # gerçek düğüm
python python/main.py --demo         # simülatör
python python/main.py --ws ws://192.168.1.50:81
```

## Beklenen paket

```json
{ "node_id": 1, "timestamp_ms": 123456, "temp_c": 24.3, "gas_ppm": 312.5,
  "accel_rms": 0.012, "accel_peak": 0.045, "is_anomaly": false, "reason": null }
```

- Sayısal alanlardan biri eksik/yanlış tipteyse paket atlanır ve konsola uyarı yazılır.
- Hangi kartın kırmızı olacağı `reason` içinde geçen alan adına göre seçilir (`gas_ppm`, `temp_c`, `accel_rms`, `accel_peak`). Firmware'de reason'a alan adını aynen yaz.

## Dosyalar

| Dosya | Ne yapar |
| --- | --- |
| `src/config.js` | WebSocket adresi, demo modu, eşik süreleri (1.5 s gecikme, 5 s kopma, 2 s yeniden bağlanma) |
| `src/hooks/useNodeStream.js` | Bağlantı, yeniden bağlanma, 30'luk tampon, bağlantı durumu |
| `src/lib/simulator.js` | Demo veri kaynağı (WebSocket ile aynı arayüz) |
| `src/lib/parsePacket.js` | Gelen JSON'un doğrulanması |
| `src/lib/anomaly.js` | reason → hangi alan anomali |
| `src/components/*` | AppBar, StatusBadge, SensorCard, PacketTable |
| `src/styles/tokens.css` | Tasarım sistemindeki renk/boşluk/font tokenları (koyu + açık tema) |
| `python/main.py` | PyWebView penceresi |

Açık tema için `index.html` içindeki `data-theme="dark"` → `"light"`.
