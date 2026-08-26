import Repository from '../models/Repository.js';
import { reviewQueue } from '../queues/reviewQueue.js';

export async function handleGithubWebhook(req, res, next) {
  try {
    if (req.get('X-GitHub-Event') !== 'pull_request') return res.status(202).json({ success: true, message: 'Event ignored' });
    const payload = req.webhookPayload;
    if (!['opened', 'synchronize'].includes(payload.action)) return res.status(202).json({ success: true, message: 'Action ignored' });
    const repository = await Repository.findOne({ githubRepoId: payload.repository.id, fullName: payload.repository.full_name, isActive: true });
    if (!repository) return res.status(202).json({ success: true, message: 'Repository is not connected' });
    const pr = payload.pull_request;
    if (!pr?.number || !pr?.head?.sha) return res.status(400).json({ success: false, error: 'Webhook payload does not contain a valid pull request' });
    const jobId = `review-${repository.id}-${pr.number}-${pr.head.sha}`;
    await reviewQueue.add('review-pull-request', { repositoryId: repository.id, userId: repository.userId.toString(), prNumber: pr.number, repoFullName: repository.fullName, prTitle: pr.title, prUrl: pr.html_url, headSha: pr.head.sha }, { jobId });
    return res.status(202).json({ success: true, message: 'Review queued' });
  } catch (error) { return next(error); }
}
