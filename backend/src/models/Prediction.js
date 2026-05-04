const mongoose = require('mongoose');

const predictionSchema = new mongoose.Schema({
  segmentId: { type: String, required: true, index: true },
  predictedAt: { type: Date, default: Date.now },
  forecastHorizon: Number, // minutes ahead
  predictions: [{
    timestamp: Date,
    congestionLevel: String,
    speed: Number,
    density: Number,
    confidence: Number, // 0-1
  }],
  modelVersion: String,
  features: mongoose.Schema.Types.Mixed,
  accuracy: {
    mae: Number,
    rmse: Number,
    r2: Number,
  },
}, { timestamps: true });

predictionSchema.index({ segmentId: 1, predictedAt: -1 });

module.exports = mongoose.model('Prediction', predictionSchema);
