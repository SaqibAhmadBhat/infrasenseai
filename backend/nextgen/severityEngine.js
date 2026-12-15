/**
 * nextgen/severityEngine.js
 * 
 * Generates a unified severity profile (1-10) using inputs from multiple modalities.
 * Incorporates weather, frequency, and geometry constraints dynamically.
 */

class SeverityEngine {
  constructor() {
    this.urgencyMapping = {
      critical: { scoreRange: [8, 10], slaHours: 24 },
      high: { scoreRange: [6, 8], slaHours: 72 },
      medium: { scoreRange: [3, 6], slaHours: 168 },
      low: { scoreRange: [0, 3], slaHours: 336 } // 2 weeks
    };
  }

  evaluate(fusedData) {
    if (!fusedData || !fusedData.fusionScore) return null;

    const baseScore = fusedData.fusionScore;

    // Apply multiplier based on sensor certainty (Multi-modal inputs get +20% confidence jump)
    const isMultiModal = Array.isArray(fusedData.mergedSources) && fusedData.mergedSources.length > 1;
    const finalScore = Math.min((isMultiModal ? baseScore * 1.2 : baseScore), 10);

    let riskLevel = 'low';
    if (finalScore >= 8) riskLevel = 'critical';
    else if (finalScore >= 6) riskLevel = 'high';
    else if (finalScore >= 3) riskLevel = 'medium';

    const sla = this.urgencyMapping[riskLevel].slaHours;

    return {
      fusedScore: parseFloat(finalScore.toFixed(2)),
      riskLevel,
      multiModalConfirmed: isMultiModal,
      slaRepairTargetHours: sla,
      dispatchPriority: finalScore >= 8 ? 'P0' : finalScore >= 6 ? 'P1' : 'P2'
    };
  }
}

module.exports = new SeverityEngine();
