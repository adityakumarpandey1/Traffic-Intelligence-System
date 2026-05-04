const express = require('express');
const router = express.Router();
const trafficController = require('../controllers/trafficController');
const { authenticate, authorize } = require('../middleware/auth');

/**
 * @swagger
 * /traffic:
 *   get:
 *     summary: Get real-time traffic data
 *     tags: [Traffic]
 */
router.get('/', authenticate, trafficController.getTrafficData);
router.get('/heatmap', authenticate, trafficController.getHeatmap);
router.get('/segments', authenticate, trafficController.getSegments);
router.get('/segments/:segmentId', authenticate, trafficController.getSegmentDetail);
router.get('/segments/:segmentId/history', authenticate, trafficController.getSegmentHistory);
router.get('/incidents', authenticate, trafficController.getIncidents);
router.get('/stats/summary', authenticate, trafficController.getSummaryStats);

// Operator/Admin only
router.post('/ingest', authenticate, authorize('admin', 'operator'), trafficController.ingestData);
router.post('/incidents', authenticate, authorize('admin', 'operator'), trafficController.createIncident);

module.exports = router;
