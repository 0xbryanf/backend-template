import { Redis } from 'ioredis';
import logger from './logger.util';

let redisClient: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redisClient) {
    throw new Error('Redis client not initialized. Call connectRedis() first.');
  }
  return redisClient;
}

export async function connectRedis(): Promise<Redis> {
  const host = process.env.REDIS_HOST;
  const port = parseInt(process.env.REDIS_PORT ?? '6379', 10);
  const password = process.env.REDIS_PASSWORD;

  redisClient = new Redis({
    host,
    port,
    password: password || undefined,
    lazyConnect: true,
    retryStrategy: (times) => {
      if (times > 3) {
        logger.error('Redis: max reconnect attempts reached');
        return null;
      }
      return Math.min(times * 200, 2000);
    },
  });

  redisClient.on('error', (err: Error) => {
    logger.error({ err }, 'Redis connection error');
  });

  redisClient.on('ready', () => {
    logger.info('Redis connected');
  });

  await redisClient.connect();
  return redisClient;
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis disconnected');
  }
}
