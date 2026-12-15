const db = require('../config/db');
const Pothole = require('../models/Pothole');
const SensorData = require('../models/SensorData');
const Alert = require('../models/Alert');

function bootstrapSeedIfEmpty() {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM potholes').get();
  if (existing && existing.count > 0) {
    return;
  }

  console.log('🌱 Empty database detected — seeding initial InfraSense AI telemetry...');

  const samplePotholes = [
    {
      lat: 8.7139,
      lng: 77.7567,
      severity: 'critical',
      source: 'ai_camera',
      roadName: 'Tirunelveli High Road, Palayamkottai',
      state: 'Tamil Nadu',
      district: 'Tirunelveli',
      status: 'detected',
      confidence: 0.94,
      area: 0.42,
      volume: 0.021,
      cost: 3200,
      description: 'Multi-frame YOLOv8 consensus: deep asphalt fracture along outer lane'
    },
    {
      lat: 8.7265,
      lng: 77.7082,
      severity: 'high',
      source: 'esp32_sensor',
      roadName: 'Trivandrum Road, Vannarpettai',
      state: 'Tamil Nadu',
      district: 'Tirunelveli',
      status: 'confirmed',
      confidence: 0.89,
      area: 0.28,
      volume: 0.014,
      cost: 2150,
      description: 'ESP32-VIB-01 peak acceleration spike (84.6 vibration units)'
    },
    {
      lat: 8.7312,
      lng: 77.7045,
      severity: 'medium',
      source: 'ai_camera',
      roadName: 'V.O.C. Ground Junction, Palayamkottai',
      state: 'Tamil Nadu',
      district: 'Tirunelveli',
      status: 'in_repair',
      confidence: 0.82,
      area: 0.16,
      volume: 0.008,
      cost: 1400,
      description: 'Moderate edge rutting flagged for municipal crew dispatch'
    },
    {
      lat: 8.6824,
      lng: 77.7271,
      severity: 'critical',
      source: 'esp32_sensor',
      roadName: 'Government Engineering College Approach Rd',
      state: 'Tamil Nadu',
      district: 'Tirunelveli',
      status: 'detected',
      confidence: 0.96,
      area: 0.51,
      volume: 0.0255,
      cost: 3950,
      description: 'Repeated heavy impact signature verified across 3 passes'
    },
    {
      lat: 8.7041,
      lng: 77.7418,
      severity: 'low',
      source: 'manual',
      roadName: 'South Bypass Road, Tirunelveli',
      state: 'Tamil Nadu',
      district: 'Tirunelveli',
      status: 'repaired',
      confidence: 0.78,
      area: 0.11,
      volume: 0.0055,
      cost: 950,
      description: 'Surface patching completed and verified'
    },
    {
      lat: 8.1768,
      lng: 77.4242,
      severity: 'high',
      source: 'esp32_sensor',
      roadName: 'Melasurankudy Highway, Nagercoil',
      state: 'Tamil Nadu',
      district: 'Kanniyakumari',
      status: 'detected',
      confidence: 0.87,
      area: 0.33,
      volume: 0.0165,
      cost: 2600,
      description: 'Sensor telemetry spike near junction culvert'
    }
  ];

  const createdIds = [];
  samplePotholes.forEach((p, idx) => {
    const detectedAt = new Date(Date.now() - idx * 2 * 60 * 60 * 1000).toISOString();
    const record = Pothole.create({ ...p, detectedAt });
    createdIds.push(record.id);
  });

  const devices = ['ESP32-VIB-01', 'ESP32-VIB-02'];
  devices.forEach((deviceId) => {
    for (let i = 0; i < 16; i++) {
      const vib = 25 + Math.random() * 68;
      SensorData.create({
        deviceId,
        vibrationLevel: Math.round(vib * 100) / 100,
        lat: 8.68 + Math.random() * 0.06,
        lng: 77.70 + Math.random() * 0.06,
        timestamp: new Date(Date.now() - i * 20 * 60 * 1000).toISOString(),
        potholeDetected: vib > 70
      });
    }
  });

  Alert.create({
    potholeId: createdIds[0],
    message: 'Critical pothole detected on Tirunelveli High Road, Palayamkottai',
    type: 'detection'
  });
  Alert.create({
    potholeId: createdIds[1],
    message: 'ESP32-VIB-01 confirmed high-severity vibration anomaly on Trivandrum Road',
    type: 'detection'
  });
  Alert.create({
    potholeId: createdIds[4],
    message: 'South Bypass Road surface repair verified complete',
    type: 'repair'
  });

  console.log(`✅ Seeded ${createdIds.length} potholes, 32 sensor readings, and 3 alerts`);
}

module.exports = { bootstrapSeedIfEmpty };
