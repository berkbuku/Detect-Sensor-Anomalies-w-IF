#pragma once
#include <stdint.h>

class lm35
{
private:
    
    uint8_t pin;

public:
    lm35(uint8_t pin);
    void begin();
    uint32_t readRawData(uint8_t ornekSayisi);  //mV cinsinden
    float readTemp(uint8_t ornekSayisi);
};

