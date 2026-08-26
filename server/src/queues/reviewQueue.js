import { Queue } from 'bullmq';
import { redis } from '../config/redis.js';

export const REVIEW_QUEUE = 'mergesage-review-queue';
export const reviewQueue = new Queue(REVIEW_QUEUE, { connection: redis, defaultJobOptions: { attempts: 3, backoff: { type: 'exponential', delay: 5000 }, removeOnComplete: 500, removeOnFail: 1000 } });
