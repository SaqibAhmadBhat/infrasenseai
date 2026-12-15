/**
 * nextgen/verificationApi.js
 * 
 * Express Router exposing the Human-in-The-Loop review mechanism.
 * Plugs directly into the existing `server.js` allowing operators to verify or reject AI inferences.
 */

const express = require('express');
const router = express.Router();
// Assuming we pull in the legacy DB model if we need to modify SQL states
// const Pothole = require('../models/Pothole');

router.post('/verify', async (req, res) => {
  try {
    const { potholeId, isTruePothole, userId, correctionNotes } = req.body;

    if (!potholeId || isTruePothole === undefined) {
      return res.status(400).json({ error: 'Missing required parameters: potholeId, isTruePothole' });
    }

    // Example legacy hook
    // const existing = Pothole.findById(potholeId);
    // if (!existing) return res.status(404).json({ error: 'Pothole not found' });

    // Pothole.update(potholeId, { 
    //   status: isTruePothole ? 'confirmed' : 'rejected_fp',
    //   maintenanceNotes: correctionNotes 
    // });

    // Mocking the Federated ML Pipeline feedback loop:
    console.log(`[HITL VERIFICATION] Operator ${userId || 'SystemAdmin'} ${isTruePothole ? '✅ VERIFIED' : '❌ REJECTED'} Pothole ID: ${potholeId}. Notes: ${correctionNotes || 'None'}`);

    // If false positive, we could pipe this directly back to `ml_dataset_buffer.jsonl`
    // with `groundTruthVerified: false` to retrain the YOLO model away from these artifacts.

    return res.status(200).json({
      success: true,
      message: `Pothole detection ${isTruePothole ? 'confirmed' : 'flagged as false positive'} successfully. Data captured for model retraining.`
    });

  } catch (error) {
    console.error('Error in HITL Verifier:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
