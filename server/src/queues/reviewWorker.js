import { Worker } from 'bullmq';
import { assertEnvironment } from '../config/env.js';
import { redis } from '../config/redis.js';
import { logger } from '../config/logger.js';
import { REVIEW_QUEUE } from './reviewQueue.js';
import Review from '../models/Review.js';
import Repository from '../models/Repository.js';
import User from '../models/User.js';
import { connectDatabase } from '../config/db.js';
import { decryptToken } from '../services/crypto.service.js';
import { createPullRequestReview, getPullRequestFiles } from '../services/github.service.js';
import { reviewDiff } from '../services/gemini.service.js';

const ignoredFile = (name) => /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|composer\.lock|Cargo\.lock)$/i.test(name);
function changedLines(patch = '') {
  const lines = new Set();
  let current = null;
  for (const line of patch.split('\n')) {
    const match = line.match(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (match) { current = Number(match[1]); continue; }
    if (current === null || line.startsWith('\\')) continue;
    if (line.startsWith('+')) { lines.add(current); current += 1; }
    else if (!line.startsWith('-')) current += 1;
  }
  return lines;
}

async function processReview(job) {
  const startedAt = Date.now();
  const { repositoryId, userId, prNumber, repoFullName, prTitle, prUrl, headSha } = job.data;
  const existing = await Review.findOne({ repositoryId, prNumber, headSha });
  if (existing?.status === 'completed') return { reviewId: existing.id, skipped: true };
  let review = existing;
  try {
    const [repository, user] = await Promise.all([Repository.findOne({ _id: repositoryId, userId, isActive: true }), User.findById(userId).select('+githubAccessToken')]);
    if (!repository || !user) throw new Error('Connected repository or account no longer exists');
    if (!review) review = await Review.create({ userId, repositoryId, prNumber, prTitle, prUrl, headSha, status: 'pending' });
    const accessToken = decryptToken(user.githubAccessToken);
    const allFiles = await getPullRequestFiles(accessToken, repoFullName, prNumber);
    const files = allFiles.filter((file) => !ignoredFile(file.filename) && file.patch);
    const response = await reviewDiff({ prTitle, repoFullName, files });
    const allowed = new Map(files.map((file) => [file.filename, changedLines(file.patch)]));
    const comments = response.comments.filter((comment) => allowed.get(comment.file)?.has(comment.line));
    const commentsPosted = await createPullRequestReview(accessToken, repoFullName, prNumber, headSha, comments);
    await Review.updateOne({ _id: review.id }, { status: 'completed', geminiRawResponse: response.raw, parsedComments: comments, commentsPosted, processingTimeMs: Date.now() - startedAt, $unset: { failureReason: 1 } });
    return { reviewId: review.id, commentsPosted };
  } catch (error) {
    if (review) await Review.updateOne({ _id: review.id }, { status: 'failed', failureReason: error.message.slice(0, 500), processingTimeMs: Date.now() - startedAt });
    throw error;
  }
}

assertEnvironment();
await connectDatabase();
const worker = new Worker(REVIEW_QUEUE, processReview, { connection: redis, concurrency: 3 });
worker.on('completed', (job) => logger.info({ jobId: job.id }, 'Review job completed'));
worker.on('failed', (job, error) => logger.error({ jobId: job?.id, err: error.message }, 'Review job failed'));
process.on('SIGTERM', async () => { await worker.close(); await redis.quit(); process.exit(0); });
