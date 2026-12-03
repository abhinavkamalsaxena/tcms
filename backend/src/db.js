import pg from 'pg';
import { createClient } from 'redis';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSLMODE === 'require' || process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : undefined,
  max: Number(process.env.PG_POOL_MAX || 5),
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 10000,
});

let redis;
if (process.env.REDIS_URL) {
  redis = createClient({ url: process.env.REDIS_URL, socket: { connectTimeout: 5000, reconnectStrategy: retries => Math.min(retries * 250, 3000) } });
  redis.on('error', err => console.error('Redis:', err.message));
}
let redisReady;
export async function connectRedis() {
  if (!redis) return false;
  if (!redisReady) redisReady = redis.connect().then(() => true).catch(err => { console.warn('Redis unavailable; continuing without cache:', err.message); redisReady = null; return false; });
  return redisReady;
}
export async function cacheGet(key) { try { if (await connectRedis()) { const value = await redis.get(key); return value ? JSON.parse(value) : null; } } catch {} return null; }
export async function cacheSet(key, value, ttl) { try { if (await connectRedis()) await redis.set(key, JSON.stringify(value), { EX: ttl }); } catch {} }
export async function invalidate(pattern) { try { if (await connectRedis()) for await (const key of redis.scanIterator({ MATCH: pattern, COUNT: 100 })) await redis.del(key); } catch {} }
export async function initDb() { const fs = await import('node:fs/promises'); await pool.query(await fs.readFile(new URL('../db/schema.sql', import.meta.url), 'utf8')); }
