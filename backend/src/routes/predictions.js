const express = require('express');
const router = express.Router();
const predictionController = require('../controllers/predictionController');
const { authenticate } = require('../middleware/auth');

router.get('/', authenticate, predictionController.getPredictions);
router.get('/segment/:segmentId', authenticate, predictionController.getSegmentPrediction);
router.post('/generate', authenticate, predictionController.generatePrediction);
router.get('/accuracy', authenticate, predictionController.getModelAccuracy);

module.exports = router;
