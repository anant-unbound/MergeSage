import Repository from '../models/Repository.js';
import Review from '../models/Review.js';
import User from '../models/User.js';
import { decryptToken } from '../services/crypto.service.js';
import { deleteWebhook } from '../services/github.service.js';

export async function deleteAccount(req, res, next) {
  try {
    const user = await User.findById(req.user.id).select('+githubAccessToken');
    const repositories = await Repository.find({ userId: req.user.id });
    const token = decryptToken(user.githubAccessToken);
    await Promise.all(repositories.map((repo) => deleteWebhook(token, repo.fullName, repo.webhookId).catch((error) => { if (error.status !== 404) throw error; })));
    await Promise.all([Review.deleteMany({ userId: user.id }), Repository.deleteMany({ userId: user.id }), User.deleteOne({ _id: user.id })]);
    res.clearCookie('mergesage_token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
    return res.json({ success: true, message: 'Account deleted' });
  } catch (error) { return next(error); }
}
