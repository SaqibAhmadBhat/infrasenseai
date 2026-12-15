/**
 * nextgen/sensorFusion.js
 * 
 * Aggregates multi-modal data (IMU + YOLO Vision).
 * Reduces false positives via temporal memory and spatial geofencing.
 */

const { THRESHOLDS, ENABLE_FALSE_POSITIVE_REJECTION, ENABLE_SENSOR_FUSION } = require('./config');
const getDistanceInMeters = require('../utils/distance'); // Assuming generic Haversine utility

class SensorFusionEngine {
  constructor() {
    // Spatial-Temporal Memory Cache
    this.memoryCache = new Map();
  }

  // Core Fusion Logic: Weighting IMU severity and Vision confidence
  calculateFusionScore(imuVibration, visionConfidence) {
    let score = 0;
    
    // Normalize IMU (Assume max standard vibration is 100)
    let imuScore = Math.min((imuVibration / 100) * 10, 10);
    
    // Normalize Vision (0-1 => 0-10)
    let visScore = visionConfidence * 10;

    if (imuVibration > 0 && visionConfidence > 0) {
      // Synergy Bonus! If both assert a pothole, confidence skyrockets
      score = (imuScore * 0.4) + (visScore * 0.4) + 2.0;
    } else if (imuVibration > 0) {
      score = imuScore;
    } else if (visionConfidence > 0) {
      score = visScore;
    }

    return Math.min(score, 10); // Max 10.0
  }

  // Post-Processing Layer to Filter False Positives (Shadows, Water)
  rejectFalsePositives(normalizedData) {
    if (!ENABLE_FALSE_POSITIVE_REJECTION) return { valid: true };

    // E.g., Vision saw a pothole, but confidence is low and zero IMU feedback
    if (normalizedData.sensorType === 'VISION') {
      if (normalizedData.confidence < THRESHOLDS.VISION_CONF_MIN) {
        return { valid: false, reason: 'Low vision confidence. Potential shadow/water.' };
      }
    }

    if (normalizedData.sensorType === 'IMU') {
      if (normalizedData.vibration < THRESHOLDS.IMU_VIBRATION_MIN) {
        return { valid: false, reason: 'Vibration below threshold. Minor bump.' };
      }
    }

    return { valid: true };
  }

  // Entry Pipeline
  processDetection(normalizedData) {
    const fpCheck = this.rejectFalsePositives(normalizedData);
    if (!fpCheck.valid) {
      return { status: 'rejected', reason: fpCheck.reason };
    }

    // FUSION LOGIC (Simplified O(N) cache mapping for demo, use QuadTree for prod)
    if (ENABLE_SENSOR_FUSION && normalizedData.lat && normalizedData.lng) {
      // Attempt to find a recent detection from the complementary sensor type
      for (const [id, cached] of this.memoryCache.entries()) {
        const dist = getDistanceInMeters(
            normalizedData.lat, normalizedData.lng, 
            cached.lat, cached.lng
        );
        const timeDiff = Math.abs(normalizedData.timestamp - cached.timestamp);

        if (dist <= THRESHOLDS.FUSION_GEO_RADIUS_M && timeDiff <= THRESHOLDS.TEMPORAL_WINDOW_MS) {
            // MERGE
            const fusionScore = this.calculateFusionScore(
                normalizedData.vibration || cached.vibration, 
                normalizedData.confidence || cached.confidence
            );

            return {
                status: 'fused',
                fusionScore,
                lat: normalizedData.lat,
                lng: normalizedData.lng,
                mergedSources: [normalizedData.sensorType, cached.sensorType]
            };
        }
      }

      // Add to temporal cache
      this.memoryCache.set(Date.now().toString(), normalizedData);
      setTimeout(() => this.memoryCache.delete(Date.now().toString()), THRESHOLDS.TEMPORAL_WINDOW_MS);
    }

    // Unmerged / single sensor detection
    const singleScore = this.calculateFusionScore(normalizedData.vibration, normalizedData.confidence);
    return {
        status: 'accepted',
        fusionScore: singleScore,
        lat: normalizedData.lat,
        lng: normalizedData.lng,
        sensorType: normalizedData.sensorType
    };
  }
}

// Distance utility fallback if not found in codebase
module.exports = new SensorFusionEngine();
