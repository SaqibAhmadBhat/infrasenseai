/**
 * nextgen/config.js
 * Feature flags for safe, progressive deployment of next-gen smart city modules.
 * These flags allow hot-swapping routing logic without restarting the server.
 */

module.exports = {
  // Global kill switch for the new pipeline (Shadow Mode active)
  ENABLE_NEXTGEN_PIPELINE: process.env.ENABLE_NEXTGEN_PIPELINE !== 'false', // Default true

  // Feature specific toggles
  ENABLE_SENSOR_FUSION: true,
  ENABLE_FALSE_POSITIVE_REJECTION: true,
  ENABLE_REALTIME_GEO_ALERTS: false, // Default off until strictly tested
  ENABLE_WORKFLOW_TASKS: true,
  ENABLE_FEDERATED_LOGGING: true,

  // Configuration thresholds
  THRESHOLDS: {
    VISION_CONF_MIN: 0.65,
    IMU_VIBRATION_MIN: 20.0,
    FUSION_GEO_RADIUS_M: 15,    // Distance to merge IMU + Vision
    TEMPORAL_WINDOW_MS: 5000,   // Max time diff to merge sensors
    FALSE_POSITIVE_COOLDOWN: 1000 * 60 * 60 * 2 // 2 hours
  }
};
