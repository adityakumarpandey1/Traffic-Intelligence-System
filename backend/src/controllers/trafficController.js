const Traffic = require('../models/Traffic');
const { cacheGet, cacheSet } = require('../config/redis');
const logger = require('../utils/logger');

exports.getTrafficData = async (req, res, next) => {
  try {
    const { city, limit = 50, page = 1 } = req.query;
    const cacheKey = `traffic:live:${city || 'all'}:${page}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json({ ...cached, source: 'cache' });

    const query = {};
    if (city) query['location.city'] = new RegExp(city, 'i');

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const [data, total] = await Promise.all([
      Traffic.find(query).sort({ timestamp: -1 }).limit(parseInt(limit)).skip(skip).lean(),
      Traffic.countDocuments(query),
    ]);

    const result = { data, total, page: parseInt(page), pages: Math.ceil(total / limit) };
    await cacheSet(cacheKey, result, 30);
    res.json(result);
  } catch (err) { next(err); }
};

exports.getHeatmap = async (req, res, next) => {
  try {
    const cached = await cacheGet('traffic:heatmap');
    if (cached) return res.json(cached);

    const data = await Traffic.aggregate([
      { $match: { timestamp: { $gte: new Date(Date.now() - 30 * 60 * 1000) } } },
      {
        $group: {
          _id: '$segmentId',
          avgDensity: { $avg: '$metrics.density' },
          avgSpeed: { $avg: '$metrics.speed' },
          congestionLevel: { $last: '$metrics.congestionLevel' },
          coordinates: { $last: '$location.coordinates' },
          road: { $last: '$location.road' },
        },
      },
      { $project: { segmentId: '$_id', avgDensity: 1, avgSpeed: 1, congestionLevel: 1, coordinates: 1, road: 1 } },
    ]);

    await cacheSet('traffic:heatmap', data, 60);
    res.json(data);
  } catch (err) { next(err); }
};

exports.getSegments = async (req, res, next) => {
  try {
    const segments = await Traffic.distinct('segmentId');
    res.json({ segments, count: segments.length });
  } catch (err) { next(err); }
};

exports.getSegmentDetail = async (req, res, next) => {
  try {
    const { segmentId } = req.params;
    const data = await Traffic.findOne({ segmentId }).sort({ timestamp: -1 }).lean();
    if (!data) return res.status(404).json({ error: 'Segment not found' });
    res.json(data);
  } catch (err) { next(err); }
};

exports.getSegmentHistory = async (req, res, next) => {
  try {
    const { segmentId } = req.params;
    const { hours = 24 } = req.query;
    const since = new Date(Date.now() - parseInt(hours) * 3600 * 1000);
    const history = await Traffic.find({ segmentId, timestamp: { $gte: since } })
      .sort({ timestamp: 1 }).select('metrics timestamp').lean();
    res.json({ segmentId, history });
  } catch (err) { next(err); }
};

exports.getIncidents = async (req, res, next) => {
  try {
    const incidents = await Traffic.find({ 'incidents.0': { $exists: true } })
      .sort({ timestamp: -1 }).limit(100).lean();
    res.json(incidents);
  } catch (err) { next(err); }
};

exports.getSummaryStats = async (req, res, next) => {
  try {
    const cacheKey = 'traffic:summary';
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json(cached);

    const thirtyMinAgo = new Date(Date.now() - 30 * 60 * 1000);
    const [congestionCounts, avgSpeed, totalSegments] = await Promise.all([
      Traffic.aggregate([
        { $match: { timestamp: { $gte: thirtyMinAgo } } },
        { $group: { _id: '$metrics.congestionLevel', count: { $sum: 1 } } },
      ]),
      Traffic.aggregate([
        { $match: { timestamp: { $gte: thirtyMinAgo } } },
        { $group: { _id: null, avg: { $avg: '$metrics.speed' } } },
      ]),
      Traffic.distinct('segmentId'),
    ]);

    const result = {
      congestionDistribution: Object.fromEntries(congestionCounts.map(c => [c._id, c.count])),
      averageSpeed: avgSpeed[0]?.avg || 0,
      activeSegments: totalSegments.length,
      lastUpdated: new Date(),
    };

    await cacheSet(cacheKey, result, 60);
    res.json(result);
  } catch (err) { next(err); }
};

exports.ingestData = async (req, res, next) => {
  try {
    const records = Array.isArray(req.body) ? req.body : [req.body];
    const inserted = await Traffic.insertMany(records, { ordered: false });
    logger.info(`Ingested ${inserted.length} traffic records`);
    res.status(201).json({ inserted: inserted.length });
  } catch (err) { next(err); }
};

exports.createIncident = async (req, res, next) => {
  try {
    const { segmentId, incident } = req.body;
    const record = await Traffic.findOneAndUpdate(
      { segmentId },
      { $push: { incidents: incident } },
      { new: true, sort: { timestamp: -1 } }
    );
    res.json(record);
  } catch (err) { next(err); }
};
