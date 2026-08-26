import { Router } from 'express';
import { body, param } from 'express-validator';
import { connectRepo, disconnectRepo, listRepos } from '../controllers/repo.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);
router.get('/', listRepos);
router.post('/connect', [body('githubRepoId').isInt({ min: 1 }).toInt(), body('fullName').matches(/^[^/\s]+\/[^/\s]+$/).withMessage('A valid repository name is required')], connectRepo);
router.delete('/:repoId/disconnect', [param('repoId').isMongoId().withMessage('Invalid repository id')], disconnectRepo);
export default router;
