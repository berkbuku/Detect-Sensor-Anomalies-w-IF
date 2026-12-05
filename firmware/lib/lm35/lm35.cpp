#include <Arduino.h>
#include "lm35.h"


static const float LM35_MV_PER_CELCIUS=10.0f;

lm35::lm35(uint8_t pin){
    this->pin=pin;
}

void lm35::begin(){

    pinMode(pin,INPUT);

}

uint32_t lm35::readRawData(uint8_t ornekSayisi){

    if(ornekSayisi==0){
        ornekSayisi=1;
    }

uint32_t toplam=0;

for(int i=0;i<ornekSayisi;i++){
    toplam+=analogReadMilliVolts(pin);
}

return toplam/ornekSayisi;

}

float lm35::readTemp(uint8_t ornekSayisi){

    return readRawData(ornekSayisi)/LM35_MV_PER_CELCIUS;

}