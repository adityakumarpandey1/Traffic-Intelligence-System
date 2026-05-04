const { createClient } = require('redis');
const logger = require('../utils/logger');

let client;

const getRedisClient = async () => {
  if (client) return client;
  client = createClient({ url: process.env.REDIS_URL || 'redis://localhost:6379' });
  client.on('error', err => logger.warn('Redis error (non-fatal):', err.message));
  try {
    await client.connect();
    logger.info('✅ Redis connected');
  } catch (err) {
    logger.warn('Redis unavailable, caching disabled:', err.message);
    client = null;
  }
  return client;
};

const cacheGet = async (key) => {
  try {
    const c = await getRedisClient();
    if (!c) return null;
    const val = await c.get(key);
    return val ? JSON.parse(val) : null;
  } catch { return null; }
};

const cacheSet = async (key, value, ttlSeconds = 60) => {
  try {
    const c = await getRedisClient();
    if (!c) return;
    await c.setEx(key, ttlSeconds, JSON.stringify(value));
  } catch {}
};

const cacheDel = async (key) => {
  try {
    const c = await getRedisClient();
    if (!c) return;
    await c.del(key);
  } catch {}
};

module.exports = { getRedisClient, cacheGet, cacheSet, cacheDel };
