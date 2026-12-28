/*
 * InfraSense AI — Non-Blocking Local Timestamped Edge Recorder
 * Optional companion hardware sketch for calibrated acceleration + GPS logging.
 *
 * Target cadence: 100 Hz (10 ms) vibration sampling + NMEA GPS logging
 * over Serial CSV before any optional cloud telemetry upload.
 *
 * Hardware:
 *   - ESP32 DevKit / S3
 *   - I2C 3-axis accelerometer (MPU6050 at 0x68, +/- 8g calibrated g_hp)
 *     or fallback analog ADC pin 34 (recorded explicitly as adc_12bit_count)
 *   - UART2 GPS (NEO-6M / NEO-M8N on RX=16, TX=17)
 */

#include <Arduino.h>
#include <Wire.h>
#include <HardwareSerial.h>

#define SAMPLE_INTERVAL_US 10000UL   // 100 Hz target non-blocking interval
#define ADC_VIB_PIN        34
#define GPS_RX_PIN         16
#define GPS_TX_PIN         17
#define SYNC_BTN_PIN       0         // BOOT button (active LOW) for start/end sync
#define SYNC_LED_PIN       2         // LED visible to mounted camera during sync pulse
#define MPU_ADDR           0x68

HardwareSerial gpsSerial(2);

static unsigned long lastSampleUs = 0;
static unsigned long sampleSeq = 0;
static unsigned long syncSeq = 0;
static unsigned long syncLedOffMs = 0;
static bool lastSyncBtn = HIGH;
static unsigned long lastSyncDebounceMs = 0;
static bool imuPresent = false;
static float hpBaselineG = 1.0f;

static unsigned long lastGpsFixMs = 0;
static char nmeaBuf[128];
static uint8_t nmeaIdx = 0;

bool initMPU6050() {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x6B);
  Wire.write(0x00);
  if (Wire.endTransmission() != 0) return false;

  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x1C);
  Wire.write(0x10); // +/- 8g -> 4096 LSB/g
  return Wire.endTransmission() == 0;
}

bool readMPU6050Z(int16_t &rawAz, float &azG) {
  Wire.beginTransmission(MPU_ADDR);
  Wire.write(0x3F);
  if (Wire.endTransmission(false) != 0) return false;
  if (Wire.requestFrom(MPU_ADDR, 2, true) != 2) return false;
  rawAz = (int16_t)((Wire.read() << 8) | Wire.read());
  azG = (float)rawAz / 4096.0f;
  return true;
}

void pollNMEA() {
  while (gpsSerial.available() > 0) {
    char c = (char)gpsSerial.read();
    if (c == '\n' || nmeaIdx >= sizeof(nmeaBuf) - 1) {
      nmeaBuf[nmeaIdx] = '\0';
      if (strncmp(nmeaBuf, "$GPRMC", 6) == 0 || strncmp(nmeaBuf, "$GNRMC", 6) == 0) {
        Serial.print("GPS_RAW,");
        Serial.print(millis());
        Serial.print(",");
        Serial.println(nmeaBuf);
        lastGpsFixMs = millis();
      }
      nmeaIdx = 0;
    } else if (c != '\r') {
      nmeaBuf[nmeaIdx++] = c;
    }
  }
}

void emitSyncMarker(const char* markerType) {
  unsigned long capMs = millis();
  digitalWrite(SYNC_LED_PIN, HIGH);
  syncLedOffMs = capMs + 250UL;
  Serial.print("SYNC,");
  Serial.print(++syncSeq);
  Serial.print(",");
  Serial.print(capMs);
  Serial.print(",");
  Serial.print(markerType);
  Serial.println(",LED_ON");
}

void pollSyncButton() {
  unsigned long nowMs = millis();
  if (syncLedOffMs > 0 && nowMs >= syncLedOffMs) {
    digitalWrite(SYNC_LED_PIN, LOW);
    syncLedOffMs = 0;
  }
  bool btn = digitalRead(SYNC_BTN_PIN);
  if (btn == LOW && lastSyncBtn == HIGH && (nowMs - lastSyncDebounceMs) > 400UL) {
    lastSyncDebounceMs = nowMs;
    emitSyncMarker("MANUAL_BUTTON");
  }
  lastSyncBtn = btn;
}

void setup() {
  Serial.begin(921600);
  pinMode(SYNC_BTN_PIN, INPUT_PULLUP);
  pinMode(SYNC_LED_PIN, OUTPUT);
  digitalWrite(SYNC_LED_PIN, LOW);

  gpsSerial.begin(9600, SERIAL_8N1, GPS_RX_PIN, GPS_TX_PIN);
  Wire.begin(21, 22);
  Wire.setClock(400000);

  imuPresent = initMPU6050();
  Serial.println("# InfraSense AI Local Recorder v1.1 (LED + Serial SYNC markers)");
  Serial.println("type,seq,capture_ms,raw_value,raw_unit,calibrated_hp_g,gps_age_ms,stream_quality");
  emitSyncMarker("START_AUTO");
  lastSampleUs = micros();
}

void loop() {
  pollSyncButton();
  pollNMEA();

  unsigned long nowUs = micros();
  if ((unsigned long)(nowUs - lastSampleUs) >= SAMPLE_INTERVAL_US) {
    unsigned long jitterUs = (nowUs - lastSampleUs) - SAMPLE_INTERVAL_US;
    lastSampleUs += SAMPLE_INTERVAL_US;
    if ((unsigned long)(nowUs - lastSampleUs) > 2 * SAMPLE_INTERVAL_US) {
      lastSampleUs = nowUs;
    }

    unsigned long capMs = millis();
    int32_t rawVal = 0;
    const char* unitStr = "adc_12bit_count";
    float hpG = NAN;
    const char* qualStr = "OK";

    if (imuPresent) {
      int16_t rawAz = 0;
      float azG = 0.0f;
      if (readMPU6050Z(rawAz, azG)) {
        rawVal = rawAz;
        unitStr = "imu_lsb_8g";
        hpBaselineG = 0.99f * hpBaselineG + 0.01f * azG;
        hpG = fabsf(azG - hpBaselineG);
        if (abs(rawAz) >= 32760) qualStr = "SATURATED";
      } else {
        qualStr = "I2C_READ_FAIL";
      }
    } else {
      rawVal = analogRead(ADC_VIB_PIN);
      if (rawVal >= 4095 || rawVal <= 0) qualStr = "SATURATED_OR_OPEN";
    }

    if (jitterUs > 3000UL && strcmp(qualStr, "OK") == 0) qualStr = "TIMING_JITTER";

    Serial.print("VIB,");
    Serial.print(++sampleSeq);
    Serial.print(",");
    Serial.print(capMs);
    Serial.print(",");
    Serial.print(rawVal);
    Serial.print(",");
    Serial.print(unitStr);
    Serial.print(",");
    if (isnan(hpG)) Serial.print("NA"); else Serial.print(hpG, 4);
    Serial.print(",");
    Serial.print(lastGpsFixMs == 0 ? 999999UL : (capMs - lastGpsFixMs));
    Serial.print(",");
    Serial.println(qualStr);
  }
}
