import asyncio
import json
import websockets
import numpy as np

ESP32_WS_URL="ws://192.168.4.1:81"
ALANLAR=["temp_c","gas_ppm","accel_rms","accel_peak"]
TOPLANACAK_PAKET=90

async def main():
    veriler=[]
    async with websockets.connect(ESP32_WS_URL) as esp32:
        async for mesaj in esp32:
            paket = json.loads(mesaj)
            veriler.append([paket[alan] for alan in ALANLAR])
            print(f"{len(veriler)}/{TOPLANACAK_PAKET} paket toplandı")
            if len(veriler) >= TOPLANACAK_PAKET:
                break

    matris=np.array(veriler)
    istatistik={}
    for i, alan in enumerate(ALANLAR):
        istatistik[alan]={
            "mean":float(matris[:,i].mean()),
            "std":float(matris[:,i].std()),
        }

    with open("baseline_stats.json","w") as f:
        json.dump(istatistik,f,indent=2)

    print(json.dumps(istatistik,indent=2))

if __name__=="__main__":
    asyncio.run(main())