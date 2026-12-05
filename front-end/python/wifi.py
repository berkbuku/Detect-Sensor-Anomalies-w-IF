"""Windows'ta `netsh wlan` ile ESP32'nin Access Point'ine otomatik bağlanma.

Sadece Windows'ta çalışır. Profil yoksa oluşturur (SSID+şifre), sonra bağlanır,
bağlantının gerçekten kurulduğunu birkaç saniye boyunca yoklayarak doğrular.
"""
import subprocess
import tempfile
import os
import time

PROFILE_XML = """<?xml version="1.0"?>
<WLANProfile xmlns="http://www.microsoft.com/networking/WLAN/profile/v1">
    <name>{ssid}</name>
    <SSIDConfig>
        <SSID>
            <name>{ssid}</name>
        </SSID>
    </SSIDConfig>
    <connectionType>ESS</connectionType>
    <connectionMode>manual</connectionMode>
    <MSM>
        <security>
            <authEncryption>
                <authentication>WPA2PSK</authentication>
                <encryption>AES</encryption>
                <useOneX>false</useOneX>
            </authEncryption>
            <sharedKey>
                <keyType>passPhrase</keyType>
                <protected>false</protected>
                <keyMaterial>{password}</keyMaterial>
            </sharedKey>
        </security>
    </MSM>
</WLANProfile>
"""


def _calistir(komut):
    return subprocess.run(komut, capture_output=True, text=True, encoding="oem", errors="ignore")


def su_an_baglimi(ssid: str) -> bool:
    sonuc = _calistir(["netsh", "wlan", "show", "interfaces"])
    return f"SSID" in sonuc.stdout and ssid in sonuc.stdout and "State" in sonuc.stdout and "connected" in sonuc.stdout.lower()


def profil_olustur(ssid: str, password: str) -> bool:
    xml = PROFILE_XML.format(ssid=ssid, password=password)
    with tempfile.NamedTemporaryFile(mode="w", suffix=".xml", delete=False, encoding="utf-8") as f:
        f.write(xml)
        yol = f.name
    try:
        sonuc = _calistir(["netsh", "wlan", "add", "profile", f"filename={yol}"])
        return sonuc.returncode == 0
    finally:
        os.unlink(yol)


def baglan(ssid: str, password: str, zaman_asimi_s: float = 15.0) -> bool:
    """ESP32'nin AP'sine bağlanmayı dener. Başarılıysa True, olmazsa False döner
    (program durdurulmaz, sadece bağlanamadığı bildirilir)."""
    if su_an_baglimi(ssid):
        print(f"WiFi: zaten '{ssid}' ağına bağlı.")
        return True

    print(f"WiFi: '{ssid}' ağına bağlanılıyor...")
    if not profil_olustur(ssid, password):
        print(f"WiFi: '{ssid}' için profil oluşturulamadı.")
        return False

    _calistir(["netsh", "wlan", "connect", f"name={ssid}"])

    baslangic = time.monotonic()
    while time.monotonic() - baslangic < zaman_asimi_s:
        if su_an_baglimi(ssid):
            print(f"WiFi: '{ssid}' ağına bağlanıldı.")
            return True
        time.sleep(1)

    print(f"WiFi: '{ssid}' ağına {zaman_asimi_s:.0f} saniyede bağlanılamadı (düğüm açık mı?).")
    return False
