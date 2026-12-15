/**
 * nextgen/workflowAutomation.js
 * 
 * Generates actionable repair tasks automatically.
 * Interfaces with legacy db directly to schedule crew deployment without human mapping.
 */

const { ENABLE_WORKFLOW_TASKS } = require('./config');

class WorkflowTaskGenerator {
  generateRepairTicket(fusedPothole, severityProfile) {
    if (!ENABLE_WORKFLOW_TASKS) return null;

    // Filter out low severity anomalies
    if (severityProfile.dispatchPriority === 'P2') {
      return { status: 'skipped', reason: 'Severity too low for active ticketing.' };
    }

    const ticket = {
      potholeId: fusedPothole.lat + '_' + fusedPothole.lng, // Generic composite key
      urgencySlaHours: severityProfile.slaRepairTargetHours,
      assignedPriority: severityProfile.dispatchPriority,
      location: {
        lat: fusedPothole.lat,
        lng: fusedPothole.lng
      },
      taskStatus: 'pending_dispatch',
      createdAt: new Date().toISOString()
    };

    // In a production system, this sends an SMS/Email to local contractors
    // and inserts into a PostGIS `repair_tasks` queue table.
    console.log(`[TICKET GENERATED] Priority: ${ticket.assignedPriority} SLA: ${ticket.urgencySlaHours}h`);
    return ticket;
  }
}

module.exports = new WorkflowTaskGenerator();
