// models/Alert.js
const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  type: { type: String, enum: ['congestion', 'incident', 'weather', 'prediction', 'system'], required: true },
  severity: { type: String, enum: ['info', 'warning', 'critical'], default: 'warning' },
  segmentId: String,
  title: { type: String, required: true },
  message: { type: String, required: true },
  location: {
    city: String,
    road: String,
    coordinates: [Number],
  },
  isActive: { type: Boolean, default: true },
  resolvedAt: Date,
  resolvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  metadata: mongoose.Schema.Types.Mixed,
}, { timestamps: true });

alertSchema.index({ isActive: 1, createdAt: -1 });

module.exports = mongoose.model('Alert', alertSchema);
