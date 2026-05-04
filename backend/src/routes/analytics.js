const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const analyticsController = require('../controllers/analyticsController');

router.get('/congestion-trends', authenticate, analyticsController.getCongestionTrends);
router.get('/peak-hours', authenticate, analyticsController.getPeakHours);
router.get('/segment-performance', authenticate, analyticsController.getSegmentPerformance);
router.get('/incident-report', authenticate, analyticsController.getIncidentReport);

module.exports = router;
