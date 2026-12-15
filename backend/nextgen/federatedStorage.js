/**
 * nextgen/federatedStorage.js
 * 
 * Prepares edge data for Federated Learning pipelines.
 * Strips PII (Personally Identifiable Information) and stores anonymized 
 * metadata (vibration matrices, bounded box data, GPS hashes) locally or in cloud.
 */

const { ENABLE_FEDERATED_LOGGING } = require('./config');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

class FederatedDataStorage {
  constructor() {
    this.buffer = [];
    this.logPath = path.join(__dirname, '..', 'ml_dataset_buffer.jsonl');
  }

  // Anonymizes sensitive location streams
  _hashGeohash(lat, lng) {
    if (typeof lat !== 'number' || typeof lng !== 'number' || Number.isNaN(lat) || Number.isNaN(lng)) {
      return 'unknown';
    }
    const salt = 'smart_city_salt_2026';
    return crypto.createHash('sha256').update(`${lat.toFixed(3)}_${lng.toFixed(3)}_${salt}`).digest('hex').substring(0, 10);
  }

  logDetection(fusedPothole, severityProfile) {
    if (!ENABLE_FEDERATED_LOGGING) return;

    // Scrape all PII, keep strictly what the ML team needs to improve the model
    const mlEntry = {
      fusedId: crypto.randomUUID(),
      timestamp: Date.now(),
      locationHash: this._hashGeohash(fusedPothole.lat, fusedPothole.lng), // Privacy preserved localized area
      rawSensors: fusedPothole.mergedSources || [fusedPothole.sensorType],
      fusedScore: severityProfile.fusedScore,
      groundTruthVerified: false // Needs human review to flip
    };

    this.buffer.push(mlEntry);

    // Flush to disk every 10 items (mocking a pub/sub or batch ingestion to S3)
    if (this.buffer.length >= 10) {
      this._flush();
    }
  }

  _flush() {
    try {
      const data = this.buffer.map(entry => JSON.stringify(entry)).join('\n') + '\n';
      fs.appendFileSync(this.logPath, data);
      this.buffer = [];
      console.log(`[FEDERATED DATA] Dumped batch of detections to local ML dataset storage.`);
    } catch (e) {
        console.error('Federated Logging failed:', e);
    }
  }
}

module.exports = new FederatedDataStorage();
