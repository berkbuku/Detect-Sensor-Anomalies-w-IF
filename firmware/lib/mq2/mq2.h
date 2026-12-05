#pragma once
#include <stdint.h>



class mq2
{
private:

    uint8_t pin;
    float bolucuOrani;
    float temizHavaMv;
    float vcMv;

public:

    mq2(uint8_t pin,float bolucuOrani,float temizHavaMv, float vcMv);
    void begin();
    uint32_t readRawData(uint8_t ornekSayisi);
    float readRawDatawithDivider(uint8_t ornekSayisi); //ham veriyi direnç bölücü oranı ile çarpıp gerçek ham veriyi elde edicez.
    float readRatio(uint8_t ornekSayisi);
    float readPpm(uint8_t ornekSayisi);
 
};

