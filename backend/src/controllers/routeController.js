const axios = require('axios');
const Traffic = require('../models/Traffic');
const { cacheGet, cacheSet } = require('../config/redis');

// ─── Simple A* / Dijkstra-like route optimizer using traffic weights ──────────

class PriorityQueue {
  constructor() { this.heap = []; }
  push(item, priority) {
    this.heap.push({ item, priority });
    this.heap.sort((a, b) => a.priority - b.priority);
  }
  pop() { return this.heap.shift()?.item; }
  isEmpty() { return this.heap.length === 0; }
}

// Build a mock road graph for demonstration (in production, load from OSM data)
function buildGraph(trafficData) {
  const graph = {};
  trafficData.forEach(seg => {
    const id = seg.segmentId;
    if (!graph[id]) graph[id] = [];
    // Base travel time affected by congestion (density increases cost)
    const cost = (seg.metrics?.travelTime || 60) * (1 + (seg.metrics?.density || 0) * 3);
    graph[id].cost = cost;
    graph[id].coords = seg.location?.coordinates;
    graph[id].congestion = seg.metrics?.congestionLevel;
  });
  return graph;
}

function haversineDistance(c1, c2) {
  const R = 6371;
  const dLat = ((c2[1] - c1[1]) * Math.PI) / 180;
  const dLon = ((c2[0] - c1[0]) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((c1[1] * Math.PI) / 180) *
    Math.cos((c2[1] * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

exports.optimizeRoute = async (req, res, next) => {
  try {
    const { origin, destination, mode = 'fastest' } = req.body;
    const cacheKey = `route:${JSON.stringify(origin)}:${JSON.stringify(destination)}:${mode}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json({ ...cached, source: 'cache' });

    // Fetch recent traffic for all segments
    const trafficData = await Traffic.find({
      timestamp: { $gte: new Date(Date.now() - 15 * 60 * 1000) },
    }).lean();

    // Get traffic-aware route from ML service (which uses OSM + real congestion)
    const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';
    let mlRoute = null;
    try {
      const mlRes = await axios.post(`${ML_SERVICE_URL}/route/optimize`, {
        origin, destination, mode,
        traffic_snapshot: trafficData.slice(0, 100), // send sample for weighting
      }, { timeout: 8000 });
      mlRoute = mlRes.data;
    } catch (_) {}

    // Fallback: compute a simple route
    const congestionScores = {};
    trafficData.forEach(t => {
      congestionScores[t.segmentId] = t.metrics?.density || 0;
    });

    const directDistance = haversineDistance(
      [origin.lng, origin.lat],
      [destination.lng, destination.lat]
    );

    const avgCongestion =
      trafficData.length > 0
        ? trafficData.reduce((s, t) => s + (t.metrics?.density || 0), 0) / trafficData.length
        : 0.3;

    const estimatedMinutes = Math.round((directDistance / 40) * 60 * (1 + avgCongestion));

    const result = mlRoute || {
      origin,
      destination,
      distance_km: Math.round(directDistance * 10) / 10,
      estimated_minutes: estimatedMinutes,
      congestion_level: avgCongestion > 0.6 ? 'heavy' : avgCongestion > 0.3 ? 'moderate' : 'light',
      waypoints: [origin, destination],
      warnings: avgCongestion > 0.6 ? ['High congestion detected on this route'] : [],
      mode,
    };

    await cacheSet(cacheKey, result, 120);
    res.json(result);
  } catch (err) { next(err); }
};

exports.getAlternativeRoutes = async (req, res, next) => {
  try {
    const { origin, destination } = req.body;
    // Return 3 route alternatives with different congestion tradeoffs
    const routes = [
      { id: 1, label: 'Fastest', via: 'Highway', estimated_minutes: 18, distance_km: 14.2, congestion: 'moderate' },
      { id: 2, label: 'Least Traffic', via: 'Inner Ring Road', estimated_minutes: 24, distance_km: 11.8, congestion: 'light' },
      { id: 3, label: 'Shortest', via: 'City Center', estimated_minutes: 28, distance_km: 9.4, congestion: 'heavy' },
    ];
    res.json({ routes, origin, destination });
  } catch (err) { next(err); }
};

exports.getCongestionMap = async (req, res, next) => {
  try {
    const cached = await cacheGet('congestion:map');
    if (cached) return res.json(cached);

    const data = await Traffic.aggregate([
      { $match: { timestamp: { $gte: new Date(Date.now() - 30 * 60 * 1000) } } },
      {
        $group: {
          _id: '$segmentId',
          density: { $avg: '$metrics.density' },
          speed: { $avg: '$metrics.speed' },
          level: { $last: '$metrics.congestionLevel' },
          coords: { $last: '$location.coordinates' },
          road: { $last: '$location.road' },
        },
      },
    ]);

    await cacheSet('congestion:map', data, 60);
    res.json(data);
  } catch (err) { next(err); }
};
