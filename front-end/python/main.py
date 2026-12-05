"""Düğüm Paneli — PyWebView masaüstü penceresi.

Önce arayüzü derle:   npm run build        (dist/index.html oluşur)
Sonra çalıştır:       python python/main.py
Demo verisiyle:       python python/main.py --demo
Farklı ESP32 adresi:  python python/main.py --ws ws://192.168.1.50:81

Varsayılan (--demo verilmezse) modda bu script sırasıyla: (1) bilgisayarı
ESP32'nin WiFi Access Point'ine bağlar, (2) back-end/main.py'yi arka planda
başlatır, (3) bu pencereyi açar. Pencere kapanınca backend de kapatılır.
"""
import argparse
import atexit
import functools
import http.server
import socketserver
import subprocess
import sys
import threading
import time
from pathlib import Path
from urllib.parse import urlencode

import webview  # pip install pywebview
import wifi

FROZEN = getattr(sys, "frozen", False)

if FROZEN:
    # PyInstaller --onefile: paketlenen veriler (dist/) çalışma anında
    # sys._MEIPASS altına açılır; exe'nin kendisi de (backend.exe'yi yan
    # yana bulmak için) sys.executable'ın bulunduğu klasörde durur.
    BASE = Path(sys._MEIPASS)
    EXE_DIR = Path(sys.executable).resolve().parent
else:
    BASE = Path(__file__).resolve().parent.parent
    EXE_DIR = None

ROOT = Path(__file__).resolve().parent.parent
DIST = BASE / "dist"
INDEX = DIST / "index.html"
PROJE_KOKU = ROOT.parent
BACKEND_SCRIPT = PROJE_KOKU / "back-end" / "main.py"
VENV_PYTHON = PROJE_KOKU / ".venv" / "Scripts" / "python.exe"

ESP32_SSID = "SiberGuvenlik_Grup9"
ESP32_PASSWORD = "123456789"

backend_sureci = None


def backend_baslat():
    global backend_sureci
    if FROZEN:
        backend_exe = EXE_DIR / "backend.exe"
        backend_sureci = subprocess.Popen([str(backend_exe)], cwd=str(EXE_DIR))
    else:
        python_yolu = str(VENV_PYTHON) if VENV_PYTHON.exists() else sys.executable
        backend_sureci = subprocess.Popen(
            [python_yolu, str(BACKEND_SCRIPT)],
            cwd=str(BACKEND_SCRIPT.parent),
        )
    print(f"Backend başlatıldı (PID {backend_sureci.pid}).")


def backend_durdur():
    if backend_sureci is not None and backend_sureci.poll() is None:
        print("Backend kapatılıyor...")
        backend_sureci.terminate()
        try:
            backend_sureci.wait(timeout=5)
        except subprocess.TimeoutExpired:
            backend_sureci.kill()


def start_local_server(directory: Path) -> int:
    # file://...?query birleşimi WebView2'de ERR_FILE_NOT_FOUND'a yol açtığı için
    # (query'deki "?" yol encode edilirken bozuluyor), dist/ klasörünü yerel bir
    # HTTP sunucusundan sunuyoruz; http://127.0.0.1:<port>/... ile query sorunsuz çalışır.
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(directory))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return port


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--demo", action="store_true", help="ESP32 yerine simülatör verisi kullan")
    parser.add_argument("--ws", help="WebSocket adresi, ör. ws://192.168.4.1:81")
    args = parser.parse_args()

    if not INDEX.exists():
        raise SystemExit(f"{INDEX} bulunamadı. Önce 'npm run build' çalıştır.")

    query = {}
    if args.demo:
        query["demo"] = "1"
    if args.ws:
        query["ws"] = args.ws

    if not args.demo and not args.ws:
        if wifi.baglan(ESP32_SSID, ESP32_PASSWORD):
            time.sleep(2)  # DHCP/yönlendirme tam oturması için küçük bir pay
        backend_baslat()
        atexit.register(backend_durdur)

    port = start_local_server(DIST)
    url = f"http://127.0.0.1:{port}/index.html" + ("?" + urlencode(query) if query else "")

    webview.create_window(
        title="Sensör Verilerinde Anomali Tespiti — Grup 9",
        url=url,
        width=1280,
        height=800,
        min_size=(1200, 760),
        background_color="#0a0e13",  # bg-000: açılışta beyaz flaş olmasın
    )
    try:
        webview.start()
    finally:
        backend_durdur()


if __name__ == "__main__":
    main()
