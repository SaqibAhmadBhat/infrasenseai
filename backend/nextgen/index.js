/**
 * nextgen/index.js
 * 
 * Facade Entrypoint for the Next-Gen Intelligence Pipeline.
 * Provides a single clean method for the legacy `server.js` or `thingspeakService.js` to dispatch to.
 */

const config = require('./config');
const AdapterFactory = require('./adapterFactory');
const SensorFusion = require('./sensorFusion');
const SeverityEngine = require('./severityEngine');
const AlertEngine = require('./alertEngine');
const WorkflowTasks = require('./workflowAutomation');
const FederatedStorage = require('./federatedStorage');
const VerificationRouter = require('./verificationApi');

class IntelligenceCore {
    constructor() {
        this.config = config;
        this.router = VerificationRouter; // Mountable in Express
    }

    /**
     * Drop-in replacement hook for existing codebases.
     * Takes raw payload from any source, runs it through the whole intelligence ladder.
     */
    processIncomingDetection(sourceType, rawPayload, ioInstance, activeSocketUsers = new Map()) {
        if (!config.ENABLE_NEXTGEN_PIPELINE) {
            // Failsafe escape. System acts as if module doesn't exist.
            return { skipped: true, reason: 'NextGen Pipeline Disabled via Config' };
        }

        // 1. Adapter Normalization
        let normalized = null;
        switch (sourceType.toUpperCase()) {
            case 'ESP32': normalized = AdapterFactory.normalizeESP32(rawPayload); break;
            case 'VISION': normalized = AdapterFactory.normalizeVision(rawPayload); break;
            case 'MOBILE': normalized = AdapterFactory.normalizeMobile(rawPayload); break;
            case 'DRONE': normalized = AdapterFactory.normalizeDrone(rawPayload); break;
            default: return { skipped: true, reason: 'Unknown Source Type' };
        }

        if (!normalized) return { skipped: true, reason: 'Adapter Failed to parse payload' };

        // 2. Fusion & False Positive Filter
        const fusionResult = SensorFusion.processDetection(normalized);
        if (fusionResult.status === 'rejected') {
            console.warn(`[REJECTED] Detection flagged as false positive: ${fusionResult.reason}`);
            return fusionResult;
        }

        // 3. Severity Scoring
        const severityProfile = SeverityEngine.evaluate(fusionResult);

        // 4. Federated Data Logging
        FederatedStorage.logDetection(fusionResult, severityProfile);

        // 5. Automated Ticketing
        const repairTicket = WorkflowTasks.generateRepairTicket(fusionResult, severityProfile);

        // 6. Targeted Geo-Fencing
        // Passes to the live Socket.IO connection object to route properly to UI instances.
        if (ioInstance && activeSocketUsers.size > 0) {
            // Need a fully formed Mock Pothole object to match legacy
            const legacyPotholeMock = {
                lat: fusionResult.lat,
                lng: fusionResult.lng,
                severity: severityProfile.riskLevel
            };
            AlertEngine.dispatchGeoAlerts(ioInstance, activeSocketUsers, legacyPotholeMock);
        }

        console.log(`[NEXTGEN CORE] Processed ${sourceType} input. Status: ${fusionResult.status}. Severity: ${severityProfile.riskLevel}.`);
        
        return {
            valid: true,
            fusion: fusionResult,
            severity: severityProfile,
            ticket: repairTicket
        };
    }
}

module.exports = new IntelligenceCore();
