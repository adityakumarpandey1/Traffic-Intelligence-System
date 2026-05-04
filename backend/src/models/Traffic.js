const mongoose = require('mongoose');

const trafficSchema = new mongoose.Schema({
  segmentId: { type: String, required: true, index: true },
  location: {
    type: { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }, // [lng, lat]
    city: String,
    road: String,
    district: String,
  },
  metrics: {
    speed: { type: Number, min: 0 },         // km/h
    density: { type: Number, min: 0, max: 1 }, // 0-1 (0=free, 1=jam)
    flow: { type: Number, min: 0 },           // vehicles/hour
    occupancy: { type: Number, min: 0, max: 100 }, // %
    congestionLevel: {
      type: String,
      enum: ['free', 'light', 'moderate', 'heavy', 'standstill'],
      default: 'free',
    },
    travelTime: Number, // seconds
    delay: Number,      // seconds above free-flow
  },
  weather: {
    condition: String,
    temperature: Number,
    humidity: Number,
    rainfall: Number,
    visibility: Number,
    windSpeed: Number,
  },
  incidents: [{
    type: { type: String, enum: ['accident', 'construction', 'event', 'hazard'] },
    severity: { type: String, enum: ['low', 'medium', 'high', 'critical'] },
    description: String,
    startTime: Date,
    endTime: Date,
  }],
  timestamp: { type: Date, default: Date.now, index: true },
  source: { type: String, enum: ['sensor', 'api', 'simulation', 'manual'], default: 'api' },
}, { timestamps: true });

trafficSchema.index({ 'location': '2dsphere' });
trafficSchema.index({ segmentId: 1, timestamp: -1 });
trafficSchema.index({ timestamp: -1 });

// Computed congestion level
trafficSchema.pre('save', function (next) {
  const density = this.metrics?.density;
  if (density !== undefined) {
    if (density < 0.2) this.metrics.congestionLevel = 'free';
    else if (density < 0.4) this.metrics.congestionLevel = 'light';
    else if (density < 0.6) this.metrics.congestionLevel = 'moderate';
    else if (density < 0.8) this.metrics.congestionLevel = 'heavy';
    else this.metrics.congestionLevel = 'standstill';
  }
  next();
});

module.exports = mongoose.model('Traffic', trafficSchema);
