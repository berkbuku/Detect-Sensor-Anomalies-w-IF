# Sensör Verilerinde Anomali Tespiti — Grup 9

Siber Güvenliğe Giriş dersi projesi. ESP32 tabanlı bir sensör düğümünden gelen sıcaklık, gaz ve ivme verilerini gerçek zamanlı izleyen; kural tabanlı, istatistiksel ve makine öğrenmesi katmanlarıyla anomalileri (ani sıçrama, fiziksel sınır ihlali, zamanlama bozukluğu, sensör takılması, yavaş kayma, hiç görülmemiş kombinasyon) otomatik tespit eden masaüstü uygulaması.

**Ekip:** Berk Bükü, Mehmet Duyar — Grup 9, Birinci Öğretim

## Mimari

```
[ESP32 düğümü]              [Backend (Python)]              [Frontend]
MQ-2 · LM35 · MPU6050   →   WS client (ESP32'den okur)   →   React + PyWebView
WiFi Access Point            6 katmanlı anomali tespiti       masaüstü paneli
WebSocket server (81)        WS server (frontend'e, 8765)     canlı kartlar + anomali günlüğü
```

ESP32 kendi WiFi Access Point'ini açar ve sensör paketlerini (`node_id`, `timestamp_ms`, `temp_c`, `gas_ppm`, `accel_rms`, `accel_peak`) WebSocket üzerinden yayınlar. Backend bu ağa bağlanıp veriyi okur, aşağıdaki sırayla değerlendirir, sonucu (`is_anomaly`, `reason`) ekleyip kendi WebSocket sunucusundan frontend'e iletir.

## Anomali tespit katmanları

1. **Fiziksel sınır** — her sensörün donanımsal/datasheet aralığının dışına çıkan değerler.
2. **Zamanlama** — beklenen periyottan önce gelen paketler (olası replay/flood/arıza belirtisi).
3. **Ani değişim** — bir önceki ölçüme göre fizikî olarak mümkün olmayan hızda değişim.
4. **Takılma** — bir sensörün art arda birebir aynı değeri vermesi.
5. **Kayma (drift)** — kısa ve uzun pencere ortalamaları arasında yavaşça büyüyen fark; tek tek okumalar normal görünse de trend anormal.
6. **Kayan pencere Z-skoru + periyodik Isolation Forest** — sabit bir kalibrasyona bağlı kalmadan, son birkaç dakikanın penceresine göre istatistiksel ve çok değişkenli anomali tespiti; pencere kaydıkça model de güncellenir.

## Klasörler

| Klasör | İçerik |
|---|---|
| `firmware/` | ESP32 (PlatformIO) — sensör okuma + WiFi AP + WebSocket server |
| `back-end/` | Python — ESP32'den veri alma, 6 katmanlı tespit, frontend'e yayın |
| `front-end/` | React + PyWebView masaüstü arayüzü |
| `Sensor_Anomali_Tespiti_Grup9.pdf` | Proje önerisi |

## Çalıştırma

```powershell
# Backend
cd back-end
..\.venv\Scripts\python.exe -m pip install -r requirements.txt
..\.venv\Scripts\python.exe main.py

# Frontend (ayrı terminalde)
cd front-end
npm install
npm run build
python python/main.py
```

`front-end/python/main.py`, ESP32'nin WiFi ağına otomatik bağlanıp backend'i de arka planda kendisi başlatır — normalde ikisini ayrı ayrı çalıştırman gerekmez, backend'i manuel başlatman sadece geliştirme/hata ayıklama sırasında gerekir.

Demo verisiyle (donanım olmadan) denemek için: `python python/main.py --demo`

## Teknolojiler

ESP32Devkit_V1, MQ-2, LM35, MPU6050 · PlatformIO (Arduino framework) · Python (`websockets`, `numpy`, `scikit-learn`) · React (Vite) · PyWebView
