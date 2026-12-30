// lib/redis.ts
import Redis from 'ioredis';

/**
 * Нужен только старой печати КП (/api/offer/generate → /offer/pdf/[id]).
 * lazyConnect: подключаемся при первом обращении, а не при загрузке модуля.
 * Next загружает все маршруты при старте, и без Redis рядом сайт каждые
 * две секунды писал в журнал отказ подключения.
 */
export const redis = new Redis({
    host: process.env.REDIS_HOST || 'localhost',
    port: 6379,
    lazyConnect: true,
    // password: process.env.REDIS_PASSWORD, // если нужно
});
