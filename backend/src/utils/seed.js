/**
 * Seed script - populates MongoDB with realistic demo traffic data
 * Usage: node src/utils/seed.js
 */
require('dotenv').config({ path: '../.env' });
const mongoose = require('mongoose');
const Traffic = require('../models/Traffic');
const Alert = require('../models/Alert');
const User = require('../models/User');

const CITIES = [
  { city: 'Bengaluru', roads: ['MG Road', 'Outer Ring Road', 'Hosur Road', 'Bellary Road', 'Old Airport Road', 'Bannerghatta Road'] },
  { city: 'Mumbai', roads: ['Western Express Hwy', 'Eastern Express Hwy', 'LBS Marg', 'SV Road'] },
];

const CONGESTION_LEVELS = ['free', 'light', 'moderate', 'heavy', 'standstill'];

function randomBetween(min, max) { return Math.random() * (max - min) + min; }

function generateTrafficRecord(segmentId, city, road, hoursAgo = 0) {
  const density = Math.random();
  const speed = density < 0.2 ? randomBetween(60, 90) :
                density < 0.4 ? randomBetween(40, 60) :
                density < 0.6 ? randomBetween(20, 40) :
                density < 0.8 ? randomBetween(10, 20) : randomBetween(0, 10);

  const timestamp = new Date(Date.now() - hoursAgo * 3600 * 1000 - Math.random() * 3600 * 1000);

  return {
    segmentId,
    location: {
      type: 'Point',
      coordinates: [77.5946 + Math.random() * 0.3, 12.9716 + Math.random() * 0.3],
      city,
      road,
      district: city,
    },
    metrics: {
      speed: Math.round(speed),
      density: Math.round(density * 100) / 100,
      flow: Math.round(randomBetween(100, 2000)),
      occupancy: Math.round(density * 100),
      travelTime: Math.round(randomBetween(60, 600)),
      delay: Math.round(randomBetween(0, 300)),
    },
    weather: {
      condition: ['clear', 'cloudy', 'rain', 'fog'][Math.floor(Math.random() * 4)],
      temperature: Math.round(randomBetween(18, 38)),
      humidity: Math.round(randomBetween(40, 95)),
      rainfall: Math.random() > 0.7 ? Math.round(randomBetween(0, 20)) : 0,
      visibility: Math.round(randomBetween(1, 10)),
      windSpeed: Math.round(randomBetween(0, 30)),
    },
    timestamp,
    source: 'simulation',
  };
}

async function seed() {
  try {
    const uri = process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_traffic';
    await mongoose.connect(uri);
    console.log('Connected to MongoDB');

    // Clear existing
    await Promise.all([Traffic.deleteMany(), Alert.deleteMany(), User.deleteMany()]);
    console.log('Cleared existing data');

    // Create admin user
    await User.create({
      name: 'Admin User',
      email: 'admin@smarttraffic.io',
      password: 'Admin@1234',
      role: 'admin',
    });
    await User.create({
      name: 'Operator',
      email: 'operator@smarttraffic.io',
      password: 'Operator@1234',
      role: 'operator',
    });
    console.log('Created users: admin@smarttraffic.io / Admin@1234');

    // Generate traffic records
    const records = [];
    CITIES.forEach(({ city, roads }) => {
      roads.forEach((road, i) => {
        const segmentId = `${city.replace(/\s/g, '_')}_${i + 1}`;
        // 48 hours of data, every 15 minutes
        for (let h = 0; h < 48; h++) {
          records.push(generateTrafficRecord(segmentId, city, road, h));
        }
      });
    });

    await Traffic.insertMany(records);
    console.log(`Inserted ${records.length} traffic records`);

    // Create sample alerts
    await Alert.insertMany([
      { type: 'congestion', severity: 'critical', segmentId: 'Bengaluru_1', title: 'Severe Congestion - MG Road', message: 'Standstill traffic near Trinity Circle', isActive: true },
      { type: 'incident', severity: 'warning', segmentId: 'Bengaluru_3', title: 'Accident - Hosur Road', message: 'Minor accident near Electronic City flyover', isActive: true },
      { type: 'weather', severity: 'info', title: 'Heavy Rain Alert', message: 'Heavy rainfall expected in South Bengaluru, expect delays', isActive: true },
    ]);
    console.log('Created sample alerts');

    console.log('\n✅ Seed complete!');
    console.log('Login: admin@smarttraffic.io / Admin@1234');
    process.exit(0);
  } catch (err) {
    console.error('Seed failed:', err);
    process.exit(1);
  }
}

seed();
