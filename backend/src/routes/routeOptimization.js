const express = require('express');
const router = express.Router();
const routeController = require('../controllers/routeController');
const { authenticate } = require('../middleware/auth');
const { body } = require('express-validator');
const validate = require('../middleware/validate');

/**
 * @swagger
 * /routes/optimize:
 *   post:
 *     summary: Get optimized route between two points
 *     tags: [Route Optimization]
 */
router.post('/optimize', authenticate, [
  body('origin').isObject().withMessage('Origin coordinates required'),
  body('destination').isObject().withMessage('Destination coordinates required'),
  validate,
], routeController.optimizeRoute);

router.post('/alternatives', authenticate, routeController.getAlternativeRoutes);
router.get('/congestion-map', authenticate, routeController.getCongestionMap);

module.exports = router;
