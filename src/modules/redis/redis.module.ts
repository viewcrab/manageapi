import { Module, Global } from '@nestjs/common';
import Redis from 'ioredis';
import { CacheUtil } from '@app/common/utils/cache.util';

setTimeout(() => {
  console.log('===============================');
  console.error(process.env.REDIS_HOST)
},10000)
@Global()
@Module({
  providers: [
    {
      provide: 'REDIS_CLIENT',
      useFactory: () => {
        return new Redis({
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379', 10),
          password: process.env.REDIS_PASSWORD || undefined,
          db: parseInt(process.env.REDIS_DB || '0', 10),
          retryStrategy: (times) => {
            const delay = Math.min(times * 50, 2000);
            return delay;
          },
          maxRetriesPerRequest: 3,
        });
      },
    },
    CacheUtil,
  ],
  exports: ['REDIS_CLIENT', CacheUtil],
})
export class RedisModule {}
