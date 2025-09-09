import fs from 'fs';
import path from 'path';

// Valid service keys and statuses
const VALID_SERVICES = [
  'scraperAcquisition',
  'scraperQuality', 
  'backendHealth',
  'backendPerformance',
  'frontendStability',
  'frontendConnectivity'
];

const VALID_STATUSES = ['green', 'red'];

export default function handler(request, response) {
  // Enable CORS for dashboard updates
  response.setHeader('Access-Control-Allow-Origin', '*');
  response.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  response.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (request.method === 'OPTIONS') {
    return response.status(200).end();
  }

  if (request.method !== 'POST') {
    return response.status(405).json({ 
      error: 'Method Not Allowed',
      message: 'Only POST requests are accepted'
    });
  }

  try {
    const { service, status, source } = request.body;

    // Validate required fields
    if (!service || !status) {
      return response.status(400).json({
        error: 'Bad Request',
        message: 'Missing required fields: service and status'
      });
    }

    // Validate service name
    if (!VALID_SERVICES.includes(service)) {
      return response.status(400).json({
        error: 'Invalid Service',
        message: `Service must be one of: ${VALID_SERVICES.join(', ')}`
      });
    }

    // Validate status
    if (!VALID_STATUSES.includes(status)) {
      return response.status(400).json({
        error: 'Invalid Status',
        message: `Status must be one of: ${VALID_STATUSES.join(', ')}`
      });
    }

    // Read current status
    const statusPath = path.join(process.cwd(), 'status.json');
    let currentStatus = {};
    
    try {
      const statusData = fs.readFileSync(statusPath, 'utf8');
      currentStatus = JSON.parse(statusData);
    } catch (error) {
      // If file doesn't exist or is invalid, start with default status
      currentStatus = {
        scraperAcquisition: 'green',
        scraperQuality: 'green',
        backendHealth: 'green',
        backendPerformance: 'green',
        frontendStability: 'green',
        frontendConnectivity: 'green'
      };
    }

    // Update the specific service status
    currentStatus[service] = status;

    // Write updated status back to file
    fs.writeFileSync(statusPath, JSON.stringify(currentStatus, null, 2));

    // Log the update for debugging
    console.log(`Status updated: ${service} -> ${status}${source ? ` (from ${source})` : ''}`);

    // Return success response
    response.status(200).json({
      message: 'Status updated successfully',
      service,
      status,
      timestamp: new Date().toISOString(),
      currentStatus
    });

  } catch (error) {
    console.error('Error updating status:', error);
    response.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to update status'
    });
  }
}
