# Optional ESP32 Hardware Modules

> **Core survey capture uses a mounted smartphone.** An ESP32 node is optional external hardware when dedicated chassis vibration logging is desired.

Two distinct sketches live in this folder and must **not** be conflated:

1. **`esp32_local_recorder.ino` (Recommended local calibration recorder)**:
   - Targets non-blocking `100 Hz` (`SAMPLE_INTERVAL_US = 10000`) sampling over I2C (`MPU6050`, `±8g`, unit `imu_lsb_8g` -> high-pass `calibrated_hp_g`), UART NMEA GPS (`GPIO 16/17`), and visual `GPIO 2` LED + `SYNC` serial markers.
   - Outputs local CSV (`VIB`, `GPS_RAW`, `SYNC`) over `921600` baud Serial so actual cadence, saturation, and clock offset can be verified before analysis.
2. **`esp32_vibration.ino` (Legacy prototype telemetry uploader)**:
   - Uses uncalibrated `SW-420` / analog ADC pin 34 (`0–4095` raw ADC count, NOT calibrated `g`) in a `16 s` ThingSpeak HTTP loop.
   - Fill `YOUR_WIFI_SSID`, `YOUR_WIFI_PASSWORD`, and `YOUR_THINGSPEAK_WRITE_API_KEY` locally before flashing; never commit real ThingSpeak write keys.
