const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const alertController = require('../controllers/alertController');

router.get('/', authenticate, alertController.getAlerts);
router.get('/active', authenticate, alertController.getActiveAlerts);
router.post('/', authenticate, authorize('admin', 'operator'), alertController.createAlert);
router.put('/:id/resolve', authenticate, authorize('admin', 'operator'), alertController.resolveAlert);

module.exports = router;
