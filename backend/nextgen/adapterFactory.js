/**
 * nextgen/adapterFactory.js
 * 
 * Abstract layer to ingest data from diverse edge devices.
 * Normalizes payloads from ESP32, Python AI, Mobile SDKs, and Drone feeds.
 * Ensures the Sensor Fusion engine processes a unified object payload.
 */

class AdapterFactory {
  // Parse incoming data from ESP32 IMU (vibration)
  static normalizeESP32(payload) {
    if (!payload.vibrationLevel) return null;
    return {
      sensorType: 'IMU',
      lat: payload.lat || null,
      lng: payload.lng || null,
      vibration: parseFloat(payload.vibrationLevel),
      confidence: 0,
      timestamp: payload.timestamp || Date.now(),
      rawId: payload.rawId || 'esp32_01'
    };
  }

  // Parse incoming data from Python YOLO AI (vision)
  static normalizeVision(payload) {
    if (!payload.confidence) return null;
    return {
      sensorType: 'VISION',
      lat: payload.lat || null,
      lng: payload.lng || null,
      vibration: 0,
      confidence: parseFloat(payload.confidence),
      bboxArea: (payload.bboxWidth || 0) * (payload.bboxHeight || 0),
      imageUrl: payload.imageUrl || null,
      timestamp: payload.timestamp || Date.now(),
      rawId: payload.rawId || 'camera_01'
    };
  }

  // Parse incoming data from Citizens Mobile App
  static normalizeMobile(payload) {
    return {
      sensorType: 'MOBILE',
      lat: payload.lat || null,
      lng: payload.lng || null,
      vibration: payload.accelerometerVibration ? parseFloat(payload.accelerometerVibration) : 0,
      confidence: payload.photoConfidence || 0,
      timestamp: payload.timestamp || Date.now(),
      rawId: payload.userId || 'mobile_user'
    };
  }

  // Parse future Drone/Stereo Camera feeds
  static normalizeDrone(payload) {
    return {
      sensorType: 'DRONE_VISION',
      lat: payload.lat || null,
      lng: payload.lng || null,
      vibration: 0,
      confidence: payload.depthConfidence || parseFloat(payload.confidence),
      depthMapAvailable: true,
      timestamp: payload.timestamp || Date.now(),
      rawId: payload.droneId || 'drone_01'
    };
  }
}

module.exports = AdapterFactory;
