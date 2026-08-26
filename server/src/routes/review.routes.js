import { Router } from 'express';
import { getReview, getReviewStats, listReviews } from '../controllers/review.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';

const router = Router();
router.use(requireAuth);
router.get('/stats', getReviewStats);
router.get('/', listReviews);
router.get('/:id', getReview);
export default router;
