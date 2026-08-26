import { Router } from 'express';
import { getCurrentUser, githubCallback, logout, startGithubAuth } from '../controllers/auth.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.get('/github', authRateLimiter, startGithubAuth);
router.get('/callback', authRateLimiter, githubCallback);
router.get('/me', requireAuth, getCurrentUser);
router.post('/logout', requireAuth, logout);
export default router;
