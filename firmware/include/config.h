#pragma once

// Pinler — ESP32-2209A-PROJE-ClassicNode/include/config.h'dan kopyalandı
// (aynı donanım pin planı, bizim düğümümüzde de aynı)

// MPU6050
#define PIN_MPU6050_SCL 22
#define PIN_MPU6050_SDA 21

// MQ2
#define PIN_MQ2_AO 34

// LM35
#define PIN_LM35_OUT 35

// I2C
#define MPU6050_I2C 0x68
#define I2C_CLOCK_RATE 400000

// MQ2 DİRENÇ BÖLÜCÜ AYARLARI
#define MQ2_DIVIDE_VALUE 2
#define MQ2_CLEAR_AIR_MV 284
#define MQ2_VC_MV 5000

// Örnekleme — bizim düğümümüze özel (mesh/hareket-eşiği sabitleri alınmadı)
#define SAMPLE_RATE_HZ 200
#define ACCEL_WINDOW_SAMPLES 100   // 200Hz * 0.5sn — RMS/Peak için kısa pencere
#define PACKET_INTERVAL_MS 2000    // paket gönderim periyodu

// WiFi Access Point
#define AP_SSID "DugumAP"
#define AP_PASSWORD "dugum1234"
#define WEBSOCKET_PORT 81

// Düğüm kimliği
#define NODE_ID 1
