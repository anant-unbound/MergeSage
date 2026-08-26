import { rateLimit } from 'express-rate-limit';
import { RedisStore } from 'rate-limit-redis';
import { redis } from '../config/redis.js';

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  store: new RedisStore({ sendCommand: (...args) => redis.call(...args) }),
  message: { success: false, error: 'Too many authentication attempts. Try again later.' }
});

export async function webhookRateLimiter(req, res, next) {
  try {
    const repoId = req.webhookPayload?.repository?.id;
    if (!repoId) return res.status(400).json({ success: false, error: 'Webhook payload missing repository' });
    const key = `webhook-limit:${repoId}:${Math.floor(Date.now() / 60000)}`;
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, 65);
    if (count > 10) return res.status(429).json({ success: false, error: 'Webhook rate limit exceeded' });
    return next();
  } catch (error) {
    return next(error);
  }
}
