const axios = require('axios');
const Prediction = require('../models/Prediction');
const { cacheGet, cacheSet } = require('../config/redis');
const logger = require('../utils/logger');

const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://localhost:8000';

exports.getPredictions = async (req, res, next) => {
  try {
    const { limit = 20 } = req.query;
    const predictions = await Prediction.find().sort({ predictedAt: -1 }).limit(parseInt(limit)).lean();
    res.json(predictions);
  } catch (err) { next(err); }
};

exports.getSegmentPrediction = async (req, res, next) => {
  try {
    const { segmentId } = req.params;
    const { horizon = 60 } = req.query;
    const cacheKey = `prediction:${segmentId}:${horizon}`;
    const cached = await cacheGet(cacheKey);
    if (cached) return res.json({ ...cached, source: 'cache' });

    // Call ML service
    const response = await axios.post(`${ML_SERVICE_URL}/predict`, {
      segment_id: segmentId,
      horizon_minutes: parseInt(horizon),
    }, { timeout: 10000 });

    const prediction = response.data;

    // Save to DB
    await Prediction.create({
      segmentId,
      forecastHorizon: parseInt(horizon),
      predictions: prediction.forecasts,
      modelVersion: prediction.model_version,
      features: prediction.features_used,
    });

    await cacheSet(cacheKey, prediction, 300); // 5 min cache
    res.json(prediction);
  } catch (err) {
    if (err.code === 'ECONNREFUSED') {
      return res.status(503).json({ error: 'ML service unavailable' });
    }
    next(err);
  }
};

exports.generatePrediction = async (req, res, next) => {
  try {
    const { segmentIds, horizon = 60 } = req.body;
    const results = await Promise.allSettled(
      segmentIds.map(id =>
        axios.post(`${ML_SERVICE_URL}/predict`, { segment_id: id, horizon_minutes: horizon }, { timeout: 15000 })
      )
    );

    const predictions = results.map((r, i) => ({
      segmentId: segmentIds[i],
      status: r.status,
      data: r.status === 'fulfilled' ? r.value.data : null,
      error: r.status === 'rejected' ? r.reason.message : null,
    }));

    res.json({ predictions, generated: predictions.filter(p => p.status === 'fulfilled').length });
  } catch (err) { next(err); }
};

exports.getModelAccuracy = async (req, res, next) => {
  try {
    const cached = await cacheGet('model:accuracy');
    if (cached) return res.json(cached);

    const response = await axios.get(`${ML_SERVICE_URL}/model/metrics`, { timeout: 5000 });
    await cacheSet('model:accuracy', response.data, 3600);
    res.json(response.data);
  } catch (err) {
    if (err.code === 'ECONNREFUSED') return res.json({ error: 'ML service unavailable' });
    next(err);
  }
};
