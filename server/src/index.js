import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { assertEnvironment, env } from './config/env.js';
import { connectDatabase } from './config/db.js';
import { redis } from './config/redis.js';
import { logger } from './config/logger.js';
import authRoutes from './routes/auth.routes.js';
import repoRoutes from './routes/repo.routes.js';
import reviewRoutes from './routes/review.routes.js';
import accountRoutes from './routes/account.routes.js';
import { verifyGithubWebhook } from './middleware/webhook.middleware.js';
import { webhookRateLimiter } from './middleware/rateLimiter.js';
import { handleGithubWebhook } from './webhooks/github.webhook.js';

assertEnvironment();
const app = express();
app.set('trust proxy', 1);
app.use(helmet({ crossOriginResourcePolicy: false }));
app.use(pinoHttp({ logger }));
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.post('/api/webhooks/github', express.raw({ type: 'application/json', limit: '2mb' }), verifyGithubWebhook, webhookRateLimiter, handleGithubWebhook);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.get('/favicon.ico', (_req, res) => res.status(204).end());
app.get('/api/health', (_req, res) => res.json({ success: true, data: { status: 'ok' } }));
app.use('/api/auth', authRoutes);
app.use('/api/repos', repoRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/account', accountRoutes);
app.use((_req, res) => res.status(404).json({ success: false, error: 'Route not found' }));
app.use((error, _req, res, _next) => {
  logger.error({ err: error.message, stack: error.stack }, 'Unhandled request error');
  const status = error.status || (error.name === 'CastError' ? 400 : 500);
  res.status(status).json({ success: false, error: status >= 500 ? 'An unexpected server error occurred' : error.message });
});

async function start() {
  await connectDatabase();
  await redis.ping();
  app.listen(env.port, () => logger.info({ port: env.port }, 'MergeSage API listening'));
}

start().catch((error) => { logger.fatal({ err: error.message }, 'Server failed to start'); process.exit(1); });
