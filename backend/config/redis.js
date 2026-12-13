import IORedis from 'ioredis';

export function createRedisConnection({ failFast = false } = {}) {
  return new IORedis(process.env.REDIS_URL, {
    maxRetriesPerRequest: failFast ? 1 : null,
    enableOfflineQueue: !failFast,
  });
}
