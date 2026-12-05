#include <Arduino.h>
#include "mq2.h"

static const float MQ2_a=574.25f; // MQ2 Datasheetteki Rs/R0 log-log grafiğin eğri ölçeği.
static const float MQ2_b=-2.222f; // eğrinin eğimi
static const float MQ2_ClearAirRatio=9.83f;

mq2::mq2(uint8_t pin,float bolucuOrani,float temizHavaMv,float vcMv){

    this->pin=pin;
    this->bolucuOrani=bolucuOrani;
    this->temizHavaMv=temizHavaMv;
    this->vcMv=vcMv;

}

void mq2::begin(){

    pinMode(pin,INPUT);

}

uint32_t mq2::readRawData(uint8_t ornekSayisi){

    if(ornekSayisi==0){
        ornekSayisi=1;
    }

    uint32_t toplam=0;

    for(int i=0;i<ornekSayisi;i++){
        toplam+=analogReadMilliVolts(pin);
    }

    return toplam/ornekSayisi;

}

float mq2::readRawDatawithDivider(uint8_t ornekSayisi){
    return readRawData(ornekSayisi)*bolucuOrani;
}

float mq2::readRatio(uint8_t ornekSayisi){

    float v=readRawDatawithDivider(ornekSayisi);

    if(v<=temizHavaMv){
        return MQ2_ClearAirRatio;
    }

    return MQ2_ClearAirRatio*((vcMv-v)/v)/((vcMv-temizHavaMv)/temizHavaMv);

}

float mq2::readPpm(uint8_t ornekSayisi){

    float ratio= readRatio(ornekSayisi);
    return powf(ratio,MQ2_b)*MQ2_a;

}