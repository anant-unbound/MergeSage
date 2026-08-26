import { validationResult } from 'express-validator';
import { env } from '../config/env.js';
import Repository from '../models/Repository.js';
import User from '../models/User.js';
import { decryptToken } from '../services/crypto.service.js';
import { createWebhook, deleteWebhook, listGithubRepos } from '../services/github.service.js';

const getToken = (user) => decryptToken(user.githubAccessToken);

export async function listRepos(req, res, next) {
  try {
    const tokenUser = await User.findById(req.user.id).select('+githubAccessToken');
    const [githubRepos, connected] = await Promise.all([listGithubRepos(getToken(tokenUser)), Repository.find({ userId: req.user.id })]);
    const byGithubId = new Map(connected.map((repo) => [repo.githubRepoId, repo]));
    const data = githubRepos.map((repo) => ({ githubRepoId: repo.id, name: repo.name, fullName: repo.full_name, owner: repo.owner.login, private: repo.private, htmlUrl: repo.html_url, connected: Boolean(byGithubId.get(repo.id)?.isActive), connectionId: byGithubId.get(repo.id)?.id || null }));
    return res.json({ success: true, data });
  } catch (error) { return next(error); }
}

export async function connectRepo(req, res, next) {
  let webhookId;
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(422).json({ success: false, error: errors.array()[0].msg });
    if (!process.env.WEBHOOK_URL) return res.status(400).json({ success: false, error: 'WEBHOOK_URL must be configured before connecting repositories' });
    const tokenUser = await User.findById(req.user.id).select('+githubAccessToken');
    const existing = await Repository.findOne({ userId: req.user.id, githubRepoId: req.body.githubRepoId });
    if (existing?.isActive) return res.status(409).json({ success: false, error: 'Repository is already connected' });
    const githubRepos = await listGithubRepos(getToken(tokenUser));
    const githubRepo = githubRepos.find((repo) => repo.id === req.body.githubRepoId && repo.full_name === req.body.fullName);
    if (!githubRepo) return res.status(404).json({ success: false, error: 'Repository is not available to this GitHub account' });
    webhookId = await createWebhook(getToken(tokenUser), req.body.fullName, process.env.WEBHOOK_URL, env.githubWebhookSecret);
    const [owner, name] = req.body.fullName.split('/');
    const repository = await Repository.findOneAndUpdate({ userId: req.user.id, githubRepoId: req.body.githubRepoId }, { userId: req.user.id, githubRepoId: req.body.githubRepoId, fullName: req.body.fullName, owner, name, webhookId, isActive: true, connectedAt: new Date() }, { upsert: true, new: true, setDefaultsOnInsert: true });
    return res.status(201).json({ success: true, data: repository });
  } catch (error) {
    if (webhookId) {
      try {
        const tokenUser = await User.findById(req.user.id).select('+githubAccessToken');
        await deleteWebhook(getToken(tokenUser), req.body.fullName, webhookId);
      } catch { /* The original persistence error is more actionable. */ }
    }
    return next(error);
  }
}

export async function disconnectRepo(req, res, next) {
  try {
    const repository = await Repository.findOne({ _id: req.params.repoId, userId: req.user.id });
    if (!repository) return res.status(404).json({ success: false, error: 'Repository connection not found' });
    const tokenUser = await User.findById(req.user.id).select('+githubAccessToken');
    await deleteWebhook(getToken(tokenUser), repository.fullName, repository.webhookId).catch((error) => { if (error.status !== 404) throw error; });
    await repository.deleteOne();
    return res.json({ success: true, message: 'Repository disconnected' });
  } catch (error) { return next(error); }
}
