#include "mpu6050.h"
#include <Arduino.h>

static const uint8_t MPU6050_REG_ACCEL_CONFIG=0x1C;  // ölçeklendirme aralığını vereceğimiz register örn. 2g 4g 8g 16g
static const uint8_t MPU6050_KIMLIK=0x68;  // olması gereken sensör kimliği
static const uint8_t MPU6050_REG_WHO_AM_I=0x75; //sensör kimliğinin kayıtlı olduğu register
static const uint8_t MPU6050_REG_START=0x6B;  //Çalışmaya başlaması için güç yönetim registerı bu register'a 0x01 vericez
static const uint8_t MPU6050_REG_DATA=0x3B;  // data registerının başlangıç adresi 6 bayt okunacak xH-xL-yH-yL-zH-zL
static const uint8_t MPU6050_REG_MOT_THR=0x1F; // threshold hareket eşiği
static const uint8_t MPU6050_REG_MOT_DUR=0x20; // duration süre
static const uint8_t MPU6050_REG_INT_ENABLE=0x38; // hangi olaylar interrupt pinini tetikleyecek
static const uint8_t MPU6050_REG_INT_STATUS=0x3A; // neden tetiklendiğini görebileceğimiz register

// REGİSTERLARA YAZILACAK DEĞERLER
static const uint8_t MPU6050_MOT_EN=0x40; // Interruptı aktif etme biti
static const uint8_t MPU6050_HPF_5HZ=0x01; // ACCEL CONF BİT 2-0: high-pass filtre 5hz

mpu6050::mpu6050(uint8_t adres){

this->adres=adres;
this-> aralik=Aralik::COKYUKSEKCOZ;

}

I2CStatus mpu6050::whoAmI(uint8_t* kimlik){

Wire.beginTransmission(adres);
Wire.write(MPU6050_REG_WHO_AM_I);
uint8_t sonuc= Wire.endTransmission(false);

if(sonuc!=0){
    return (I2CStatus)sonuc;
}



if(Wire.requestFrom(adres,1)!=1){
    return I2CStatus::I2CREADSHUT;
}

*kimlik=Wire.read();

if(*kimlik!=MPU6050_KIMLIK){
    return I2CStatus::ITSNOTMPU6050;
}


return I2CStatus::I2CSUCCESS;
    
}

I2CStatus mpu6050::writeRegister(uint8_t reg,uint8_t deger){

    Wire.beginTransmission(adres);
    Wire.write(reg);
    Wire.write(deger);
    uint8_t sonuc=Wire.endTransmission();

    if(sonuc!=0){
        return (I2CStatus)sonuc;
    }

    return I2CStatus::I2CSUCCESS;
}

I2CStatus mpu6050::readRegister(uint8_t reg, uint8_t* buffer,uint8_t adet){

Wire.beginTransmission(adres);
Wire.write(reg);

uint8_t sonuc=Wire.endTransmission(false);

if(sonuc!=0){
    return (I2CStatus)sonuc;
}


uint8_t okunan=Wire.requestFrom(adres,adet);

if(okunan!=adet){
    return I2CStatus::I2CREADSHUT;
}

Wire.readBytes(buffer,adet);

return I2CStatus::I2CSUCCESS;

}

I2CStatus mpu6050::begin(Aralik aralik){

uint8_t kimlik;
I2CStatus durum=whoAmI(&kimlik);

if(durum!=I2CStatus::I2CSUCCESS){
    return durum;
}

durum=writeRegister(MPU6050_REG_START,0x01);

if(durum!=I2CStatus::I2CSUCCESS){
    return durum;
}

vTaskDelay(pdMS_TO_TICKS(10));

durum=writeRegister(MPU6050_REG_ACCEL_CONFIG,(uint8_t)aralik<<3);

if(durum!= I2CStatus::I2CSUCCESS){
    return durum;
}

this->aralik=aralik;

return I2CStatus::I2CSUCCESS;

}


I2CStatus mpu6050::readData(MPU6050data* veri){
    uint8_t xyz[6];
   
    I2CStatus durum=readRegister(MPU6050_REG_DATA,xyz,6);

    if(durum!=I2CStatus::I2CSUCCESS){
        return durum;
    }

    veri->x=(int16_t)((xyz[0]<<8) | xyz[1]);
    veri->y=(int16_t)((xyz[2]<<8)|xyz[3]);
    veri->z=(int16_t)((xyz[4]<<8)|xyz[5]);

    return I2CStatus::I2CSUCCESS;
}

float mpu6050::dataTransformation()const{

return 16384.0f / (1 << (uint8_t)aralik);
}

I2CStatus mpu6050::enableMotion(uint8_t esik,uint8_t sure){

    I2CStatus durum = writeRegister(MPU6050_REG_ACCEL_CONFIG,(uint8_t)aralik<<3 | MPU6050_HPF_5HZ);

    if(durum!=I2CStatus::I2CSUCCESS){
        return durum;
    }

    durum= writeRegister(MPU6050_REG_MOT_THR,esik);

     if(durum!=I2CStatus::I2CSUCCESS){
        return durum;
    }

    durum = writeRegister(MPU6050_REG_MOT_DUR,sure);
    
     if(durum!=I2CStatus::I2CSUCCESS){
        return durum;
    }

    durum = writeRegister(MPU6050_REG_INT_ENABLE,MPU6050_MOT_EN);

     if(durum!=I2CStatus::I2CSUCCESS){
        return durum;
    }

    return I2CStatus::I2CSUCCESS;
}

I2CStatus mpu6050::readIntStatus(uint8_t* durum){

return readRegister(MPU6050_REG_INT_STATUS,durum,1);

}