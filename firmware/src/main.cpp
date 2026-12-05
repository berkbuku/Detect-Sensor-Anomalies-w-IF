#include <Arduino.h>
#include "config.h"
#include <Wire.h>
#include "mpu6050.h"
#include "mq2.h"
#include "lm35.h"
#include <WiFi.h>
#include <WebSocketsServer.h>
#include <ArduinoJson.h>

mpu6050 hareketSensoru(MPU6050_I2C);
lm35 sicaklikSensoru(PIN_LM35_OUT);
mq2 gazSensoru(PIN_MQ2_AO,MQ2_DIVIDE_VALUE,MQ2_CLEAR_AIR_MV,MQ2_VC_MV);
WebSocketsServer webSocket(WEBSOCKET_PORT);
unsigned long sonPaketZamani=0;



void wserr(uint8_t clientNum, WStype_t type, uint8_t* payload, size_t length){
  Serial.println("Bağlantı koptu");
}

void ivmeRmsPeakOlc(float* rms, float* peak){

MPU6050data ornekler[ACCEL_WINDOW_SAMPLES];
for(int i=0;i<ACCEL_WINDOW_SAMPLES;i++){
  hareketSensoru.readData(&ornekler[i]);
  delay(1000/SAMPLE_RATE_HZ);
}

float ortX=0.0f;
float ortY=0.0f;
float ortZ=0.0f;

for(int i=0;i<ACCEL_WINDOW_SAMPLES;i++){

ortX+=ornekler[i].x;
ortY+=ornekler[i].y;
ortZ+=ornekler[i].z;

}

ortX/=ACCEL_WINDOW_SAMPLES;
ortY/=ACCEL_WINDOW_SAMPLES;
ortZ/=ACCEL_WINDOW_SAMPLES;

float kareToplam=0.0f;
float enBuyuk=0.0f;

float bolen=hareketSensoru.dataTransformation();

for(int i=0;i<ACCEL_WINDOW_SAMPLES;i++){

float dx=(ornekler[i].x-ortX)/bolen;
float dy=(ornekler[i].y-ortY)/bolen;
float dz=(ornekler[i].z-ortZ)/bolen;

float buyukluk2=dx*dx+dy*dy+dz*dz;
kareToplam+=buyukluk2;

float buyukluk=sqrtf(buyukluk2);
if(buyukluk>enBuyuk){
  enBuyuk=buyukluk;
}
}

*rms=sqrtf(kareToplam/ACCEL_WINDOW_SAMPLES);
*peak=enBuyuk;

}

void setup() {
  Serial.begin(115200);
  Wire.begin(PIN_MPU6050_SDA,PIN_MPU6050_SCL);
  Wire.setClock(I2C_CLOCK_RATE);
  hareketSensoru.begin(Aralik::ORTACOZ);
  sicaklikSensoru.begin();
  gazSensoru.begin();

  WiFi.softAP("SiberGuvenlik_Grup9","123456789");
  Serial.println(WiFi.softAPIP());

  webSocket.begin();
  webSocket.onEvent(wserr);


}

void loop() {
  webSocket.loop();

  unsigned long simdi=millis();
  if(simdi-sonPaketZamani>=PACKET_INTERVAL_MS){
    sonPaketZamani=simdi;
    float rms,peak;
    ivmeRmsPeakOlc(&rms,&peak);

    float sicaklik=sicaklikSensoru.readTemp(8);
    float gazPpm=gazSensoru.readPpm(8);

    StaticJsonDocument<256> paket;
    paket["node_id"]=NODE_ID;
    paket["timestamp_ms"]=simdi;
    paket["temp_c"]=sicaklik;
    paket["gas_ppm"]=gazPpm;
    paket["accel_rms"]=rms;
    paket["accel_peak"]=peak;

    char buffer[256];
    size_t uzunluk =serializeJson(paket,buffer);

    webSocket.broadcastTXT(buffer,uzunluk);
    Serial.println(buffer);

  }


}
