const Alert = require('../models/Alert');

exports.getAlerts = async (req, res, next) => {
  try {
    const { limit = 50, type, severity } = req.query;
    const query = {};
    if (type) query.type = type;
    if (severity) query.severity = severity;
    const alerts = await Alert.find(query).sort({ createdAt: -1 }).limit(parseInt(limit)).lean();
    res.json(alerts);
  } catch (err) { next(err); }
};

exports.getActiveAlerts = async (req, res, next) => {
  try {
    const alerts = await Alert.find({ isActive: true }).sort({ severity: -1, createdAt: -1 }).lean();
    res.json({ alerts, count: alerts.length });
  } catch (err) { next(err); }
};

exports.createAlert = async (req, res, next) => {
  try {
    const alert = await Alert.create(req.body);
    res.status(201).json(alert);
  } catch (err) { next(err); }
};

exports.resolveAlert = async (req, res, next) => {
  try {
    const alert = await Alert.findByIdAndUpdate(
      req.params.id,
      { isActive: false, resolvedAt: new Date(), resolvedBy: req.user._id },
      { new: true }
    );
    if (!alert) return res.status(404).json({ error: 'Alert not found' });
    res.json(alert);
  } catch (err) { next(err); }
};
