const Traffic = require('../models/Traffic');
const { cacheGet, cacheSet } = require('../config/redis');

exports.getCongestionTrends = async (req, res, next) => {
  try {
    const { days = 7, segmentId } = req.query;
    const cacheKey = `analytics:trends:${days}:${segmentId || 'all'}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json(cached);

    const since = new Date(Date.now() - parseInt(days) * 86400 * 1000);
    const matchStage = { timestamp: { $gte: since } };
    if (segmentId) matchStage.segmentId = segmentId;

    const trends = await Traffic.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            date: { $dateToString: { format: '%Y-%m-%d', date: '$timestamp' } },
            hour: { $hour: '$timestamp' },
          },
          avgDensity: { $avg: '$metrics.density' },
          avgSpeed: { $avg: '$metrics.speed' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1, '_id.hour': 1 } },
    ]);

    const result = { trends, days: parseInt(days) };
    await cacheSet(cacheKey, result, 1800);
    res.json(result);
  } catch (err) { next(err); }
};

exports.getPeakHours = async (req, res, next) => {
  try {
    const cached = await cacheGet('analytics:peak-hours');
    if (cached) return res.json(cached);

    const peakHours = await Traffic.aggregate([
      { $match: { timestamp: { $gte: new Date(Date.now() - 30 * 86400 * 1000) } } },
      {
        $group: {
          _id: { hour: { $hour: '$timestamp' }, dow: { $dayOfWeek: '$timestamp' } },
          avgDensity: { $avg: '$metrics.density' },
          avgSpeed: { $avg: '$metrics.speed' },
          samples: { $sum: 1 },
        },
      },
      { $sort: { avgDensity: -1 } },
    ]);

    await cacheSet('analytics:peak-hours', peakHours, 3600);
    res.json(peakHours);
  } catch (err) { next(err); }
};

exports.getSegmentPerformance = async (req, res, next) => {
  try {
    const performance = await Traffic.aggregate([
      { $match: { timestamp: { $gte: new Date(Date.now() - 7 * 86400 * 1000) } } },
      {
        $group: {
          _id: '$segmentId',
          avgDensity: { $avg: '$metrics.density' },
          avgSpeed: { $avg: '$metrics.speed' },
          avgDelay: { $avg: '$metrics.delay' },
          worstLevel: { $max: '$metrics.density' },
          road: { $last: '$location.road' },
          city: { $last: '$location.city' },
        },
      },
      { $sort: { avgDensity: -1 } },
      { $limit: 20 },
    ]);
    res.json(performance);
  } catch (err) { next(err); }
};

exports.getIncidentReport = async (req, res, next) => {
  try {
    const report = await Traffic.aggregate([
      { $unwind: '$incidents' },
      { $match: { 'incidents.startTime': { $gte: new Date(Date.now() - 30 * 86400 * 1000) } } },
      {
        $group: {
          _id: { type: '$incidents.type', severity: '$incidents.severity' },
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
    ]);
    res.json(report);
  } catch (err) { next(err); }
};
