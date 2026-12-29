import sys

# PyInstaller ile --windowed (konsolsuz) paketlendiğinde sys.stdout/stderr None
# olur; numpy/sklearn gibi kütüphaneler import edilirken bir şey yazmaya
# çalışırsa bu None'a yazma hatasıyla sessizce çöker. Bu yüzden yönlendirmeyi
# diğer tüm import'lardan ÖNCE yapıyoruz. Geliştirme sırasında (python main.py
# ile çalıştırılırken) terminalde görünmeye devam eder.
if getattr(sys, "frozen", False):
    log_dosyasi = open("backend.log", "a", encoding="utf-8", buffering=1)
    sys.stdout = log_dosyasi
    sys.stderr = log_dosyasi

import asyncio
import websockets
import json
import time
import numpy as np
from collections import deque
from sklearn.ensemble import IsolationForest

ESP32_WS_URL="ws://192.168.4.1:81"
SERVER_PORT=8765
ALANLAR=["temp_c","gas_ppm","accel_rms","accel_peak"]
TAKILMA_ALANLARI=["temp_c","accel_rms","accel_peak"]


THRESHOLD={
    "temp_c":(-55,150),
    "gas_ppm":(0,10000),
    "accel_rms":(0,8.5),
    "accel_peak":(0,8.5),
}
MIN_TIME=1.5
MAKS_DEGISIM={
    "temp_c":2,
    "gas_ppm":200,
    "accel_rms":0.03,
    "accel_peak":0.1,
}
PENCERE_BOYUTU=60
KISA_PENCERE=15
TAKILMA_PENCERE=10
KAYMA_ESIGI={
    "temp_c":1.5,
    "gas_ppm":150,
}
Z_THRESHOLD=3.5
# Sensor gurultusunden kucuk oynamalar anomali sayilmasin diye en kucuk sapma degerleri
EN_KUCUK_SAPMA={
    "temp_c":0.3,
    "gas_ppm":50,
    "accel_rms":0.01,
    "accel_peak":0.03,
}
IF_YENIDEN_EGITIM_SIKLIGI=30
IF_PAY=0.05   # egitimdeki en aykiri noktadan bu kadar daha aykiriysa alarm

connected_clients=set()

def ani_degisim_kontrolu(paket,onceki_paket):
    for alan, maks_fark in MAKS_DEGISIM.items():
        fark=abs(paket[alan]-onceki_paket[alan])
        if fark>maks_fark:
            return f"{alan} bir öncekinden {fark:.1f} birim değişti (maks{maks_fark})"
            return None


def threshold_check(paket):
    for alan,(minimum,maksimum) in THRESHOLD.items():
        deger=paket[alan]
        if not (minimum<=deger<=maksimum):
            return f"{alan}={deger} sensör limitlerinin dışında ({minimum}-{maksimum})"
            return None

def takilma_kontrolu(paket,gecmis):
    if len(gecmis)<TAKILMA_PENCERE-1:
        return None
    onceki_degerler=list(gecmis)[-(TAKILMA_PENCERE-1):]
    for alan in TAKILMA_ALANLARI:
        degerler=[p[alan] for p in onceki_degerler]+[paket[alan]]
        if len(set(degerler))==1:
            return f"{alan} son {TAKILMA_PENCERE} pakettir aynı değeri ({paket[alan]}) veriyor, sensör takılmış olabilir"
    return None

def kayma_kontrolu(gecmis):
    if len(gecmis)<PENCERE_BOYUTU:
        return None
    for alan,esik in KAYMA_ESIGI.items():
        tum_degerler=[p[alan]for p in gecmis]
        # ortanca: birkac paketlik sicramalar sonucu surukleyip uzun sure alarm verdirmez
        uzun_ort=np.median(tum_degerler)
        kisa_ort=np.median(tum_degerler[-KISA_PENCERE:])
        fark=abs(kisa_ort-uzun_ort)
        if fark>esik:
            return f"{alan} yavaşça kayıyor: kısa pencere ort {kisa_ort:.1f}, uzun pencere ort {uzun_ort:.1f}"
    return None

