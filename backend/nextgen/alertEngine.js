/**
 * nextgen/alertEngine.js
 * 
 * Replaces global naive socket broadcasts with geo-fenced push notifications.
 * Trigger alerts ONLY for high-confidence / severe detections.
 */

const { ENABLE_REALTIME_GEO_ALERTS, THRESHOLDS } = require('./config');
const getDistanceInMeters = require('../utils/distance'); 

class RealTimeAlertEngine {
  /**
   * Distributes targeted notifications rather than spraying all connected clients.
   * @param {Object} io - Socket.io live instance
   * @param {Object} activeUsers - Map of UserId -> { lat, lng, socketId }
   * @param {Object} pothole - Processed pothole payload
   */
  dispatchGeoAlerts(io, activeUsers, pothole) {
    if (!ENABLE_REALTIME_GEO_ALERTS) return;

    // Only alert on medium and above
    if (pothole.severity === 'low') return;

    const alertRadiusMeters = 5000; // Dispatch ping to users within 5km

    for (const [userId, userObj] of activeUsers.entries()) {
      if (!userObj.lat || !userObj.lng) continue;

      const dist = getDistanceInMeters(userObj.lat, userObj.lng, pothole.lat, pothole.lng);
      
      if (dist <= alertRadiusMeters) {
        // Send a targeted, personalized push notification via websocket to this user's socket room
        io.to(userObj.socketId).emit('geoAlert', {
          msg: `⚠️ Alert: ${pothole.severity.toUpperCase()} severity pothole detected ${Math.round(dist)}m away from you!`,
          distance: dist,
          severity: pothole.severity,
          lat: pothole.lat,
          lng: pothole.lng
        });
      }
    }
  }
}

module.exports = new RealTimeAlertEngine();
