import crypto from 'node:crypto';
import { env } from '../config/env.js';

export function verifyGithubWebhook(req, res, next) {
  try {
    if (!env.githubWebhookSecret) return res.status(500).json({ success: false, error: 'Webhook secret is not configured' });
    const signature = req.get('X-Hub-Signature-256');
    if (!signature?.startsWith('sha256=')) return res.status(401).json({ success: false, error: 'Missing webhook signature' });
    const expected = `sha256=${crypto.createHmac('sha256', env.githubWebhookSecret).update(req.body).digest('hex')}`;
    if (signature.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return res.status(401).json({ success: false, error: 'Invalid webhook signature' });
    req.webhookPayload = JSON.parse(req.body.toString('utf8'));
    return next();
  } catch {
    return res.status(400).json({ success: false, error: 'Invalid webhook payload' });
  }
}
