#pragma once
#include <stdint.h>
#include <Wire.h>


enum class I2CStatus{
    I2CSUCCESS =0,
    I2CBUFFEROVERFLOW=1,
    I2CNOTRESPONSE=2,
    I2CREJECTDATA=3,
    I2COTHERERR=4,
    I2CTIMEOUT=5,
    ITSNOTMPU6050=6,
    I2CREADSHUT=7,
};

struct MPU6050data
{
    int16_t x;
    int16_t y;
    int16_t z;
};

enum class Aralik{
    COKYUKSEKCOZ=0, //2g
    YUKSEKCOZ=1,  //4g
    ORTACOZ=2,  //8g
    DUSUKCOZ=3, //16g
};

class mpu6050
{
private:
    uint8_t adres;
    Aralik aralik;
    I2CStatus writeRegister(uint8_t reg,uint8_t deger);
    I2CStatus readRegister(uint8_t reg, uint8_t* buffer,uint8_t adet);

public:
 
    mpu6050(uint8_t adres);
    
    I2CStatus begin(Aralik aralik);

    I2CStatus whoAmI(uint8_t* kimlik);

    I2CStatus readData(MPU6050data* veri);

    float dataTransformation() const;

    I2CStatus enableMotion(uint8_t esik,uint8_t sure);

    I2CStatus readIntStatus(uint8_t* durum);
    
};