def z_score_check(paket,gecmis):
    if len(gecmis)< PENCERE_BOYUTU:
        return None
    for alan in ALANLAR:
        degerler=np.array([p[alan] for p in gecmis])
        # dayanikli z-skoru: ortanca ve MAD (Iglewicz ve Hoaglin)
        ortanca=np.median(degerler)
        mad=np.median(np.abs(degerler-ortanca))
        sapma=max(1.4826*mad, EN_KUCUK_SAPMA[alan])
        z=abs(paket[alan]-ortanca)/sapma
        if z>Z_THRESHOLD:
            return f"{alan} z-skoru {z:.1f} (eşik {Z_THRESHOLD}), pencere ortancasından çok uzak"
    return None


def ozellik_vektoru(paket):
    return [paket["temp_c"], paket["gas_ppm"], paket["accel_rms"], paket["accel_peak"]]

def train_model(gecmis):
    X=np.array([ozellik_vektoru(p) for p in gecmis])
    model=IsolationForest(contamination=0.05,random_state=42)
    model.fit(X)
    model.alarm_esigi=model.score_samples(X).min()-IF_PAY
    return model

async def manage_client(websocket):
    connected_clients.add(websocket)
    print(f"Arayüz bağlandı, toplam istemci: {len(connected_clients)}")
    try:
        async for _ in websocket:
            pass
    finally:
        connected_clients.discard(websocket)
        print(f"Arayüz ayrıldı, toplam istemci: {len(connected_clients)}")


async def publish_frontend(paket):
    if not connected_clients:
        return
    mesaj=json.dumps(paket)
    await asyncio.gather(
        *(ws.send(mesaj) for ws in connected_clients),
        return_exceptions=True
    )
    

async def listen_esp32():

    onceki_paket=None
    son_paket_zamani=None
    gecmis=deque(maxlen=PENCERE_BOYUTU)
    if_model=None
    paket_sayaci=0

    async with websockets.connect(ESP32_WS_URL) as esp32:
        async for mesaj in esp32:
            paket=json.loads(mesaj)
            paket_sayaci+=1
            
            sebep=threshold_check(paket)

            simdi=time.monotonic()
            if sebep is None and son_paket_zamani is not None:
                gecen_sure=simdi-son_paket_zamani
                if gecen_sure<MIN_TIME:
                    sebep=f"paket{gecen_sure:.2f}s önce gelen paketten sonra geldi, beklenenden çok hızlı"
            son_paket_zamani=simdi

            if sebep is None and onceki_paket is not None:
                sebep=ani_degisim_kontrolu(paket,onceki_paket)
            onceki_paket=paket

            if sebep is None:
                sebep=takilma_kontrolu(paket,gecmis)

            if sebep is None:
                sebep=kayma_kontrolu(gecmis)

            if sebep is None:
                sebep=z_score_check(paket,gecmis)

            vektor = ozellik_vektoru(paket)

            if len(gecmis)>=PENCERE_BOYUTU and paket_sayaci % IF_YENIDEN_EGITIM_SIKLIGI==0:
                if_model=train_model(gecmis)

            if sebep is None and if_model is not None:
                if if_model.score_samples([vektor])[0]<if_model.alarm_esigi:
                    sebep="Isolation Forest: ölçümler tek tek normal ama kombinasyon hiç görülmemiş"

            gecmis.append(paket)

            paket["is_anomaly"]=sebep is not None
            paket["reason"]=sebep

            await publish_frontend(paket)

            if sebep:
                print(f"ANOMALİ: {sebep}")
            else:
                print(f"normal: {paket}")
            
            


async def main():
    server=await websockets.serve(manage_client,"localhost",SERVER_PORT)
    print(f"Frontend için WebSocket server hazır: ws://localhost:{SERVER_PORT}")
    await listen_esp32()

            

if __name__ == "__main__":
    asyncio.run(main())